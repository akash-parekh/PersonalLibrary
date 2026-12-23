# Android delivery and ISBN scanning

[Latest V31 release and verification](WEB_ANDROID_RELEASE_V31.md) covers the five design phases. Earlier test records follow.

## Optimized APK on CPH2793 · Android 16 · 2026-12-19

Installed version 1.0 in place. The installed APK SHA-256 matched the hosted debug artifact (`dd3748fe5f79b7675e3080522ee3bfbd78d5b0f01f6c3ea06821177930f63cc1`). A cold launch took 1,272 ms in one ADB measurement. The existing signed-in session survived the update.

- The native scanner opened and the owner scanned a printed ISBN. Discover received 13 digits. Search returned one reviewable edition with a loaded cover and no horizontal overflow.
- Home, Library, Discover, Wishlist and Settings each measured 363 CSS pixels with no horizontal overflow in Light and Dark. Ten axe-core runs reported no violations under the selected WCAG tags. Spoken feedback requires separate verification.
- Restored System theme (resolved Dark), returned to Home and removed the temporary ADB forward. No book was saved or edited in the existing account. Offline sync and duplicate handling below refer to the earlier test.

## Earlier physical Android verification — 2026-12-19

The hosted 1.0 debug APK is installed on a CPH2793 running Android 16 (API 36). The APK signature and both hosted artifact checksums passed. The phone was left signed out with the temporary USB forwarding rule removed.

- Signed in to hosted Supabase and opened Discover. The owner granted one-time camera access and scanned the printed ISBN 9780007562251. Hardcover returned _Assassin’s Apprentice_ by Robin Hobb. Reviewing and saving the edition succeeded. A second scan detected the duplicate. The account contained exactly one book before the reconnect test.
- Emulated a network outage in the physical WebView. Scanning was disabled, the book remained readable after reload, and a record added remotely during the outage appeared after reconnection. Phone-wide connectivity settings stayed unchanged.
- Home, Library, Discover, Wishlist and Settings each measured 363 CSS pixels wide with no horizontal overflow. Automated axe-core checks reported no violations for the selected WCAG A/AA rules. The owner could not complete spoken TalkBack verification. Automated results do not certify screen-reader behavior.
- Signing out removed the test account’s IndexedDB entry. The hosted test user and associated records were deleted. No sign-up or recovery email was sent.
- The hosted debug build uses the public HTTPS backend directly. The local instructions below apply to the separate development artifacts only.

## Local build

Folio uses the provisional package ID `app.folio.personallibrary`, version 1.0
(code 1), Capacitor 9.2.0, the official barcode scanner 4.0.1 with ZXing, and
`@capawesome/capacitor-google-sign-in` 9.1.0 for native Android Google Sign-In.
The app targets API 37 and requires API 26 or later. It bundles the Vite build
and uses local assets for startup. The web service worker runs only in browsers.
Android backups are disabled. The camera is optional and cleartext connections
are restricted to loopback for local testing.

