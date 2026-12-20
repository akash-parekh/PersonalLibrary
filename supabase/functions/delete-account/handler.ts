const cors = {
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Headers":
		"authorization, apikey, content-type, x-client-info",
	"Access-Control-Allow-Methods": "POST, OPTIONS",
	"Cache-Control": "no-store",
};

type DeleteOptions = {
	env?: (name: string) => string | undefined;
	fetcher?: typeof fetch;
};

function secretEnvironment(name: string) {
	// Deno is the Supabase Edge runtime. Unit tests inject env instead.
	return typeof Deno !== "undefined" ? Deno.env.get(name) : undefined;
}

/**
 * Deletes only the signed-in caller's own account.
 * The user id comes from the verified access token, never from the request.
 * Covers are private, so cleanup is best effort after the auth user is removed;
 * database rows cascade through the auth.users foreign keys.
 */
export async function handleRequest(req: Request, options: DeleteOptions = {}) {
	const env = options.env ?? secretEnvironment;
	const fetcher = options.fetcher ?? fetch;
	const reply = (body: unknown, status = 200) =>
		Response.json(body, { status, headers: cors });
	if (req.method === "OPTIONS") return new Response(null, { headers: cors });
	if (req.method !== "POST") return reply({ error: "Use POST." }, 405);
	const authHeader = req.headers.get("authorization") ?? "";
	if (!/^Bearer\s+\S+$/i.test(authHeader))
		return reply({ error: "Sign in to delete your account." }, 401);
	const base = env("SUPABASE_URL");
	const anon = env("SUPABASE_ANON_KEY");
	const service = env("SUPABASE_SERVICE_ROLE_KEY");
	if (!base || !anon || !service)
		return reply(
			{
				error: "Account deletion is temporarily unavailable. Try again later.",
			},
			503,
		);
	const body = await req.text().catch(() => "");
	if (body.length > 1024)
		return reply(
			{ error: "Send an empty request to delete your account." },
			400,
		);
	const timeout = () => AbortSignal.timeout(8000);
	let userResponse: Response;
	try {
		userResponse = await fetcher(`${base}/auth/v1/user`, {
			headers: { apikey: anon, Authorization: authHeader },
			signal: timeout(),
		});
	} catch {
		return reply(
			{
				error:
					"Couldn’t verify your session. Check your connection and try again.",
			},
			503,
		);
	}
	if (!userResponse.ok)
		return reply({ error: "Sign in again before deleting your account." }, 401);
	let user: { id?: unknown };
	try {
		user = await userResponse.json();
	} catch {
		return reply({ error: "Sign in again before deleting your account." }, 401);
	}
	const userId = user?.id;
	if (typeof userId !== "string" || !/^[0-9a-f-]{36}$/i.test(userId))
		return reply({ error: "Sign in again before deleting your account." }, 401);
	const admin = {
		apikey: service,
		Authorization: `Bearer ${service}`,
		"Content-Type": "application/json",
	};
	try {
		const deleted = await fetcher(
			`${base}/auth/v1/admin/users/${encodeURIComponent(userId)}`,
			{ method: "DELETE", headers: admin, signal: timeout() },
		);
		if (!deleted.ok)
			return reply(
				{
					error:
						"Account deletion didn’t finish. Try again or contact support.",
				},
				502,
			);
	} catch {
		return reply(
			{
				error:
					"Account deletion didn’t finish. Check your connection and try again.",
			},
			503,
		);
	}
	let coversCleared = true;
	try {
		await clearCovers(fetcher, base, admin, userId);
	} catch {
		coversCleared = false;
	}
	return reply({ deleted: true, coversCleared });
}

async function clearCovers(
	fetcher: typeof fetch,
	base: string,
	admin: Record<string, string>,
	userId: string,
) {
	const bucket = "book-covers";
	// Drain each batch before listing again. Deletions shift the next page
	// to offset zero. Only an empty listing confirms cleanup.
	const limit = 100;
	let previous = new Set<string>();
	for (;;) {
		const listed = await fetcher(`${base}/storage/v1/object/list/${bucket}`, {
			method: "POST",
			headers: admin,
			body: JSON.stringify({
				prefix: `${userId}/`,
				limit,
				offset: 0,
				sortBy: { column: "name", order: "asc" },
			}),
			signal: AbortSignal.timeout(8000),
		});
		if (!listed.ok) throw new Error("Storage list failed");
		const items: unknown = await listed.json();
		if (!Array.isArray(items)) throw new Error("Unexpected storage list");
		if (!items.length) return;
		const files = new Set<string>();
		for (const item of items) {
			const name =
				item && typeof item === "object" && "name" in item
					? (item as { name?: unknown }).name
					: undefined;
			if (typeof name !== "string" || !name) continue;
			const full = name.startsWith(`${userId}/`) ? name : `${userId}/${name}`;
			if (
				/\.{1,2}(?:\/|$)/.test(full) ||
				!/\.(?:jpeg|png|webp)$/i.test(full) ||
				!full.startsWith(`${userId}/`)
			)
				continue;
			if (previous.has(full)) throw new Error("Cover was not removed");
			files.add(full);
		}
		if (!files.size) throw new Error("Unexpected files in cover storage");
		previous = files;
		const removed = await fetcher(`${base}/storage/v1/object/${bucket}`, {
			method: "DELETE",
			headers: admin,
			body: JSON.stringify({ prefixes: [...files] }),
			signal: AbortSignal.timeout(8000),
		});
		if (!removed.ok) throw new Error("Storage cleanup failed");
	}
}
