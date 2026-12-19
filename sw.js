// The production build supplies the exact public asset list and its version.
const base = new URL(self.registration.scope).pathname;
const assets = new Set(["/assets/book-details-page-CgA2w4ET.js","/assets/catalogue-search-DEqjPMnw.js","/assets/collection-controls-BfmVqGvT.js","/assets/cover-preview-CLoC7BNA.js","/assets/discovery-page-CxG0aXeF.js","/assets/edit-book-page-DyPojm4-.js","/assets/home-page-C-DtbS2e.js","/assets/index-BoBpEIhE.css","/assets/index-CI9Yzap3.js","/assets/inter-cyrillic-ext-wght-normal-BOeWTOD4.woff2","/assets/inter-cyrillic-wght-normal-DqGufNeO.woff2","/assets/inter-greek-ext-wght-normal-DlzME5K_.woff2","/assets/inter-greek-wght-normal-CkhJZR-_.woff2","/assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","/assets/inter-latin-wght-normal-Dx4kXJAl.woff2","/assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2","/assets/library-page-BUKzkAnK.js","/assets/library-ui-CDxyMezG.js","/assets/metadata-source-BOOrg393.js","/assets/metadata-source-HgCFdJ3-.css","/assets/playfair-display-cyrillic-wght-normal-5WvUvBgz.woff2","/assets/playfair-display-latin-ext-wght-normal-CT1r92Rl.woff2","/assets/playfair-display-latin-wght-normal-BOwq7MWX.woff2","/assets/playfair-display-vietnamese-wght-normal-Cabi7G8-.woff2","/assets/settings-page-BnAUIq1g.js","/assets/supabase-WJgIbDIN.js","/assets/wishlist-page-Ppzcji-R.js","/index.html"].map((path) => base + path.slice(1)));
const prefix = "folio-shell-" + base + ":";
const version = prefix + "5b84ecc023598145ecb108d164d5ba64979dac2a9bb56d2a987ef6677a9e687c";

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
