# SORA release readiness

Last reviewed: 2026-12-06

## Current verified state

- The owner has confirmed that the current SORA app works in their use.
- Branch: `sora-companion-upgrade`; pull request: [#3](https://github.com/towerking2010-hue/project-SORA/pull/3).
- Latest implementation commit at review time: `536015c4de6a9fc37b76bfefcd0a4c5b5ffdc61f`.
- GitHub Actions run [#217](https://github.com/towerking2010-hue/project-SORA/actions/runs/47642714722), attempt 2, completed successfully. The run passed the automated tests, web build, Capacitor Android generation/sync and Android debug APK build.
- The generated APK is a **debug APK**, not a signed production release.
- The canonical approved `sora-icon.webp` remains the single source for the app icon and in-app portrait.

## What is usable now

- Offline/local companion commands and the Planner/Action Center.
- Focus timer controls, planner tasks, reminders, custom flashcards, Study Library notes, progress and simple study plans.
- Editable local companion-memory note, included in online chat context only when a live gateway is configured.
- Android local-notification integration, subject to Android permission, battery and notification settings.
- Guarded AI tool calling when a compatible provider and the Cloudflare Worker are configured.

## Production release gates

These are intentionally not marked complete just because the debug build works.

1. **Live AI service:** deploy the Cloudflare Worker, configure `AI_BASE_URL` and `AI_MODEL`, store `AI_API_KEY` as a Worker secret, set the correct `ALLOWED_ORIGINS`, and test real provider chat/tool calls. Never put the provider key in the app or repository.
2. **Public-service protection:** add authenticated user sessions and per-user quotas before opening the gateway to broad public use. The current IP-based Cloudflare limiter is approximate abuse protection, not authentication or a strict global quota.
3. **Visual/voice acceptance:** the approved artwork is consistent, but a matching multi-expression animation set has not been delivered. Voice input/output depends on the Android WebView and installed speech services and needs target-device acceptance testing.
4. **Android acceptance:** test installation/upgrade, app relaunch, offline behavior, backup/restore, notifications (including app closed and battery optimization), microphone/speech, and Planner/Action Center on the intended Android devices.
5. **Release signing:** create and securely retain an Android upload/release keystore. Configure signing in the Android build environment using GitHub Actions secrets or a secure local environment. Do not commit keystore files or passwords. Build and verify a signed release APK/AAB, then retain the signing key securely for all future updates.
6. **Distribution checks:** confirm package ID, version/versionCode, app name, privacy policy and data disclosures, store listing assets, target SDK requirements and Play Console checks before publishing.

## Safe release workflow

- Keep development changes on `sora-companion-upgrade` until the release gates above are satisfied.
- Keep `main` unchanged until the owner explicitly approves merging.
- Do not call a debug APK a release build.
- Do not report gateway deployment, provider connectivity, device tests, or signing as complete unless they have actually been performed and verified.
- Keep provider credentials and Android signing material out of chat messages, source control and build artifacts.
