# SORA — Study Rival

SORA is an offline-first study companion with a tsundere rival character, Pomodoro focus timer, flashcards, daily quests, XP/levels, achievements and a daily rival duel.

## Run locally
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Run `npm run build:web`.
4. Serve the generated `www` folder with any static web server. For example: `npx http-server www`.
5. Open the local server URL in Chrome. Service workers require localhost or HTTPS.

Opening `index.html` directly with a `file://` URL may work for basic browsing, but offline caching and installability require localhost or HTTPS.

## Android APK
See [README-APK.md](README-APK.md). The Android project is generated from the web app using Capacitor; the source web files remain in the repository root.

## Build and test
- `npm test` — syntax and data smoke tests.
- `npm run build:web` — copies the app shell into `www/`.
- GitHub Actions runs the smoke tests and builds a debug APK on pushes and pull requests.

## Data and privacy
Study progress, settings, custom flashcards and rival progress are stored locally in the browser/app WebView using localStorage. No account or remote AI service is currently required. Clearing app/site storage will erase local progress, so back up device data before clearing it.

## SORA 2.0 roadmap
The selected upgrade direction is **hybrid AI, natural voice and adaptive personality**. The SORA 2.0 foundation now includes persistent conversations with a history picker, tutor-mode selector, adaptive personality controls, installed device voice selection and speed controls, speech input where supported, auto-speak, and local chat/data backup and restore, a private notes library, text-file import and spaced-repetition review cards. For live generative AI, deploy the secure gateway described in [docs/AI_GATEWAY_SETUP.md](docs/AI_GATEWAY_SETUP.md) and configure its HTTPS URL in Chat settings. The app does not ship a provider API key; online AI remains unavailable until a gateway and provider credentials are configured. See [docs/SORA_2.0_ROADMAP.md](docs/SORA_2.0_ROADMAP.md) for remaining planned phases.

## Notes
Speech currently uses voices provided by the device/browser. Japanese speech requires a Japanese voice to be installed. SORA's dialogue is scripted; this stabilization version does not connect to a generative AI service.
