---
name: android-app-development-with-pwa
description: Turn an existing live PWA or website into a signed Android app (APK for testing, AAB for Google Play) using Capacitor and GitHub Actions only, with no Android Studio. Covers planning, project setup, icons and splash, signing keys, CI builds, deep links, native share, Firebase push notifications (token table, sender, admin send page, in-app prompt), privacy policy, Play Store listing and Data Safety answers, a phone test checklist and the mistakes that cost time. Use when asked to "make an Android app from my PWA", "build an APK/AAB with GitHub Actions", "publish my web app on Google Play", "add push notifications to the app", or "fix the Android splash screen / icon".
---

# Android app from a PWA (Capacitor + GitHub Actions + FCM)

A tested recipe: the web app stays the single source of truth, the Android app is a thin native shell that loads it full screen and adds the native features Google Play expects. Everything in `templates/` is working code from a real build; replace the placeholders (`com.example.myapp`, `example.com`, `MyApp`, colours) first.

## 0. Working rules
- Short replies, result first. Ask the user before opening a browser (Firebase / Play Console) and before anything that creates accounts or sends data outside the project.
- Never print or commit secrets: keystores, passwords, service-account keys, tokens. Keep them in the project `.env` (gitignored) and in GitHub/hosting secrets. `google-services.json` is not secret.
- Do not break the live site: only additive pages/files and code that is inert outside the app. After any deploy check that key pages still return 200.
- Commit and push every change (fetch first, never force-push shared branches). Keep project notes up to date as you go.
- Keep every deliverable (APK, AAB, listing assets, keystore backup) inside the project folder, not in Downloads or temp.

## 1. Plan first, then tell the user the plan as two short lists: "I do" / "You provide"
Decide and state:
1. **Approach**
   | Option | Use when | Trade-off |
   |---|---|---|
   | Capacitor shell with `server.url` = live site (default) | Site is server-rendered or changes often | Updates ship with the website; needs internet (offline screen provided) |
   | Capacitor with bundled static build | Fully static, must work offline | Every content change needs a new store release |
   | TWA / Bubblewrap | You want zero native code | Fewer native features (push, share need extra work) |
2. **Package id** (permanent after publishing), app name, brand colours, domain.
3. **Native features** that avoid a "thin website wrapper" rejection: push notifications, native share, deep links, offline screen, correct status bar, branded splash.
4. **Push backend**: a device-token table in the existing database, Firebase Cloud Messaging as the delivery channel, an admin page so non-developers can send messages.
5. **Provided by the user**: Google Play Console account (one-time fee, ID verification), Firebase login, approval of name/package/rating answers, real phone screenshots, 12+ testers for 14 days if it is a new personal developer account, keystore backup in two places.
6. **Risks to state once**: Play can reject thin wrappers; Samsung/Xiaomi battery limits can delay push; debug and release builds have different signatures.

## 2. Build steps (in this order)
1. Create `mobile/` beside the web app with its own `package.json` (`templates/android/package.json`: Capacitor 7 core, android, app, splash-screen, status-bar, share, push-notifications). `npm install`, then `npx cap add android`.
2. `capacitor.config.json` (template): `appId`, `appName`, `server.url`, `allowNavigation` for your own domains, `errorPath: "offline.html"`, `android.adjustMarginsForEdgeToEdge: "force"` (Android 15 / target SDK 35 otherwise draws content under the status bar), dark `backgroundColor`.
3. `www/index.html` (redirect fallback) and `www/offline.html` ("No internet connection" + Try again).
4. Icons and splash from the brand mark: `npm run icons` (`templates/android/make-icons.mjs`, uses `sharp`). Use the high-resolution transparent mark, not a maskable/padded PNG. Adaptive-icon foreground must sit inside the centre 66%. Set `values/ic_launcher_background.xml` to the brand colour. Android 12+ needs the three splash items in `styles.splash.snippet.xml`, otherwise the logo sits in a grey circle.
5. `MainActivity.java` (template): WebView `setTextZoom(100)` and zoom off so the app matches the PWA, plus deep-link handling in `onCreate`/`onNewIntent`.
6. Deep links: the intent-filter in `AndroidManifest.deeplink.snippet.xml` plus `https://YOURDOMAIN/.well-known/assetlinks.json` (`templates/web/assetlinks.json`) listing the SHA-256 of the upload key now and of the **Play App Signing key after the first upload** (Play Console > App integrity). Serve it as `application/json`.
7. Signing without Java: create the keystore with openssl. In Git Bash export `MSYS_NO_PATHCONV=1` first (otherwise `-subj "/CN=..."` is mangled and no certificate is written). `openssl req -x509 -newkey rsa:2048 -nodes -days 10000 ...` then `openssl pkcs12 -export -name ALIAS -out upload.p12`. Store the password and SHA-256 in `.env`, the `.p12` in the project folder (backup), and base64 + password + alias as GitHub secrets with `gh secret set` (pipe the values, never echo them). Gradle reads env vars (`build.gradle.signing.snippet`, `storeType "pkcs12"`).
8. CI (`templates/ci/android-build.yml`): Node 22, Java 21 (Temurin), `npx cap sync android`, `assembleDebug`, decode keystore, `assembleRelease bundleRelease` with `APP_VERSION_CODE=${{ github.run_number }}`; upload `app-debug.apk`, `app-release.apk`, `app-release.aab` as one artifact. Trigger on pushes to `mobile/**` and manually. Then `gh run watch` and `gh run download -n <artifact>` into the project folder (run long downloads in the background).
9. Native share: Android WebView has no Web Share API. In the share button call `window.Capacitor?.Plugins?.Share?.share({ title, url })` first, then `navigator.share`, then clipboard.
10. Privacy policy page on the site (`templates/web/privacy-page.tsx`, add it to the sitemap) and Data Safety answers (`templates/play-listing/LISTING.md`). Write only what the app really collects.

