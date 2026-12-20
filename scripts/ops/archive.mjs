import {
	createCipheriv,
	createDecipheriv,
	createHash,
	randomBytes,
} from "node:crypto";

export const digest = (bytes) =>
	createHash("sha256").update(bytes).digest("hex");
export const day = (date = new Date()) =>
	[
		date.getFullYear(),
		String(date.getMonth() + 1).padStart(2, "0"),
		String(date.getDate()).padStart(2, "0"),
	].join("-");
export function expired(name, now = new Date()) {
	const floor = new Date(now);
	floor.setDate(floor.getDate() - 29);
	return (
		/^\d{4}-\d\d-\d\d\.folio$/.test(name) && name.slice(0, 10) < day(floor)
	);
}
export function seal(data, key) {
	const iv = randomBytes(12);
	const cipher = createCipheriv("aes-256-gcm", key, iv);
	const body = Buffer.concat([
		cipher.update(JSON.stringify(data), "utf8"),
		cipher.final(),
	]);
	return Buffer.concat([iv, cipher.getAuthTag(), body]);
}
export function open(bytes, key, project) {
	const decipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12));
	decipher.setAuthTag(bytes.subarray(12, 28));
	const data = JSON.parse(
		Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]),
	);
	validate(data, project);
	return data;
}
export function validate(data, project) {
	if (
		data.format !== 1 ||
		data.project !== project ||
		!data.private ||
		!data.migrations.length ||
		data.schema?.length !== data.migrations.length ||
		!data.schema.every((s) => typeof s === "string" && s.trim()) ||
		!Number.isFinite(Date.parse(data.created))
	)
		throw Error("Snapshot header");
	const ids = new Set(data.users.map((u) => u.id));
	for (const row of [...data.books, ...data.wishes, ...data.goals])
		if (!ids.has(row.user_id)) throw Error("Owner missing");
	const objects = new Set();
	for (const item of data.objects) {
		if (
			!/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpeg|png|webp)$/.test(item.path) ||
			!item.path.startsWith(item.owner + "/") ||
			objects.has(item.path)
		)
			throw Error("Invalid object");
		const content = Buffer.from(item.content, "base64");
		if (
			!item.type ||
			!content.length ||
			content.length !== item.size ||
			digest(content) !== item.sha256
		)
			throw Error("Cover integrity");
		objects.add(item.path);
	}
	for (const b of data.books)
		if (
			b.cover?.source === "Upload" &&
			(!objects.has(b.cover.path) || !b.cover.path.startsWith(b.user_id + "/"))
		)
			throw Error("Missing private cover");
}
export function logIssues(events) {
	if (!Array.isArray(events)) throw Error("Unknown log response");
	const codes = events
		.filter((e) => e.event_message.includes("/functions/v1/metadata-lookup"))
		.map((e) => {
			const m = e.event_message.match(/\|\s*(\d{3})\s*\|/);
			if (!m) throw Error("Unexpected log format");
			return Number(m[1]);
		});
	const issues = [];
	if (codes.some((c) => c >= 500)) issues.push("metadata 5xx");
	if (codes.includes(429)) issues.push("metadata 429");
	if (codes.filter((c) => c === 401).length >= 10)
		issues.push("metadata 401 spike");
	if (events.length >= 1000) issues.push("log window saturated");
	return issues;
}
export function transition(previous, current) {
	const opened = current.filter((x) => !previous.includes(x));
	const recovered = previous.filter((x) => !current.includes(x));
	if (!opened.length && !recovered.length) return null;
	return {
		kind: opened.length ? "Alert" : "Recovery",
		lines: [
			...opened.map((x) => "Failed or warning - " + x),
			...recovered.map((x) => "Recovered - " + x),
			...current
				.filter((x) => !opened.includes(x))
				.map((x) => "Still active - " + x),
		],
	};
}
