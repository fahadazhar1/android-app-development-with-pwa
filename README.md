# Android app development with PWA

**Turn your live PWA or website into a signed Android app (APK for testing, AAB for Google Play) with Capacitor and GitHub Actions. No Android Studio needed.** Includes push notifications (Firebase Cloud Messaging), deep links, native share, branded splash and icons, privacy policy, Play Store listing and Data Safety answers, a phone test checklist and the mistakes that already cost real time.

It is a [Claude Code](https://claude.com/claude-code) skill (`SKILL.md`) plus ready-to-copy templates, and it is just as useful as a plain guide if you build by hand. Free to use under the MIT license.

## What you get
- A step-by-step recipe from planning to Play Console upload.
- Working templates: Capacitor config, `MainActivity` (zoom lock + deep links), icon/splash generator, CI workflow, signing snippets, FCM sender, device-token API, admin send action, in-app permission prompt, privacy page, `assetlinks.json`, SQL migration, store listing text, test checklist.
- A troubleshooting table for the problems everyone hits (update refused, grey splash circle, push not arriving, Gradle errors).

## Tech stack
| Layer | Choice | Why |
|---|---|---|
| Web app | Any PWA / website (templates use Next.js) | Stays the single source of truth |
| App shell | Capacitor 7, `server.url` = your live site | Full screen, updates ship with the website |
| Build | GitHub Actions (Node 22, Java 21 Temurin, Gradle) | Repeatable, no Android Studio |
| Signing | openssl PKCS12 upload key + GitHub secrets | No local Java needed; Play App Signing re-signs |
| Push | Firebase Cloud Messaging HTTP v1 | The delivery channel for Android push |
| Token store | Any SQL database (templates: Postgres / Supabase, RLS on) | Reuses your backend |
| Icons / splash | `sharp` script from your brand mark | Reproducible, transparent, high resolution |

## Planning guide: what to settle before coding
1. **Approach**: Capacitor remote URL (default), bundled static build, or TWA.
2. **Identity**: package id (permanent once published), app name, brand colours, domain.
3. **Native features** that keep Play from rejecting a "thin website wrapper": push, share, deep links, offline screen, status bar, splash.
4. **Push backend**: token table, sender, admin page so non-developers can send messages.
5. **Accounts and people**: Play Console (one-time fee + ID verification), Firebase, 12+ testers for 14 days on new personal developer accounts, keystore backup in two places.
6. **Store assets**: 512 icon, 1024x500 feature graphic, 2-8 real phone screenshots, short and full description, privacy URL, content rating, Data Safety.
7. **Risks**: wrapper policy, OEM battery limits for push, debug vs release signature mismatch.

## Workflow at a glance
```
plan -> mobile/ (cap add android) -> config + icons + splash -> MainActivity + deep links
     -> keystore + GitHub secrets -> CI builds debug APK + signed APK + AAB
     -> privacy page + assetlinks + sitemap (additive, deploy, verify 200)
     -> Firebase project + google-services.json + service account -> DB table -> API -> sender -> admin page -> in-app prompt
     -> phone test checklist -> Play listing -> Play Console upload -> add Play App Signing SHA-256 to assetlinks
```

## Guidelines
- Keep the live site working: add pages/files, do not change existing behaviour; check key pages return 200 after each deploy.
- Never commit or print keystores, passwords, service-account keys or tokens. Keep them in `.env` (gitignored) and in CI/host secrets. `google-services.json` is not secret.
- Use real data in store text, privacy policy and Data Safety answers. Do not claim what the app does not do.
- Test every build on a real phone with the checklist before uploading to Play.
- Keep a backup of the upload keystore in two places; losing it blocks future updates.
- Commit and push every change; deploy from committed code only.

## Repository layout
```
SKILL.md                      the skill (read this first)
LICENSE                       MIT
templates/
  android/                    capacitor.config.json, package.json, make-icons.mjs, MainActivity.java, offline.html, gradle/manifest/splash snippets
  ci/android-build.yml        GitHub Actions: debug APK + signed APK + AAB
  web/                        NativePush.tsx, fcm.ts, push-actions.ts, api-push-register-route.ts, privacy-page.tsx, assetlinks.json
  supabase/                   push_devices + push_log migration (RLS on, no public access)
  play-listing/LISTING.md     store text, rating and Data Safety worksheet
  TEST-CHECKLIST.md           phone test list for every build
```

## Install as a Claude Code skill
```bash
git clone https://github.com/fahadazhar1/android-app-development-with-pwa ~/.claude/skills/android-app-development-with-pwa
```
(Windows: `C:\Users\<you>\.claude\skills\`.) Then ask Claude: "make an Android app from my PWA" or "add push notifications to my Android app".

## Security notes
- No keys, tokens or personal data are in this repository; templates read secrets from environment variables only.
- The device-token table has RLS enabled and no public policies; the register endpoint validates input and rate-limits.
- The send action must be admin-only. The template marks where to plug in your own check.

## Troubleshooting
| Symptom | Cause / fix |
|---|---|
| App will not update over the old one | Different signing key (debug vs release). Uninstall once, install the release APK |
| Grey circle behind splash logo | Android 12 splash attributes missing, see `styles.splash.snippet.xml` |
| Logo looks blurry | Use the high-res transparent mark, not a padded/maskable PNG |
| Gradle "Value is null" | `versionCode` expression; use `Integer.parseInt(...)` |
| openssl certificate not created in Git Bash | `export MSYS_NO_PATHCONV=1` |
| Push only arrives with the app open | OEM battery limits: set the app to Unrestricted, remove it from sleeping apps; do not force-stop |
| Nothing shows with the app in the foreground | Expected for notification messages; test with the app in the background |
| Content under the status bar | `adjustMarginsForEdgeToEdge: "force"` |

## Contributing
Issues and pull requests are welcome. If a step is unclear or a new Android/Play requirement breaks the recipe, please open an issue.

## License
MIT, see `LICENSE`.
