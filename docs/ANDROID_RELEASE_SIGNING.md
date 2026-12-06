# Android release signing for SORA

The ordinary CI workflow creates a debug APK. A signed production APK/AAB is built only by the manual **SORA signed Android release** workflow after you configure the secrets below.

## 1. Create and securely back up an upload keystore

Create a long-lived Android upload key on a trusted computer using Android Studio's Generate Signed Bundle/APK wizard or `keytool`. Choose strong passwords, record the alias, and securely back up the keystore and passwords. If this key is lost, future updates may be blocked unless Play App Signing recovery is available.

Never upload the keystore to the repository, commit it, send it in chat, or include it in an artifact.

## 2. Add GitHub Actions repository secrets

In GitHub, open **Settings → Secrets and variables → Actions → New repository secret** and create:

| Secret name | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Base64-encoded keystore bytes, single line |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| `ANDROID_KEY_ALIAS` | Key alias |
| `ANDROID_KEY_PASSWORD` | Key password |

Generate the base64 value locally. macOS/Linux: `base64 -w 0 release.keystore`. PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("release.keystore"))`. Copy the single-line result directly into the GitHub secret field. Never paste it into chat.

## 3. Build the signed release

After adding all four secrets, open **Actions → SORA signed Android release → Run workflow**. Select `sora-companion-upgrade` and provide a release label. The workflow runs tests, generates/syncs Android, injects signing configuration only in the temporary CI workspace, builds APK and AAB, and verifies signatures. It uploads signed files as a 30-day artifact.

The workflow does not publish to Google Play automatically. Review package ID (`com.sora.studybuddy`), version, privacy disclosures, target SDK and Play Console requirements before distribution.

## Security notes

- The workflow requires all four secrets and fails if any is missing.
- Signing values are read from environment variables; credentials are not written into tracked files.
- Keep the same keystore for every update to the same app signing identity.
- Do not change the package ID for an update to the existing app.