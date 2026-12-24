import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { buildHosted } from "./build-hosted.mjs";
import { deploymentSteps } from "./deploy-backend.mjs";
import { hostedConfig } from "./hosted-config.mjs";
import { verifyBackend } from "./verify-hosted.mjs";

const env = {
	PROJECT_REF: "a".repeat(20),
	PUBLISHABLE_KEY: "sb_publishable_" + "b".repeat(28),
	SITE_URL: "https://folio.example/PersonalLibrary/",
};
test("explicit project and web base", () => {
	const config = hostedConfig(env);
	assert.equal(config.base, "/PersonalLibrary/");
	assert.equal(config.api, "https://" + env.PROJECT_REF + ".supabase.co");
	assert.equal(
		hostedConfig({ ...env, SITE_URL: "https://folio.example/" }).base,
		"/",
	);
});
test("accept a public Google web client ID for native sign-in", () => {
	const googleClientId = "1234567890-abcDEF_123.apps.googleusercontent.com";
	const config = hostedConfig({ ...env, GOOGLE_WEB_CLIENT_ID: googleClientId });
	assert.equal(config.googleClientId, googleClientId);
	assert.equal(hostedConfig(env).googleClientId, "");
	assert.throws(() =>
		hostedConfig({ ...env, GOOGLE_WEB_CLIENT_ID: "google-client-secret" }),
	);
});
test("hosted Android builds require a Google web client ID", async (t) => {
	const outDir = await mkdtemp(join(tmpdir(), "folio-android-test-"));
	t.after(() => rm(outDir, { recursive: true, force: true }));
	await assert.rejects(
		buildHosted(hostedConfig(env), true, outDir),
		/require GOOGLE_WEB_CLIENT_ID/,
	);
});
test("reject unsafe redirects, unexpected secrets and wrong key types", () => {
	for (const site of [
		"https://localhost/",
		"http://folio.example/",
		"https://127.0.0.1/",
		"https://folio.example/*",
		"https://folio.example/?redirect=x",
		"https://user@folio.example/",
		"https://folio.example/subpath",
		"https://folio.example/../",
	]) {
		assert.throws(() => hostedConfig({ ...env, SITE_URL: site }));
	}
	for (const extra of [
		{ PROJECT_REF: "local" },
		{ PUBLISHABLE_KEY: "sb_secret_" + "b".repeat(28) },
		{ HARDCOVER_API_TOKEN: "private" },
	])
		assert.throws(() => hostedConfig({ ...env, ...extra }));
});
test("release checks fail on autoconfirm, missing tables, exposed data or lookup", async (t) => {
	let confirm = true,
		table = 401,
		edge = 401,
		google = true;
	t.mock.method(globalThis, "fetch", async (url) => {
		if (url.endsWith("/settings"))
			return Response.json({
				external: { email: true, google },
				disable_signup: false,
				mailer_autoconfirm: !confirm,
			});
		if (url.includes("/functions/"))
			return new Response(null, { status: edge });
		return Response.json({ code: "42501" }, { status: table });
	});
	const config = hostedConfig(env);
	await verifyBackend(config);
	confirm = false;
	await assert.rejects(verifyBackend(config), /confirmation/);
	confirm = true;
	google = false;
	await assert.rejects(verifyBackend(config), /Google/);
	google = true;
	for (table of [200, 404])
		await assert.rejects(verifyBackend(config), /permission/);
	table = 401;
	edge = 200;
	await assert.rejects(verifyBackend(config), /401/);
});

test("deployment defaults to a dry run and pins every command to one remote", () => {
	const ref = env.PROJECT_REF;
	const remote = "--remote=" + ref;
	assert.deepEqual(deploymentSteps(ref, []), [
		["db", "push", remote, "--skip-vault", "--dry-run"],
	]);
	assert.throws(() => deploymentSteps(ref, ["apply", "another"]), /matching/);
	const secrets = "HARDCOVER_API_TOKEN=fixture1\nGOOGLE_BOOKS_API_KEY=fixture2";
	assert.throws(
		() =>
			deploymentSteps(
				ref,
				["apply", ref],
				() => secrets + "\nEXTRA=unexpected",
			),
		/only/,
	);
	const steps = deploymentSteps(ref, ["apply", ref], () => secrets);
	assert.deepEqual(
		steps.map((step) => step[0]),
		["db", "secrets", "functions", "functions"],
	);
	assert.deepEqual(
		steps.filter((step) => step[0] === "functions").map((step) => step[2]),
		["metadata-lookup", "delete-account"],
	);
	assert.ok(
		steps.every(
			(step) => step.includes(remote) && !step.join(" ").includes("fixture"),
		),
	);
});
