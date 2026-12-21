import { lookup, MAX_SEARCH_PAGE } from "./providers.ts";

const cors = {
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Headers":
		"authorization, apikey, content-type, x-client-info",
	"Access-Control-Allow-Methods": "POST, OPTIONS",
	"Cache-Control": "no-store",
};
export async function handleRequest(req: Request) {
	const reply = (body: unknown, status = 200) =>
		Response.json(body, { status, headers: cors });
	if (req.method === "OPTIONS") return new Response(null, { headers: cors });
	if (req.method !== "POST") return reply({ error: "Use POST." }, 405);
	try {
		const base = Deno.env.get("SUPABASE_URL")!;
		const headers = {
			apikey: Deno.env.get("SUPABASE_ANON_KEY")!,
			Authorization: req.headers.get("authorization") ?? "",
			"Content-Type": "application/json",
		};
		const user = await fetch(`${base}/auth/v1/user`, {
			headers,
			signal: AbortSignal.timeout(5000),
		});
		if (!user.ok)
			return reply({ error: "Sign in to search the catalogue." }, 401);
		const body = await req.text();
		if (body.length > 1024) return reply({ error: "Search is too long." }, 400);
		let parsed;
		try {
			parsed = JSON.parse(body);
		} catch {
			return reply({ error: "Enter a valid search request." }, 400);
		}
		const query = typeof parsed?.query === "string" ? parsed.query.trim() : "";
		if (query.length < 2 || query.length > 200)
			return reply({ error: "Enter 2–200 characters." }, 400);
		const page = parsed?.page ?? 0;
		if (!Number.isInteger(page) || page < 0 || page > MAX_SEARCH_PAGE)
			return reply({ error: "Enter a valid search request." }, 400);
		const budget = await fetch(`${base}/rest/v1/rpc/consume_metadata_lookup`, {
			method: "POST",
			headers,
			body: "{}",
			signal: AbortSignal.timeout(5000),
		});
		if (!budget.ok)
			return reply({ error: "Search is temporarily unavailable." }, 503);
		if ((await budget.json()) !== true)
			return reply(
				{ error: "Search limit reached. Try again in a minute." },
				429,
			);
		return reply(
			await lookup(
				query,
				{
					hardcover: Deno.env.get("HARDCOVER_API_TOKEN"),
					google: Deno.env.get("GOOGLE_BOOKS_API_KEY"),
				},
				fetch,
				async (provider) => {
					const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
					if (!serviceKey) return false;
					const response = await fetch(
						`${base}/rest/v1/rpc/consume_metadata_provider_budget`,
						{
							method: "POST",
							headers: {
								apikey: serviceKey,
								Authorization: `Bearer ${serviceKey}`,
								"Content-Type": "application/json",
							},
							body: JSON.stringify({ provider_name: provider }),
							signal: AbortSignal.timeout(5000),
						},
					);
					return response.ok && (await response.json()) === true;
				},
				{ page },
			),
		);
	} catch {
		return reply(
			{
				error: "Search could not finish. Try again or enter the book manually.",
			},
			503,
		);
	}
}
if (import.meta.main) Deno.serve(handleRequest);
