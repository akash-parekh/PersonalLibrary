// The production build supplies the exact public asset list and its version.
const base = new URL(self.registration.scope).pathname;
const assets = new Set(["/assets/book-details-page-DerZxE0A.js","/assets/catalogue-search-BXt7M8dR.js","/assets/collection-controls-BjCgJUc4.js","/assets/cover-preview-8IcZsDMH.js","/assets/discovery-page-BDBQ-9aP.js","/assets/edit-book-page-BoEp2qjK.js","/assets/genres-CIN9mZJs.js","/assets/home-page-CH9dHsNJ.js","/assets/index-CbGBkvBq.css","/assets/index-DGKVkO3c.js","/assets/inter-cyrillic-ext-wght-normal-BOeWTOD4.woff2","/assets/inter-cyrillic-wght-normal-DqGufNeO.woff2","/assets/inter-greek-ext-wght-normal-DlzME5K_.woff2","/assets/inter-greek-wght-normal-CkhJZR-_.woff2","/assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","/assets/inter-latin-wght-normal-Dx4kXJAl.woff2","/assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2","/assets/library-page-TkYn-vJu.js","/assets/library-ui-CST0j908.css","/assets/library-ui-CpDX3sXc.js","/assets/metadata-source-BDycqiud.css","/assets/metadata-source-cqNRaDs0.js","/assets/playfair-display-cyrillic-wght-normal-5WvUvBgz.woff2","/assets/playfair-display-latin-ext-wght-normal-CT1r92Rl.woff2","/assets/playfair-display-latin-wght-normal-BOwq7MWX.woff2","/assets/playfair-display-vietnamese-wght-normal-Cabi7G8-.woff2","/assets/reading-goal-9TWUE7aR.js","/assets/settings-page-CeNv-n5r.js","/assets/settings-page-DUZozgwr.css","/assets/supabase-WJgIbDIN.js","/assets/wishlist-page-n0Sj8yYg.js","/index.html"].map((path) => base + path.slice(1)));
const prefix = "folio-shell-" + base + ":";
const version = prefix + "f972b7a9d2f40d5aa34b37e6b8960b940bd311072ba09924b836e52c3c4c0e6e";

self.addEventListener("install", (event) => {
	event.waitUntil(
		caches.open(version).then((cache) => cache.addAll([...assets])),
	);
});
self.addEventListener("activate", (event) => {
	event.waitUntil(
		(async () => {
			for (const name of await caches.keys()) {
				if (name.startsWith(prefix) && name !== version)
					await caches.delete(name);
			}
			await self.clients.claim();
		})(),
	);
});
self.addEventListener("fetch", (event) => {
	const request = event.request;
	const url = new URL(request.url);
	if (
		request.method !== "GET" ||
		url.origin !== self.location.origin ||
		!url.pathname.startsWith(base) ||
		request.headers.has("authorization")
	)
		return;
	const navigation =
		request.mode === "navigate" &&
		/^\/(?:$|(?:settings|wishlist|library|discover)(?:\/|$))/.test(
			url.pathname.slice(base.length - 1),
		);
	const key = navigation ? base + "index.html" : url.pathname;
	if (!assets.has(key) || (!navigation && url.search)) return;
	event.respondWith(
		(async () => {
			const cached = await (await caches.open(version)).match(key);
			return cached ?? fetch(request);
		})(),
	);
});
