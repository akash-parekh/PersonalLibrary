import assert from "node:assert/strict";
import { test } from "node:test";
import { handleRequest } from "../supabase/functions/delete-account/handler.ts";

const base = "http://127.0.0.1:54321";
const userId = "123e4567-e89b-12d3-a456-426614174000";
const env = (name) =>
	({
		SUPABASE_URL: base,
		SUPABASE_ANON_KEY: "publishable-fixture",
		SUPABASE_SERVICE_ROLE_KEY: "service-fixture",
	})[name];

function request(method = "POST", headers = {}, body = "") {
	return new Request(base + "/functions/v1/delete-account", {
		method,
		headers,
		body: method === "GET" || method === "HEAD" ? undefined : body,
	});
}

test("rejects preflight-free methods and missing sessions before calling Supabase", async () => {
	const calls = [];
	const fetcher = async (url) => {
		calls.push(String(url));
		throw new Error("must not call");
	};
	const preflight = await handleRequest(request("OPTIONS"), { env, fetcher });
	assert.equal(preflight.status, 200);
	const get = await handleRequest(request("GET"), { env, fetcher });
	assert.equal(get.status, 405);
	const anonymous = await handleRequest(request("POST"), { env, fetcher });
	assert.equal(anonymous.status, 401);
	const missing = await handleRequest(
		request("POST", { authorization: "Bearer token" }),
		{ env: () => undefined, fetcher },
	);
	assert.equal(missing.status, 503);
	assert.deepEqual(calls, []);
});

test("rejects an invalid session and oversized bodies without admin access", async () => {
	const calls = [];
	const fetcher = async (url) => {
		calls.push(String(url));
		return new Response("", { status: 401 });
	};
	const denied = await handleRequest(
		request("POST", { authorization: "Bearer bad" }),
		{ env, fetcher },
	);
	assert.equal(denied.status, 401);
	assert.equal(calls.length, 1);
	assert.equal(await calls[0], base + "/auth/v1/user");
	const oversized = await handleRequest(
		request("POST", { authorization: "Bearer token" }, "x".repeat(1025)),
		{ env, fetcher },
	);
	assert.equal(oversized.status, 400);
	assert.equal(calls.length, 1);
});

test("deletes the authenticated user, cascading rows and clearing covers", async () => {
	const calls = [];
	const fetcher = async (url, init = {}) => {
		const entry = {
			url: String(url),
			method: init.method ?? "GET",
			headers: init.headers,
			body: init.body ? JSON.parse(init.body) : undefined,
		};
		calls.push(entry);
		if (entry.url.endsWith("/auth/v1/user"))
			return Response.json({ id: userId });
		if (entry.url.endsWith("/auth/v1/admin/users/" + userId))
			return new Response(null, { status: 200 });
		if (entry.url.endsWith("/storage/v1/object/list/book-covers"))
			return entry.body.offset === 0 &&
				calls.filter((c) => c.url === entry.url).length === 1
				? Response.json([
						{ name: "one.png" },
						{ name: userId + "/two.webp" },
						{ name: "not-an-image.txt" },
						{ name: "../escape.png" },
					])
				: Response.json([]);
		if (entry.url.endsWith("/storage/v1/object/book-covers"))
			return Response.json([]);
		throw new Error("Unexpected " + entry.url);
	};
	const response = await handleRequest(
		request("POST", { authorization: "Bearer user-token" }),
		{ env, fetcher },
	);
	assert.equal(response.status, 200);
	assert.deepEqual(await response.json(), {
		deleted: true,
		coversCleared: true,
	});
	const auth = calls[0];
	assert.equal(auth.headers.Authorization, "Bearer user-token");
	assert.equal(auth.headers.apikey, "publishable-fixture");
	const admin = calls.find((c) => c.url.includes("/admin/users/"));
	assert.equal(admin.method, "DELETE");
	assert.equal(admin.headers.Authorization, "Bearer service-fixture");
	assert.equal(admin.headers.apikey, "service-fixture");
	const removed = calls.find((c) => c.url.endsWith("/object/book-covers"));
	assert.deepEqual(removed.body, {
		prefixes: [userId + "/one.png", userId + "/two.webp"],
	});
});

test("reports an incomplete admin deletion and keeps storage untouched", async () => {
	const calls = [];
	const fetcher = async (url) => {
		calls.push(String(url));
		if (String(url).endsWith("/auth/v1/user"))
			return Response.json({ id: userId });
		return new Response("", { status: 500 });
	};
	const response = await handleRequest(
		request("POST", { authorization: "Bearer token" }),
		{ env, fetcher },
	);
	assert.equal(response.status, 502);
	assert.equal(
		calls.some((url) => url.includes("/storage/")),
		false,
	);
});

test("a deleted account still succeeds when cover cleanup is unavailable", async () => {
	const fetcher = async (url) => {
		if (String(url).endsWith("/auth/v1/user"))
			return Response.json({ id: userId });
		if (String(url).includes("/admin/users/"))
			return new Response(null, { status: 200 });
		return new Response("", { status: 500 });
	};
	const response = await handleRequest(
		request("POST", { authorization: "Bearer token" }),
		{ env, fetcher },
	);
	assert.equal(response.status, 200);
	assert.deepEqual(await response.json(), {
		deleted: true,
		coversCleared: false,
	});
});

for (const count of [100, 101, 2101]) {
	test(`verifies removal of all ${count} uploaded covers`, async () => {
		const remaining = new Set(
			Array.from({ length: count }, (_, i) => `${userId}/${i}.png`),
		);
		let verified = false;
		const fetcher = async (url, init) => {
			if (url.endsWith("/user")) return Response.json({ id: userId });
			if (url.includes("/admin/users/")) return Response.json({});
			const body = JSON.parse(init.body);
			if (url.includes("/list/")) {
				assert.equal(body.prefix, userId + "/");
				const page = [...remaining].slice(
					body.offset,
					body.offset + body.limit,
				);
				verified = remaining.size === 0;
				return Response.json(
					page.map((path) => ({ name: path.split("/")[1] })),
				);
			}
			assert.equal(init.method, "DELETE");
			assert.ok(body.prefixes.length <= 100);
			for (const path of body.prefixes) assert.ok(remaining.delete(path));
			return Response.json([]);
		};
		const response = await handleRequest(
			request("POST", { authorization: "Bearer token" }),
			{ env, fetcher },
		);
		assert.deepEqual(await response.json(), {
			deleted: true,
			coversCleared: true,
		});
		assert.equal(remaining.size, 0);
		assert.ok(verified);
	});
}

test("a successful storage response cannot hide a retained cover", async () => {
	let attempts = 0;
	const fetcher = async (url) => {
		if (url.endsWith("/user")) return Response.json({ id: userId });
		if (url.includes("/list/")) {
			if (++attempts > 2) throw new Error("Repeated storage listing");
			return Response.json([{ name: "retained.png" }]);
		}
		return Response.json({});
	};
	const response = await handleRequest(
		request("POST", { authorization: "Bearer token" }),
		{ env, fetcher },
	);
	assert.deepEqual(await response.json(), {
		deleted: true,
		coversCleared: false,
	});
	assert.equal(attempts, 2);
});
