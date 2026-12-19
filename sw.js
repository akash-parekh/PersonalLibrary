// The production build supplies the exact public asset list and its version.
const base = new URL(self.registration.scope).pathname;
const assets = new Set(["/assets/book-details-page-DWHAFMqk.js","/assets/catalogue-search-BxR7sgwA.js","/assets/collection-controls-0a_2kXcN.js","/assets/cover-preview-Dj-x1mIG.js","/assets/discovery-page-DaXhWM3p.js","/assets/edit-book-page-CGCMSr2c.js","/assets/home-page-FCOofqcp.js","/assets/index-CiwkC59N.js","/assets/index-YycvwXHk.css","/assets/inter-cyrillic-ext-wght-normal-BOeWTOD4.woff2","/assets/inter-cyrillic-wght-normal-DqGufNeO.woff2","/assets/inter-greek-ext-wght-normal-DlzME5K_.woff2","/assets/inter-greek-wght-normal-CkhJZR-_.woff2","/assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","/assets/inter-latin-wght-normal-Dx4kXJAl.woff2","/assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2","/assets/library-page-cb0XWXAT.js","/assets/library-ui-bJhfnSti.js","/assets/metadata-source-DxKzRvOW.js","/assets/metadata-source-HgCFdJ3-.css","/assets/playfair-display-cyrillic-wght-normal-5WvUvBgz.woff2","/assets/playfair-display-latin-ext-wght-normal-CT1r92Rl.woff2","/assets/playfair-display-latin-wght-normal-BOwq7MWX.woff2","/assets/playfair-display-vietnamese-wght-normal-Cabi7G8-.woff2","/assets/settings-page-DM5R7p9o.js","/assets/supabase-WJgIbDIN.js","/assets/wishlist-page-DkNNUBvX.js","/index.html"].map((path) => base + path.slice(1)));
const prefix = "folio-shell-" + base + ":";
const version = prefix + "128e68fbb35ac55af7beb89f26364da3468c8f0dfb8f6235414ab2691301ba7c";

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