Build with Node 24, pnpm 11.24.0, JDK 21, Android SDK platform 37.0, build
tools 37.0.0, platform tools and unzip. Set ANDROID_HOME and JAVA_HOME.
See the [Capacitor 9 upgrade guide](https://capacitorjs.com/docs/updating/9-0),
[Google Sign-In reference](https://capawesome.io/docs/sdks/capacitor/google-sign-in/)
and [barcode scanner reference](https://capacitorjs.com/docs/apis/barcode-scanner).

Native Google Sign-In uses Android Credential Manager. Configure a Google web
OAuth client and an Android OAuth client for package
`app.folio.personallibrary` with the debug and Play app-signing SHA-1
fingerprints. Put the public web client ID in `VITE_GOOGLE_WEB_CLIENT_ID` for a
local build, or `GOOGLE_WEB_CLIENT_ID` in `.env.hosted.local` for a hosted build.
Add the web and Android client IDs to the Supabase Google provider. Never place
the Google client secret in the app build. Without the web client ID the Android
app reports that Google sign-in is not configured. The app requests only basic
Google profile and email information; there is no password sign-in UI.

1. Install dependencies with `pnpm install --frozen-lockfile`.
2. Configure the public Supabase URL, publishable key and Google web client ID
   for the intended environment.
   Provider tokens remain in the Edge Function environment.
3. Run `pnpm android:build` from the repository root. This builds the UI, syncs
   Capacitor, runs the native unit test, assembles the debug APK, bundles the
   unsigned release and checks both artifacts. Avoid concurrent Gradle builds
   against the same checkout.
4. Run `pnpm android:verify` to recheck scanner and Google Sign-In registration
   and bytecode, package identity, web asset contents and absence of release
   signatures.
   Output files are `android/app/build/outputs/apk/debug/app-debug.apk` and
   `android/app/build/outputs/bundle/release/app-release.aab`.
   The local handoff copies and SHA-256 checksums are in `artifacts/android/`.

## Testing the APK

These builds use local Supabase. Start the local stack with Storage enabled and
serve the metadata function. Connect one Android test device or emulator with
ADB enabled, then run the following from the checkout.

```sh
adb reverse tcp:54321 tcp:54321
adb install -r artifacts/android/Folio-1.0-debug.apk
adb shell am start -n app.folio.personallibrary/.MainActivity
```

Sign in, open Discover and choose **Scan ISBN** under Find a book. The same
control is available on Add and Edit. Android prompts for camera access when
scanning starts. Camera input is processed on the device. The scanner accepts
EAN-13 book codes with 978 or 979 prefixes, excluding 9790 music identifiers,
and validates the checksum. The app checks active and archived books for
equivalent ISBN-10 and ISBN-13 identifiers. Editing a book permits refreshing
its own ISBN.

Press **Search** to send the ISBN through the existing lookup function, review
the edition, apply the fields and save. **Use ISBN for manual entry** copies
the number to the draft without a provider request. Cancel or dismiss a camera
permission warning to type instead. Changes and lookup pause offline.

## Verification and limits

- Gradle’s Android unit test generated and decoded EAN-13 bars using ZXing.
  All 38 JavaScript tests, TypeScript, ESLint, Vite and Storybook builds passed.
- The first debug build lacked scanner bytecode after overlapping Gradle runs.
  An isolated rebuild fixed it. Both final files passed the bytecode and asset
  checks. The debug APK passed apksigner verification and the release AAB is unsigned.
- On 2026-12-23 the debug APK and unsigned release AAB passed the updated
  scanner and Google Sign-In registration and bytecode checks. Native Google
  consent still requires Google Cloud credentials and physical-device testing.
- A temporary API 36 ARM64 emulator used a generated ISBN 9780547928227 as its
  rear camera feed. Verified APK installation, sign-in, camera permission,
  cancellation, permission denial and manual ISBN fallback, decoding, live lookup of The Hobbit, edition review, saving and
  duplicate detection on a second scan.
- The AAB is for later signing. Before publishing, confirm the package ID,
  verify email recovery from the Android inbox, finalize artwork, test a signed
  release and complete spoken TalkBack checks. No production key was created.

## 2026-12-20 emulator verification (design-review build)

Rebuilt locally with Node 24.19.0, JDK 21 and Android SDK API 37 using
`pnpm android:build`; both the debug APK and unsigned release bundle passed
`scripts/check-android.mjs`. Booted a temporary API 36 ARM64 emulator
(1080 × 2400 at 420 dpi; 412 × 843 CSS px WebView), installed the debug APK and
connected through the WebView DevTools socket for device-side checks.

- Signed in to the local Supabase stack with a disposable account. Home,
  Library, Details, Settings and the open import panel had no horizontal
  overflow or visible controls below 44 px. The bottom navigation stayed a
  single row of five 64 px targets; main reserved 80.76 px, clear of the
  64 px bar.
- Library rendered two columns with the first cover top at 302 px. Details
  showed the stored edition fields (Hardcover · English · Fixture Press, 2020).
- Delete account cancel retained the Auth user; permanent deletion removed the
  Auth user and cascaded book rows through the local `delete-account` function.
  The test account and data were removed.

Still unverified on a physical device: true 200% system text scaling,
IME/keyboard behaviour with sticky footers, landscape/tablet layouts, live
offline toggling and spoken TalkBack output. Emulator DevTools automation is
not a substitute for those manual checks.
