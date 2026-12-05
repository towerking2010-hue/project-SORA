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
