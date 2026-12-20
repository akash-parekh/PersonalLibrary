import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { fromStoredBook, toStoredBook } from "../src/backend/book-mapper.ts";
import { fileError, saveWithCover } from "../src/backend/covers.ts";
import { emptyBook } from "../src/features/library/book-model.ts";

const status = JSON.parse(
	execFileSync("supabase", ["status", "-o", "json"], { encoding: "utf8" }),
);
assert.equal(new URL(status.API_URL).hostname, "127.0.0.1");
const client = (key = status.ANON_KEY) =>
	createClient(status.API_URL, key, {
		auth: { persistSession: false, autoRefreshToken: false },
	});
const admin = client(status.SERVICE_ROLE_KEY);
const users = [];
const storage = (c) => c.storage.from("book-covers");
const unwrap = ({ data, error }) => {
	assert.ifError(error);
	return data;
};
async function account() {
	const c = client(),
		email = randomUUID() + "@example.com",
		password = randomUUID();
	const { user } = unwrap(
		await admin.auth.admin.createUser({ email, password, email_confirm: true }),
	);
	users.push(user.id);
	unwrap(await c.auth.signInWithPassword({ email, password }));
	return c;
}
const file = new File(
	[
		Buffer.from(
			"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
			"base64",
		),
	],
	"private.png",
	{ type: "image/png" },
);
// Node lacks browser image decoding. Exercise the real upload, write and cleanup paths.
globalThis.createImageBitmap = async () => ({ close() {} });
const draft = {
	...emptyBook,
	title: "Fixture",
	cover: { source: "Draft", file },
};
try {
	const a = await account(),
		b = await account(),
		uid = users[0];
	const bucket = storage(a);
	const google = {
		source: "Google Books",
		id: "abc",
		url: "https://books.google.com/books?id=abc",
		image: "https://books.google.com/books/content?id=abc&zoom=1",
	};
	const linked = unwrap(
		await a
			.from("books")
			.insert({ title: "Google fixture", cover: google })
			.select()
			.single(),
	);
	assert.deepEqual(linked.cover, google);
	assert.ok(
		(
			await a
				.from("books")
				.update({
					cover: { ...google, image: "https://example.com/image.png" },
				})
				.eq("id", linked.id)
		).error,
	);
	const fake = new File(["<svg/>"], "fake.png", { type: "image/png" });
	await assert.rejects(
		saveWithCover(
			a,
			uid,
			{ ...draft, cover: { source: "Draft", file: fake } },
			null,
			async () => {},
		),
		/could not be read/,
	);
	const list = async () => unwrap(await bucket.list(uid));
	assert.ok(fileError(new File(["bad"], "x.svg", { type: "image/svg+xml" })));
	assert.ok(
		fileError(
			new File([new Uint8Array(5242881)], "x.png", { type: "image/png" }),
		),
	);
	assert.ok(
		(
			await bucket.upload(
				uid + "/" + randomUUID() + ".png",
				new Blob(["bad"], { type: "text/plain" }),
			)
		).error,
	);
	await assert.rejects(
		saveWithCover(a, uid, draft, null, async () => {
			throw Error("conflict");
		}),
		/conflict/,
	);
	assert.equal((await list()).length, 0);
	const book = await saveWithCover(a, uid, draft, null, async (ready) =>
		fromStoredBook(
			unwrap(
				await a.from("books").insert(toStoredBook(ready)).select().single(),
			),
		),
	);
	const path = book.cover.path;
	assert.equal(unwrap(await bucket.download(path)).size, file.size);
	assert.ok((await bucket.update(path, file)).error);
	for (const other of [b, client()]) {
		assert.ok((await storage(other).download(path)).error);
		assert.ok(
			(await storage(other).upload(uid + "/" + randomUUID() + ".png", file))
				.error,
		);
		await storage(other).remove([path]);
		assert.equal((await storage(other).list(uid)).data?.length ?? 0, 0);
	}
	assert.ok((await b.from("books").insert(toStoredBook(book))).error);
	assert.ok(
		(
			await a
				.from("books")
				.update({ cover: { source: "Upload", path: "../unsafe" } })
				.eq("id", book.id)
		).error,
	);
	await bucket.remove([path]);
	assert.equal(unwrap(await bucket.download(path)).size, file.size);
	const change = async (ready) =>
		fromStoredBook(
			unwrap(
				await a
					.from("books")
					.update(toStoredBook(ready))
					.eq("id", book.id)
					.select()
					.single(),
			),
		);
	const next = await saveWithCover(a, uid, draft, book.cover, change);
	assert.notEqual(next.cover.path, path);
	assert.equal((await list()).length, 1);
	assert.ok((await bucket.download(path)).error);
	await saveWithCover(
		a,
		uid,
		{ ...next, cover: undefined },
		next.cover,
		change,
	);
	assert.equal((await list()).length, 0);
	console.log(
		"Cover upload, owner isolation, validation, immutable access, failed save, replacement and removal passed.",
	);
} finally {
	for (const id of users) {
		const files = unwrap(await storage(admin).list(id));
		if (files.length)
			unwrap(await storage(admin).remove(files.map((f) => id + "/" + f.name)));
		unwrap(await admin.auth.admin.deleteUser(id));
	}
}
