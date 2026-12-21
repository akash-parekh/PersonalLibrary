import { handleRequest } from "./index.ts";

function assert(value: unknown, message: string) {
	if (!value) throw new Error(message);
}
Deno.test("handler rejects unauthorized calls before providers and checks methods", async () => {
	const original = globalThis.fetch;
	const calls: string[] = [];
	globalThis.fetch = async (input) => {
		calls.push(String(input));
		return new Response("", { status: 401 });
	};
	try {
		const preflight = await handleRequest(
			new Request("http://localhost", { method: "OPTIONS" }),
		);
		assert(preflight.status === 200, "CORS preflight");
		assert(calls.length === 0, "preflight does not call auth");
		assert(
			(await handleRequest(new Request("http://localhost"))).status === 405,
			"reject GET",
		);
		const denied = await handleRequest(
			new Request("http://localhost", {
				method: "POST",
				body: JSON.stringify({ query: "Fixture" }),
			}),
		);
		assert(denied.status === 401, "deny unauthenticated");
		assert(calls.length === 1, "no provider or budget calls after denial");
	} finally {
		globalThis.fetch = original;
	}
});
Deno.test("invalid search and exhausted budget never call providers", async () => {
	const original = globalThis.fetch;
	const calls: string[] = [];
	globalThis.fetch = async (input) => {
		calls.push(String(input));
		return String(input).includes("/auth/")
			? Response.json({ id: "test" })
			: Response.json(false);
	};
	try {
		const invalid = await handleRequest(
			new Request("http://localhost", {
				method: "POST",
				body: JSON.stringify({ query: "x" }),
			}),
		);
		assert(invalid.status === 400, "short query rejected");
		assert(calls.length === 1, "invalid query consumes no budget");
		const limited = await handleRequest(
			new Request("http://localhost", {
				method: "POST",
				body: JSON.stringify({ query: "Fixture" }),
			}),
		);
		assert(limited.status === 429, "budget denial returned");
		assert(calls.length === 3, "no provider call");
	} finally {
		globalThis.fetch = original;
	}
});
Deno.test("malformed search JSON returns a client error without spending budget", async () => {
	const original = globalThis.fetch;
	let calls = 0;
	globalThis.fetch = async () => {
		calls++;
		return Response.json({ id: "fixture" });
	};
	try {
		for (const body of ["{", "null"]) {
			const result = await handleRequest(
				new Request("http://localhost", { method: "POST", body }),
			);
			assert(result.status === 400, "malformed payload rejected");
		}
		assert(calls === 2, "auth only, no budgets or providers");
	} finally {
		globalThis.fetch = original;
	}
});
Deno.test("invalid search pages return a client error without spending budget", async () => {
	const original = globalThis.fetch;
	const calls: string[] = [];
	globalThis.fetch = async (input) => {
		const url = String(input);
		calls.push(url);
		if (url.includes("/auth/")) return Response.json({ id: "fixture" });
		throw new Error("budget or provider called for invalid page");
	};
	try {
		for (const page of [-1, 1.5, "2", 21]) {
			const result = await handleRequest(
				new Request("http://localhost", {
					method: "POST",
					body: JSON.stringify({ query: "Fixture", page }),
				}),
			);
			assert(result.status === 400, "invalid page rejected");
		}
		assert(
			calls.length === 4 && calls.every((url) => url.includes("/auth/")),
			"auth only, no budgets or providers",
		);
	} finally {
		globalThis.fetch = original;
	}
});
Deno.test("global budget denial blocks every provider from the handler", async () => {
	const original = globalThis.fetch;
	const names = [
		"HARDCOVER_API_TOKEN",
		"GOOGLE_BOOKS_API_KEY",
		"SUPABASE_SERVICE_ROLE_KEY",
	];
	const previous = names.map((name) => Deno.env.get(name));
	const calls: string[] = [];
	for (const name of names) Deno.env.set(name, "fixture");
	globalThis.fetch = async (input) => {
		const url = String(input);
		calls.push(url);
		if (url.includes("/auth/")) return Response.json({ id: "fixture" });
		if (url.endsWith("/consume_metadata_lookup")) return Response.json(true);
		if (url.endsWith("/consume_metadata_provider_budget"))
			return Response.json(false);
		throw new Error("Unexpected provider call");
	};
	try {
		const response = await handleRequest(
			new Request("http://localhost", {
				method: "POST",
				body: JSON.stringify({ query: "Fixture" }),
			}),
		);
		const data = await response.json();
		assert(
			response.status === 200 && data.results.length === 0,
			"manual fallback remains available",
		);
		assert(
			calls.length === 4,
			"auth, account budget and two provider reservations only",
		);
		assert(
			calls.every((url) => url.startsWith("http://127.0.0.1:54321/")),
			"no external provider called",
		);
	} finally {
		globalThis.fetch = original;
		names.forEach((name, i) => {
			if (previous[i] === undefined) Deno.env.delete(name);
			else Deno.env.set(name, previous[i]!);
		});
	}
});
