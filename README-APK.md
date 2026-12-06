# Build SORA for Android

## Requirements
- Node.js 20+
- Android Studio with Android SDK installed
- Java 17 (the GitHub Actions workflow configures this automatically)

## Build locally
From the repository root:

```bash
npm install
npm run build:web
npx cap add android
npx cap sync android
npx cap open android
```

In Android Studio, select **Build → Build Bundle(s) / APK(s) → Build APK(s)**. The debug APK is created at:

`android/app/build/outputs/apk/debug/app-debug.apk`

To build from the command line after Android has been added:

- Windows: `cd android && gradlew.bat assembleDebug`
- macOS/Linux: `cd android && ./gradlew assembleDebug`

## GitHub Actions APK
Push a commit or open a pull request. The **SORA CI and Android APK** workflow runs tests, prepares the Capacitor web assets, generates the Android project, and builds a debug APK. Download `sora-debug-apk` from the completed workflow run's Artifacts section.

## Troubleshooting
- If Android SDK is not found, install the SDK platform and build tools through Android Studio's SDK Manager.
- If Java errors occur, use JDK 17.
- If you change web assets, run `npm run build:web` and `npx cap sync android` before rebuilding.
## SORA companion upgrade

The `sora-companion-upgrade` branch adds a local Planner/Action Center and a guarded AI tool-calling layer. SORA can start/pause the focus timer, add/list/complete tasks, set reminders, create flashcards, save Study Library notes, read local progress and make a simple study plan. The Android build includes Capacitor Local Notifications for scheduled reminders when permission is granted; browser builds retain an in-app fallback. Exact local commands also work without a live AI endpoint; AI-interpreted tool use requires the deployed gateway and a provider that supports OpenAI-compatible function calling. A user-editable companion memory note is stored locally and included in online chat requests when configured.

The owner-approved `sora-icon.webp` is the canonical SORA artwork and is copied unchanged to the PWA and Android launcher. The in-app portrait also uses that exact file so the icon and companion cannot depict different characters. The legacy expression renders are intentionally not shown until matching expressions based on the approved artwork are supplied/approved. Android reminders use Capacitor Local Notifications and can be scheduled to fire while the app is closed when permission is granted; delivery remains subject to Android notification settings, battery restrictions and exact-alarm policy. Voice input/output uses browser/device speech APIs, so Android WebView and installed speech-service support must be tested on the target device. See [the release-readiness checklist](docs/RELEASE_READINESS.md) before production distribution.