## 3. Push notifications (FCM HTTP v1, no extra libraries)
1. Firebase console (ask before opening the browser): create a project (turn Analytics and Gemini off unless needed), add an Android app with the exact package id, download `google-services.json` into `mobile/android/app/` (Capacitor's template applies the google-services plugin automatically when that file exists). Create a service-account key (Project settings > Service accounts), save it in the project folder and as base64 in `.env` (`FIREBASE_SERVICE_ACCOUNT_B64`), set it as an encrypted env var on the host, never print it.
2. Database (`templates/supabase/0032_push_devices.sql`): `push_devices(token primary key)` and `push_log`, RLS on, all privileges revoked from public roles (server/service role only).
3. `POST /api/push/register` (`api-push-register-route.ts`): validates the token shape, rate-limits per IP, upserts with the server-only client.
4. Sender `fcm.ts`: RS256 JWT with node `crypto`, OAuth token, `fcm.googleapis.com/v1/projects/ID/messages:send`; delete tokens that return `NOT_FOUND`, `UNREGISTERED` or `INVALID_ARGUMENT`; set the Android `channel_id` and a white-silhouette status-bar icon (`ic_stat_app` in `drawable-nodpi`).
5. Admin send action (`push-actions.ts`): admins only, title <= 60, message <= 180, path must start with `/`, confirmation, result log. Add an admin page showing the device count and the last sends. Texts and options belong in the admin UI, not hard-coded.
6. In-app prompt (`NativePush.tsx`, mount once in the root layout; it does nothing in a normal browser): create the channel, ask permission on the **second launch** (not the first), register, post the token, open the notification's `url` on tap (same-domain check only).
7. Verify auth without a phone: send to a fake token. `400 INVALID_ARGUMENT ... not a valid FCM registration token` proves the key, OAuth and project are right. Delete any test rows afterwards.

## 4. Store assets (`play-listing/`)
512x512 icon (no transparency), 1024x500 feature graphic, short description (<= 80), full description (<= 4000), category, contact email, privacy URL, content rating answers, Data Safety answers, target audience, 2-8 real phone screenshots. A desktop browser window usually cannot be resized to phone width and sites that send `X-Frame-Options: DENY` cannot be iframed, so ask for screenshots taken on a real phone. Check generated graphics visually (do not stack a logo mark on a wordmark that already contains it).

## 5. Verify before saying "done"
- CI green, artifacts downloaded, `unzip -l` sanity check, `tsc --noEmit` clean, web pages 200 after deploy, register endpoint 400 on junk and 204 on a valid-shape token (delete it after), `git ls-files` shows no keystore, `.env`, service-account JSON or passwords.
- Run `templates/TEST-CHECKLIST.md` on a real phone: splash has no grey box, full screen without zoom, back button, share sheet, offline screen, push with the app closed.

## 6. Lessons learned (each cost real time)
- Debug and release builds use different keys, and CI generates a new debug key each run. Android refuses to update across signatures, so **uninstall once**, then install `app-release.apk`; later releases update in place.
- `versionCode (System.getenv(..)).toInteger()` breaks Gradle ("Value is null"); use `Integer.parseInt(...)`.
- `openssl -subj "/CN=..."` in Git Bash needs `MSYS_NO_PATHCONV=1`.
- Grey circle behind the splash logo = Android 12 splash attributes missing. Blurry logo = low-resolution source.
- Push "not received": (a) app in the foreground shows nothing for notification messages; (b) Samsung/Xiaomi battery: set the app to Unrestricted and remove it from "sleeping apps"; (c) force-stopped apps receive nothing, swiping from recents is fine. A send log with `delivered 1` means FCM accepted it.
- `git add -A` sweeps in stray untracked files: read `git status` before committing.
- A failed `&&` in the middle of a long shell chain leaves later commands running in the wrong folder: split long chains and check results.

## 7. Report and hand-over
Say in one line what is ready (APK for phones, AAB for Play, listing assets, test checklist) and what the user must still do (Play Console account, screenshots, testers, keystore backup, Play App Signing SHA-256 into `assetlinks.json`).
