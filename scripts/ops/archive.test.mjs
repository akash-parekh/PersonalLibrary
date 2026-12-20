import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import test from "node:test";
import {
	digest,
	expired,
	logIssues,
	open,
	seal,
	transition,
} from "./archive.mjs";

const id = randomUUID(),
	path = id + "/" + randomUUID() + ".png",
	bytes = Buffer.from("private"),
	key = randomBytes(32);
const data = {
	format: 1,
	project: "test",
	private: true,
	created: new Date().toISOString(),
	migrations: ["123"],
	schema: ["SQL"],
	users: [{ id }],
	books: [
		{
			user_id: id,
			notes: "private notes",
			cover: { source: "Upload", path },
			archived_at: "2026-01-01",
		},
	],
	wishes: [{ user_id: id }],
	goals: [{ user_id: id }],
	objects: [
		{
			path,
			owner: id,
			type: "image/png",
			size: bytes.length,
			sha256: digest(bytes),
			content: bytes.toString("base64"),
		},
	],
};
test("private snapshot and object round trip", () => {
	const saved = seal(data, key);
	assert.ok(!saved.includes("private notes"));
	assert.deepEqual(open(saved, key, "test"), data);
	assert.throws(() => open(saved, key, "other"));
	assert.throws(() => open(saved, randomBytes(32), "test"));
	saved[42] ^= 1;
	assert.throws(() => open(saved, key, "test"));
});
test("missing references, invalid cover paths and hashes fail closed", () => {
	for (const patch of [
		{ private: false },
		{ schema: [] },
		{ objects: [] },
		{ users: [] },
		{ objects: [{ ...data.objects[0], path: "../file" }] },
		{ objects: [{ ...data.objects[0], sha256: "bad" }] },
	])
		assert.throws(() => open(seal({ ...data, ...patch }, key), key, "test"));
});
test("retention keeps 30 calendar dates and ignores unrelated files", () => {
	const date = new Date(2026, 0, 7);
	assert.ok(expired("2025-12-08.folio", date));
	for (const file of [
		"2025-12-09.folio",
		"2026-01-07.folio",
		"2025-01-01.txt",
		"old.folio",
	])
		assert.ok(!expired(file, date));
});
test("incident transitions are deduplicated and recovery is explicit", () => {
	assert.equal(transition(["x"], ["x"]), null);
	assert.equal(transition([], ["x"]).kind, "Alert");
	assert.equal(transition(["x"], []).kind, "Recovery");
	assert.deepEqual(transition(["a", "b"], ["b"]).lines, [
		"Recovered - a",
		"Still active - b",
	]);
});
test("rejects repeated auth failures and flags throttling and server errors", () => {
	const hit = (code) => ({
		event_message:
			"POST | " + code + " | https://example.com/functions/v1/metadata-lookup",
	});
	assert.deepEqual(logIssues([hit(401), hit(200)]), []);
	assert.equal(
		logIssues([...Array(10).fill(hit(401)), hit(429), hit(503)]).length,
		3,
	);
});
