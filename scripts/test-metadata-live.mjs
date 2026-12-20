// Explicit live provider verification; only public search text leaves this machine.
// Provider credentials are read from an ignored server file and never logged.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { loadEnvFile } from "node:process";
import { fromStoredBook, toStoredBook } from "../src/backend/book-mapper.ts";
import { emptyBook } from "../src/features/library/book-model.ts";
import { reviewedMetadata } from "../src/features/metadata/metadata-review.ts";
import { lookup } from "../supabase/functions/metadata-lookup/providers.ts";

loadEnvFile("supabase/functions/.env.local");
const status = JSON.parse(
	execFileSync("supabase", ["status", "-o", "json"], { encoding: "utf8" }),
);
assert.equal(new URL(status.API_URL).hostname, "127.0.0.1");
const keys = {
	hardcover: process.env.HARDCOVER_API_TOKEN,
	google: process.env.GOOGLE_BOOKS_API_KEY,
};
assert.ok(
	keys.hardcover && keys.google,
	"Both server credentials must be configured",
);
async function providerFetch(url, init) {
	const response = await fetch(url, init);
	console.log("Provider HTTP", new URL(url).hostname, response.status);
	return response;
}
const hard = await lookup("9780547928227", keys, providerFetch);
console.log(
	"Hardcover ISBN outcome",
	JSON.stringify({
		sources: hard.results.map((x) => x.source),
		count: hard.results.length,
		warnings: hard.warnings,
	}),
);
assert.ok(
	hard.results.some((x) => x.source === "Hardcover"),
	"Hardcover must return a real edition",
);
assert.ok(
	hard.results.some((x) => x.isbn === "9780547928227"),
	"Exact ISBN edition returned",
);
const title = await lookup("The Hobbit Tolkien", keys, providerFetch);
console.log(
	"Title outcome",
	JSON.stringify({
		sources: title.results.map((x) => x.source),
		count: title.results.length,
		warnings: title.warnings,
	}),
);
assert.ok(
	title.results.some((x) => x.source === "Hardcover"),
	"Title search must resolve Hardcover editions",
);
const google = await lookup(
	"9780547928227",
	{ google: keys.google },
	providerFetch,
);
console.log(
	"Google fallback outcome",
	JSON.stringify({
		sources: google.results.map((x) => x.source),
		count: google.results.length,
		warnings: google.warnings,
	}),
);
assert.ok(
	google.results.some((x) => x.source === "Google Books"),
	"Google Books must return a real result",
);
for (const result of [hard, google]) {
	const candidate = result.results[0];
	assert.ok(candidate.image);
	const response = await fetch(candidate.image);
	assert.ok(
		response.ok && response.headers.get("content-type")?.startsWith("image/"),
	);
	console.log(
		candidate.source,
		"cover",
		response.status,
		(await response.arrayBuffer()).byteLength,
	);
}
for (const query of [
	"The God of Small Things Arundhati Roy",
	"A Brief History of Time Stephen Hawking",
]) {
	const coverage = await lookup(query, keys, providerFetch);
	assert.ok(coverage.results.length > 0, "Known title has catalogue coverage");
	console.log(
		"Coverage",
		JSON.stringify({
			query,
			count: coverage.results.length,
			source: coverage.results[0].source,
		}),
	);
}
const empty = await lookup("foliozzqvx20261217nomatch", keys, providerFetch);
assert.equal(
	empty.results.length,
	0,
	"Unmatched query returns empty for manual fallback",
);
console.log("Live empty-result fallback passed.");
const providerError = await lookup(
	"9780547928227",
	{ hardcover: "invalid-verification-token", google: keys.google },
	providerFetch,
);
assert.ok(
	providerError.results.some((x) => x.source === "Google Books"),
	"Live Hardcover rejection falls back",
);
const allErrors = await lookup(
	"9780547928227",
	{
		hardcover: "invalid-verification-token",
		google: "invalid-verification-key",
	},
	providerFetch,
);
assert.deepEqual(
	allErrors.results,
	[],
	"Live provider rejections preserve manual fallback",
);
assert.ok(allErrors.warnings.some((x) => x.includes("manually")));
console.log("Live provider-error/fallback checks passed.");
let userId;
async function api(
	path,
	{ method = "GET", body, token = status.ANON_KEY, admin = false } = {},
) {
	const response = await fetch(`${status.API_URL}${path}`, {
		method,
		headers: {
			apikey: admin ? status.SERVICE_ROLE_KEY : status.ANON_KEY,
			Authorization: `Bearer ${token}`,
			"Content-Type": "application/json",
			Prefer: "return=representation",
		},
		body: body === undefined ? undefined : JSON.stringify(body),
	});
	const data = await response.json();
	return { status: response.status, data };
}
try {
	const signup = await api("/auth/v1/signup", {
		method: "POST",
		body: {
			email: `folio-metadata-${randomUUID()}@example.com`,
			password: randomUUID(),
		},
	});
	userId = signup.data.user?.id;
	assert.equal(signup.status, 200);
	assert.ok(userId);
	const token = signup.data.access_token;
	const anon = await api("/functions/v1/metadata-lookup", {
		method: "POST",
		body: { query: "The Hobbit" },
	});
	assert.equal(anon.status, 401);
	const result = await api("/functions/v1/metadata-lookup", {
		method: "POST",
		token,
		body: { query: "9780547928227" },
	});
	console.log(
		"Local function outcome",
		JSON.stringify({
			status: result.status,
			count: result.data.results?.length,
			error: result.data.error,
			warnings: result.data.warnings,
		}),
	);
	assert.equal(result.status, 200);
	assert.ok(result.data.results.some((x) => x.source === "Hardcover"));
	assert.deepEqual(
		(await api("/rest/v1/books?select=id", { token })).data,
		[],
		"Lookup never saves a book",
	);
	const chosen = result.data.results[0];
	const draft = reviewedMetadata(
		{
			...emptyBook,
			notes: "Private fixture",
			ownership: "Owned",
			reading: "Reading",
			progress: "10",
		},
		chosen,
		["title", "author", "isbn", "totalPages", "genre", "series"],
		new Date().toISOString(),
	);
	const saved = await api("/rest/v1/books", {
		method: "POST",
		token,
		body: toStoredBook(draft),
	});
	assert.equal(saved.status, 201);
	const id = saved.data[0].id;
	const read = await api(`/rest/v1/books?id=eq.${id}`, { token });
	const mapped = fromStoredBook(read.data[0]);
	assert.deepEqual(mapped.metadata, draft.metadata);
	assert.equal(mapped.notes, "Private fixture");
	assert.equal(mapped.genre, chosen.genre);
	assert.equal(mapped.series, chosen.series);
	const refreshed = reviewedMetadata(
		mapped,
		chosen,
		["genre", "series"],
		new Date().toISOString(),
	);
	const update = await api(
		`/rest/v1/books?id=eq.${id}&version=eq.${mapped.version}`,
		{ method: "PATCH", token, body: toStoredBook(refreshed) },
	);
	assert.equal(update.status, 200);
	assert.equal(update.data.length, 1);
	assert.equal(update.data[0].notes, "Private fixture");
	const stale = await api(
		`/rest/v1/books?id=eq.${id}&version=eq.${mapped.version}`,
		{ method: "PATCH", token, body: toStoredBook(refreshed) },
	);
	assert.deepEqual(stale.data, []);
	console.log(
		"Live lookup, saved attribution/genre/series, reviewed refresh and stale-write rejection passed.",
	);
} finally {
	if (userId)
		assert.equal(
			(
				await api(`/auth/v1/admin/users/${userId}`, {
					method: "DELETE",
					token: status.SERVICE_ROLE_KEY,
					admin: true,
				})
			).status,
			200,
			"Temporary account removed",
		);
}
