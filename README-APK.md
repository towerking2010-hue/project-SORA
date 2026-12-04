# SORA v0.4 - MAKE APK

### Step 1 - Install tools (ONCE)
1. Install Node.js LTS from nodejs.org - Restart VS Code after
2. Install Android Studio from developer.android.com/studio - During install, tick Android SDK + Android Virtual Device

### Step 2 - In VS Code Terminal (Ctrl + `)
cd D:/"project SORA"  (your folder)
npm init -y
npm install @capacitor/core @capacitor/cli
npx cap init SORA com.sora.studybuddy --webDir=.
npx cap add android
npx cap copy
npx cap sync

### Step 3 - Open in Android Studio
npx cap open android
Wait for Gradle Sync to finish (bottom bar)
Click Build > Build App Bundle(s) / APK(s) > Build APK(s)
Wait. APK path will show: android/app/build/outputs/apk/debug/app-debug.apk

### Step 4 - Install on Phone
1. Copy app-debug.apk to your phone (USB / WhatsApp to yourself / Google Drive)
2. On phone, tap APK > Allow install from unknown sources > Install
3. Open SORA - It should show your SORA image as icon, splash, and work offline.

### If Build Fails
- Error "SDK not found": Open Android Studio > Settings > Android SDK > Install SDK 34
- Error "JAVA_HOME": Install Java 17 from adoptium.net
- Paste the error to Meta AI, we fix it in v0.4.1