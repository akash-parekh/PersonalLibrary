// The production build supplies the exact public asset list and its version.
const base = new URL(self.registration.scope).pathname;
const assets = new Set(["/assets/book-details-page-CX1hEC5y.js","/assets/catalogue-search-CGuXCLpF.js","/assets/collection-controls-Ee32u6En.js","/assets/cover-preview-DzySbD4T.js","/assets/discovery-page-CDS7B4XE.js","/assets/edit-book-page-YtyKvaBS.js","/assets/genres-CIN9mZJs.js","/assets/home-page-BA3jfCV_.js","/assets/index-BPVHj8X5.css","/assets/index-D6xOqfKN.js","/assets/inter-cyrillic-ext-wght-normal-BOeWTOD4.woff2","/assets/inter-cyrillic-wght-normal-DqGufNeO.woff2","/assets/inter-greek-ext-wght-normal-DlzME5K_.woff2","/assets/inter-greek-wght-normal-CkhJZR-_.woff2","/assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","/assets/inter-latin-wght-normal-Dx4kXJAl.woff2","/assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2","/assets/library-page-e_lz2dwQ.js","/assets/library-ui-2BnN41ES.js","/assets/library-ui-CST0j908.css","/assets/metadata-source-BDycqiud.css","/assets/metadata-source-DY8aCNE2.js","/assets/playfair-display-cyrillic-wght-normal-5WvUvBgz.woff2","/assets/playfair-display-latin-ext-wght-normal-CT1r92Rl.woff2","/assets/playfair-display-latin-wght-normal-BOwq7MWX.woff2","/assets/playfair-display-vietnamese-wght-normal-Cabi7G8-.woff2","/assets/reading-goal-Cb24_Y-u.js","/assets/settings-page-BZhIMdCc.js","/assets/settings-page-DUZozgwr.css","/assets/supabase-WJgIbDIN.js","/assets/wishlist-page-e9vhY5m_.js","/index.html"].map((path) => base + path.slice(1)));
const prefix = "folio-shell-" + base + ":";
const version = prefix + "374b5b348600b7afcb8f97b27d517f6ab414d10dc6bc4e45887875e8b3457ae9";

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
