// Real HTTP regression checks against this project's local Supabase stack only.
// No credentials are logged or written to disk. Test accounts are removed finally.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { fromStoredBook, toStoredBook } from "../src/backend/book-mapper.ts";
import { createBookRepository } from "../src/backend/book-repository.ts";
import { emptyBook } from "../src/features/library/book-model.ts";

const status = JSON.parse(
	execFileSync("supabase", ["status", "-o", "json"], { encoding: "utf8" }),
);
const base = status.API_URL;
assert.equal(
	new URL(base).hostname,
	"127.0.0.1",
	"Tests must target the local stack",
);
const publicKey = status.ANON_KEY;
const adminKey = status.SERVICE_ROLE_KEY;
assert.ok(publicKey && adminKey, "Local API keys are required");
const users = [];
const accounts = [];

async function request(
	path,
	{ token = publicKey, method = "GET", body, admin = false } = {},
) {
	const response = await fetch(`${base}${path}`, {
		method,
		headers: {
			apikey: admin ? adminKey : publicKey,
			Authorization: `Bearer ${token}`,
			"Content-Type": "application/json",
			Prefer: "return=representation",
		},
		body: body === undefined ? undefined : JSON.stringify(body),
	});
	const text = await response.text();
	return { status: response.status, data: text ? JSON.parse(text) : null };
}

async function signup() {
	const credentials = {
		email: `folio-test-${randomUUID()}@example.com`,
		password: randomUUID(),
	};
	accounts.push(credentials);
	const result = await request("/auth/v1/signup", {
		method: "POST",
		body: credentials,
	});
	if (result.data?.user?.id) users.push(result.data.user.id);
	assert.equal(result.status, 200, "Local signup succeeds");
	assert.ok(
		result.data.access_token,
		"Local signup creates an authenticated session",
	);
	return result.data.access_token;
}

