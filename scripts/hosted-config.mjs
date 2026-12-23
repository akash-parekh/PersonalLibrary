import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

export function hostedConfig(env) {
	const {
		PROJECT_REF: ref,
		PUBLISHABLE_KEY: key,
		SITE_URL: site,
		GOOGLE_WEB_CLIENT_ID: googleClientId,
	} = env;
	if (
		Object.keys(env).some(
			(name) =>
				![
					"PROJECT_REF",
					"PUBLISHABLE_KEY",
					"SITE_URL",
					"GOOGLE_WEB_CLIENT_ID",
				].includes(name),
		)
	)
		throw new Error(
			"Only PROJECT_REF, PUBLISHABLE_KEY, SITE_URL and GOOGLE_WEB_CLIENT_ID belong in the hosted client configuration.",
		);
	if (!/^[a-z0-9]{20}$/.test(ref ?? ""))
		throw new Error("Expected a Supabase project reference.");
	if (!/^sb_publishable_[a-zA-Z0-9_-]{20,}$/.test(key ?? ""))
		throw new Error("Expected a Supabase publishable key.");
	if (
		googleClientId !== undefined &&
		!/^[0-9a-zA-Z_-]+\.apps\.googleusercontent\.com$/.test(googleClientId)
	)
		throw new Error("Expected a Google web client ID.");
	const url = URL.parse(site);
	if (
		!url ||
		url.protocol !== "https:" ||
		url.origin + url.pathname !== site ||
		!/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(url.hostname) ||
		/\.(localhost|local|internal)$/.test(url.hostname) ||
		!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(url.pathname)
	)
		throw new Error(
			"SITE_URL must be an exact public HTTPS directory URL ending in /.",
		);
	return {
		ref,
		key,
		site,
		base: url.pathname,
		api: "https://" + ref + ".supabase.co",
		googleClientId: googleClientId ?? "",
	};
}

export function readHostedConfig() {
	try {
		return hostedConfig(parseEnv(readFileSync(".env.hosted.local", "utf8")));
	} catch (error) {
		if (error.code === "ENOENT")
			throw new Error(
				"Create .env.hosted.local following docs/progress/HOSTED_RELEASE.md.",
			);
		throw error;
	}
}
