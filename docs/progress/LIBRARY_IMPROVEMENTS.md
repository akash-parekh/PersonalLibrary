# Folio improvement plan

1. Cache saved cover images per account on web and Android. Test offline reload and sign-out cleanup.
2. Increase dark theme contrast for surfaces, controls and secondary text.
3. Offer direct save from catalogue results alongside optional review.
4. Replace shelf suggestions with recent releases outside the library.
5. Compact search and collapse optional entry fields.
6. Test both builds, publish compiled Pages assets, verify live startup and check Android packages.

## Release 880e6fe

All six steps shipped to Pages or the local Android packages. Discover uses a bundled [Open Library selection](https://openlibrary.org/search.json?q=ratings_count%3A%5B150%20TO%20*%5D&sort=rating&fields=key,title,author_name,ratings_average,ratings_count&limit=40) from December 2026. Refresh rated.json from the response docs array when updating the selection. Quick add uses the normal new-book defaults and includes the edition cover when supplied. Open drafts retain the review flow.

TypeScript, targeted ESLint, 38 automated tests, Chrome offline and direct-save tests, hosted startup and live route checks passed. Chrome used local Supabase with simulated cover and catalogue responses. Android FolioTest loaded a simulated account and private cover in the hosted debug APK, then restored both the title and decoded cover after an offline WebView reload. Gradle unit tests, APK signature, scanner, package assets and checksums passed. Physical device testing and production signing remain open.

## Dynamic Discover · 5f0592b

Discover now requests up to 40 top-rated works with at least 150 ratings from Open Library on entry, reconnect and manual refresh. This replaces the bundled selection. The last valid public list and fetch time persist in local storage. Private title filtering happens after loading. An empty or failed refresh keeps the previous list. Offline first use requires one successful online visit to Discover.