try {
	const owner = await signup();
	const stranger = await signup();
	const client = createClient(base, status.PUBLISHABLE_KEY, {
		auth: {
			persistSession: false,
			autoRefreshToken: false,
			detectSessionInUrl: false,
		},
	});
	const signedIn = await client.auth.signInWithPassword(accounts[0]);
	assert.equal(signedIn.error, null);
	assert.equal(signedIn.data.user.id, users[0]);
	const refreshedSession = await client.auth.refreshSession();
	assert.equal(refreshedSession.error, null);
	assert.ok(refreshedSession.data.session?.access_token);
	const signedOut = await client.auth.signOut({ scope: "local" });
	assert.equal(signedOut.error, null);
	assert.equal((await client.auth.getSession()).data.session, null);
	const initial = await request("/rest/v1/books?select=*", { token: owner });
	assert.equal(initial.status, 200);
	assert.deepEqual(initial.data, [], "New account has zero inventory");
	const created = await request("/rest/v1/books", {
		token: owner,
		method: "POST",
		body: { title: "HTTP test", isbn: "978-0-306-40615-7" },
	});
	assert.equal(created.status, 201);
	const book = created.data[0];
	assert.equal(book.isbn, "9780306406157");
	const refreshed = await request(`/rest/v1/books?id=eq.${book.id}`, {
		token: owner,
	});
	assert.equal(
		refreshed.data[0].id,
		book.id,
		"Saved book survives a new HTTP read",
	);
	const hidden = await request(`/rest/v1/books?id=eq.${book.id}`, {
		token: stranger,
	});
	assert.equal(hidden.status, 200);
	assert.deepEqual(hidden.data, [], "Other account cannot read private books");
	const deniedUpdate = await request(`/rest/v1/books?id=eq.${book.id}`, {
		token: stranger,
		method: "PATCH",
		body: { notes: "unauthorized" },
	});
	assert.deepEqual(deniedUpdate.data, [], "Other account cannot update");
	const updated = await request(
		`/rest/v1/books?id=eq.${book.id}&version=eq.${book.version}`,
		{
			token: owner,
			method: "PATCH",
			body: { notes: "Saved note" },
		},
	);
	assert.equal(updated.status, 200);
	assert.equal(updated.data[0].version, book.version + 1);
	const stale = await request(
		`/rest/v1/books?id=eq.${book.id}&version=eq.${book.version}`,
		{
			token: owner,
			method: "PATCH",
			body: { notes: "Stale edit" },
		},
	);
	assert.equal(stale.status, 200);
	assert.deepEqual(stale.data, [], "Stale version cannot overwrite newer data");
	const duplicate = await request("/rest/v1/books", {
		token: owner,
		method: "POST",
		body: { title: "Duplicate", isbn: book.isbn },
	});
	assert.equal(duplicate.status, 409);
	const anonymous = await request("/rest/v1/books?select=*");
	assert.ok([401, 403].includes(anonymous.status), "Anonymous read denied");
	const removed = await request(
		`/rest/v1/books?id=eq.${book.id}&version=eq.${updated.data[0].version}`,
		{
			token: owner,
			method: "DELETE",
		},
	);
	assert.equal(removed.status, 200);
	assert.equal(removed.data.length, 1);
	let activeToken = owner;
	const repository = createBookRepository({
		url: base,
		publishableKey: status.PUBLISHABLE_KEY,
		getAccessToken: async () => activeToken,
	});
	assert.deepEqual(await repository.list(), []);
	const input = {
		...emptyBook,
		title: "Repository test",
		metadata: {
			source: "Hardcover",
			id: "1",
			url: "https://hardcover.app/books/2/editions",
			retrievedAt: "2026-12-17T00:00:00.000Z",
			title: "Source title",
			author: "Writer",
			isbn: "",
			totalPages: "",
			genre: "Fiction",
			series: "Series",
		},
		progress: "0",
		progressUnit: "percent",
		rating: "5",
		started: "2026-12-01",
		finished: "2026-12-17",
	};
	const stored = await repository.create(toStoredBook(input));
	const mapped = fromStoredBook(stored);
	const {
		id: mappedId,
		createdAt: mappedCreated,
		version: mappedVersion,
		...roundtrip
	} = mapped;
	assert.equal(mappedId, stored.id);
	assert.ok(mappedCreated);
	assert.equal(mappedVersion, stored.version);
	assert.deepEqual(
		roundtrip,
		input,
		"UI strings, zero progress, null optional values and dates round-trip through PostgreSQL",
	);
	assert.equal((await repository.list())[0].id, stored.id);
	const edited = await repository.update(stored.id, stored.version, {
		notes: "Repository note",
	});
	await assert.rejects(
		repository.update(stored.id, stored.version, { notes: "Stale" }),
		{ code: "CONFLICT_OR_MISSING" },
	);
	const archived = await repository.update(edited.id, edited.version, {
		archived_at: new Date().toISOString(),
	});
	assert.deepEqual(await repository.list(), []);
	assert.equal((await repository.list({ archived: true }))[0].id, archived.id);
	activeToken = stranger;
	assert.deepEqual(await repository.list({ archived: true }), []);
	activeToken = null;
	await assert.rejects(repository.list(), { code: "AUTH_REQUIRED" });
	activeToken = owner;
	await repository.remove(archived.id, archived.version);
	assert.deepEqual(await repository.list({ archived: true }), []);
	const batch = (records, token = owner) =>
		request("/rest/v1/rpc/import_collection", {
			token,
			method: "POST",
			body: { owner_id: users[0], records },
		});
	const wish = { kind: "series", title: "Folio series", priority: "High" };
	const record = { ...toStoredBook(input), author: "Writer", kind: "book" };
	const failed = await batch([wish, record, record]);
	assert.match(failed.data.message, /Record 3 duplicates/);
	assert.deepEqual(await repository.list(), []);
	const seriesPath = "/rest/v1/series_wishes";
	assert.deepEqual((await request(seriesPath, { token: owner })).data, []);
	assert.ok((await batch([wish], stranger)).status >= 400);
	assert.ok((await batch([wish], publicKey)).status >= 400);
	assert.equal((await batch([wish, record])).data, 2);
	assert.equal((await repository.list()).length, 1);
	const [series] = (await request(seriesPath, { token: owner })).data;
	assert.equal(series.title, wish.title);
	assert.deepEqual((await request(seriesPath, { token: stranger })).data, []);
	for (const method of ["PATCH", "DELETE"]) {
		assert.deepEqual(
			(
				await request(seriesPath + "?id=eq." + series.id, {
					token: stranger,
					method,
					body: method === "PATCH" ? { priority: "Low" } : undefined,
				})
			).data,
			[],
		);
	}
	assert.equal(
		(await request(seriesPath, { token: owner })).data[0].priority,
		"High",
	);
	console.log(
		"Mixed import rollback, commit and series owner isolation passed.",
	);
	const goals = "/rest/v1/reading_goals";
	const goal = { year: 2026, target: 12 };
	const insertGoal = (token, body) =>
		request(goals, { method: "POST", token, body });
	assert.ok((await request(goals)).status >= 400);
	assert.ok(
		(await insertGoal(stranger, { ...goal, user_id: users[0] })).status >= 400,
	);
	assert.ok((await insertGoal(owner, { ...goal, target: 0 })).status >= 400);
	assert.equal((await insertGoal(owner, goal)).status, 201);
	assert.equal((await insertGoal(owner, goal)).status, 409);
	assert.equal((await insertGoal(owner, { ...goal, year: 2027 })).status, 201);
	assert.deepEqual((await request(goals, { token: stranger })).data, []);
	for (const method of ["PATCH", "DELETE"]) {
		assert.deepEqual(
			(
				await request(goals + "?year=eq.2026", {
					method,
					token: stranger,
					body: method === "PATCH" ? { target: 99 } : undefined,
				})
			).data,
			[],
		);
	}
	assert.equal(
		(await request(goals + "?year=eq.2026", { token: owner })).data[0].target,
		12,
	);
	assert.equal(
		(await request(goals + "?year=eq.2026", { method: "DELETE", token: owner }))
			.data.length,
		1,
	);
	assert.equal((await request(goals, { token: owner })).data[0].year, 2027);
	console.log("Annual goal validation and account isolation passed.");
	console.log(
		"Backend HTTP and repository checks passed: auth, empty inventory, persistence, isolation, conflict, duplicates, anonymous denial, archive, deletion and session changes.",
	);
} finally {
	for (const id of users) {
		const cleanup = await request(`/auth/v1/admin/users/${id}`, {
			token: adminKey,
			admin: true,
			method: "DELETE",
		});
		assert.equal(cleanup.status, 200, "Temporary test user cleanup succeeds");
	}
}
