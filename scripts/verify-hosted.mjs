import { readFileSync } from "node:fs";
import { readHostedConfig } from "./hosted-config.mjs";

export async function verifyBackend({ api, key }, confirm = true) {
	async function request(path, method = "GET") {
		return fetch(api + path, {
			method,
			headers: { apikey: key },
			redirect: "error",
			signal: AbortSignal.timeout(15000),
		});
	}
	const auth = await request("/auth/v1/settings");
	if (!auth.ok) throw new Error("Check project reference and publishable key.");
	const settings = await auth.json();
	if (
		settings.external?.email !== true ||
		settings.external?.google !== true ||
		settings.disable_signup !== false ||
		settings.mailer_autoconfirm !== !confirm
	)
		throw new Error("Unexpected email, Google or confirmation settings.");
	for (const table of [
		"books",
		"series_wishes",
		"reading_goals",
		"metadata_provider_requests",
		"metadata_provider_state",
		"metadata_lookup_limits",
	]) {
		const result = await request("/rest/v1/" + table + "?select=*&limit=0");
		if (
			![401, 403].includes(result.status) ||
			(await result.json()).code !== "42501"
		)
			throw new Error("Expected anonymous permission denial on " + table);
	}
	for (const name of ["metadata-lookup", "delete-account"]) {
		const edge = await request("/functions/v1/" + name, "POST");
		if (edge.status !== 401)
			throw new Error("Expected anonymous " + name + " request to return 401.");
	}
}
if (import.meta.main) {
	const config = readHostedConfig();
	await verifyBackend(config);
	for (const path of [
		"",
		"library/",
		"library/new/",
		"settings/",
		"discover/",
		"wishlist/",
		"sw.js",
		"library/00000000-0000-4000-8000-000000000000",
	]) {
		const reply = await fetch(config.site + path, {
			redirect: "error",
			signal: AbortSignal.timeout(15000),
		});
		const expectedStatus = path.includes("00000000-") ? 404 : 200;
		const file = path === "sw.js" ? path : "index.html";
		if (
			reply.status !== expectedStatus ||
			(await reply.text()) !== readFileSync("dist-hosted/" + file, "utf8")
		)
			throw new Error("Check SPA fallback at " + config.site + path);
	}
	console.log("Hosted email settings, anonymous access and web routes passed.");
}
