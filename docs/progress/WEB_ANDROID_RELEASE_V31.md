# Folio V31 release verification · 19 December 2026

## Optimized deployment · 756e03b

All 27 live assets matched the compiled output. Hosted routes, authentication settings, anonymous access restrictions, sign-in and password reset screens and offline startup passed.

The hosted browser build excludes the Android scanner. Both hosted targets split Supabase into a separately cacheable file. The default 500 kB threshold remains unchanged.

| Measurement                       |    Before |     After |
| --------------------------------- | --------: | --------: |
| Web entry, minified               | 533.71 kB | 313.84 kB |
| Separate Supabase file            |         — | 219.45 kB |
| Combined entry and Supabase, gzip | 158.61 kB | 158.84 kB |
| Offline shell, decoded bytes      | 1,309,839 |   933,396 |
| Median first contentful paint     |     64 ms |     64 ms |

Local Chrome used five fresh contexts per build after one warm-up each, alternating builds on loopback. All twelve offline reload checks passed. The cache shrank by 28.7%. Initial compressed JavaScript remained essentially unchanged. Production network performance may differ.

The Android scanner remains a 370.56 kB lazy chunk. The rebuilt APK and unsigned bundle passed native and packaged asset checks. The APK passed signature verification and the Android 16 emulator flows below. The [physical device retest](ANDROID_DELIVERY.md) passed on Android 16, including the camera, cover lookup and both themes. The previous packages are archived under `artifacts/android/previous/5ea138f/`.

## Earlier restricted web deployment

[Open Folio](https://akash-parekh.github.io/PersonalLibrary/). The Pages branch advanced from `060028c` to `5ea138f` with compiled assets only. All 28 hosted assets matched the local build. Type checking, four hosted tests, authentication configuration, anonymous access restrictions, six routes, fallback and service worker checks passed. Chrome displayed sign-in and password reset and reloaded offline.

## Android

The hosted build produced a debug APK and unsigned release AAB in `artifacts/android/hosted/`. Both passed package checks for web assets and native scanner code. The debug signature and both SHA-256 checksums verified. Three scanner JavaScript tests and one native ISBN decoding test passed.

The debug APK launched on an Android 16 API 36 emulator. Checks covered password reset navigation, sign-in, Home, Library, Discover, Wishlist, Settings, both themes, adding and saving a book, opening and cancelling edits, the ISBN scan control and sign-out. The disposable account was removed. Repeat testing on hardware after production signing. Spoken TalkBack remains open for C.01 and D.03.

## Original bundle review before optimization

The entry file index-DyOPDuma.js measured 533.70 kB minified and 158.61 kB gzip. The [Vite warning threshold](https://vite.dev/config/build-options#build-chunksizewarninglimit) is 500 kB before compression. Source maps generated in memory attributed about 206 kB to React DOM and 211 kB to the main Supabase modules. Seven page chunks already load lazily.

An unpublished experiment split the entry into 313.88 kB and a statically imported 219.45 kB Supabase chunk. Both still load at startup. Measure caching benefits before adopting this split. Prioritize excluding the 370.53 kB scanner chunk from browser precaching while preserving native scanning and offline startup. No bundling settings changed.

## Production signing

Confirm the permanent application ID (currently app.folio.personallibrary) and [version code](https://developer.android.com/studio/publish/versioning) (currently 1 for version 1.0). Check existing Play records before creating keys. For Play distribution, follow [Android signing guidance](https://developer.android.com/studio/publish/app-signing), configure Play App Signing and sign the AAB with the registered upload key. Keep the keystore backed up and credentials outside the repository. The current Android check expects an unsigned AAB. Sign a separate copy after that check or adapt verification for the release certificate. Verify the certificate and test via internal distribution before rollout.
