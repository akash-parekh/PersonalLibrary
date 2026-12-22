// The production build supplies the exact public asset list and its version.
const base = new URL(self.registration.scope).pathname;
const assets = new Set(["/assets/book-details-page-U-k-L9Bh.js","/assets/catalogue-search-CJ4Xo0M_.js","/assets/collection-controls-C0wTj4Kj.js","/assets/cover-preview-DY3Krd95.js","/assets/discovery-page-Dh3GzH7l.js","/assets/edit-book-page-okvAwMix.js","/assets/genres-CIN9mZJs.js","/assets/home-page-Cyoh_MfG.js","/assets/index-D3UUB8Ig.css","/assets/index-DLLvdQU1.js","/assets/inter-cyrillic-ext-wght-normal-BOeWTOD4.woff2","/assets/inter-cyrillic-wght-normal-DqGufNeO.woff2","/assets/inter-greek-ext-wght-normal-DlzME5K_.woff2","/assets/inter-greek-wght-normal-CkhJZR-_.woff2","/assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","/assets/inter-latin-wght-normal-Dx4kXJAl.woff2","/assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2","/assets/library-page-DymwlQlE.js","/assets/library-ui-CST0j908.css","/assets/library-ui-Co8jvXTS.js","/assets/metadata-source-DBzHweEE.js","/assets/metadata-source-Wph9xrPj.css","/assets/playfair-display-cyrillic-wght-normal-5WvUvBgz.woff2","/assets/playfair-display-latin-ext-wght-normal-CT1r92Rl.woff2","/assets/playfair-display-latin-wght-normal-BOwq7MWX.woff2","/assets/playfair-display-vietnamese-wght-normal-Cabi7G8-.woff2","/assets/reading-goal-CZaSdopH.js","/assets/series-details-page-AGXbXUA6.js","/assets/series-model-DGf0TPKi.js","/assets/settings-page-C4QtlP-O.js","/assets/settings-page-DUZozgwr.css","/assets/supabase-WJgIbDIN.js","/assets/wishlist-page-DCOv4mnD.js","/index.html"].map((path) => base + path.slice(1)));
const prefix = "folio-shell-" + base + ":";
const version = prefix + "ab62b8be2848f693448ac98416abb16ea22f2f9e33a46dd5b48e3634db8870ab";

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
