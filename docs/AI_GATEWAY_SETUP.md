# SORA 2.0 AI gateway setup

The SORA app does not contain a provider key. Deploy the gateway separately and configure the endpoint in SORA Chat → AI & Voice settings.

## Deploy on Cloudflare Workers

1. Install Node.js 20+ and run `npm install`.
2. Install Wrangler if needed: `npm install --save-dev wrangler`.
3. Set the provider base URL and model in Worker environment variables:
   - `AI_BASE_URL`: HTTPS OpenAI-compatible API base, for example the provider's `/v1` base URL.
   - `AI_MODEL`: model identifier supported by that provider.
4. Add the secret: `npx wrangler secret put AI_API_KEY`.
5. Set `ALLOWED_ORIGINS` in `wrangler.toml` to the exact HTTPS web app origin(s), comma-separated. Capacitor local origins `https://localhost` (the current app scheme), `capacitor://localhost` and `http://localhost` are allowed for the Android app.
6. Deploy with `npx wrangler deploy`.
7. In SORA, open Chat → AI & Voice settings, enter the Worker origin (for example `https://your-worker.workers.dev`) and save.

## Protect the public endpoint

CORS is a browser-origin control, not authentication. The Worker now requires its configured `CHAT_LIMITER` binding in production and applies an approximate limit of 20 requests per minute per Cloudflare client IP. It also rejects request bodies larger than 64 KiB. Cloudflare's built-in Rate Limiting API is approximate and counters are local to a Cloudflare location; it is an abuse/cost guard, not a strict global quota or user identity system. Shared mobile carrier IPs may also group multiple users. See [Cloudflare Rate Limiting documentation](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).

Before broad public release, add an authenticated identity/session layer and per-user quotas, configure provider-side usage limits, and monitor costs. Do not add the provider secret to the app, a public config file, or GitHub Actions artifacts.

## Android reminders

The Android build includes `@capacitor/local-notifications`. When the learner enables notifications, SORA schedules future task reminders with the native Android notification scheduler so they can fire while the app is closed. On Android 13+, the app requests notification permission. Delivery and timing remain subject to Android notification settings, battery restrictions, and exact-alarm policy; the app does not request unrestricted exact-alarm access. Browser/PWA builds retain the in-app reminder fallback.

## Voice

SORA uses browser/device speech synthesis and Web Speech recognition when available. Android WebView support varies by OS image and installed speech services. Typed chat always remains available. If the device does not expose speech recognition, the microphone button reports that limitation rather than pretending to listen.

## Approved SORA tool calling

The Worker exposes a fixed allow-list of local companion tools to OpenAI-compatible models that support chat-completion function calling. Current tools can start or pause the focus timer, add/list/complete planner tasks, create a custom flashcard, save a Study Library note, read local progress and make a simple study plan. The app executes only these named tools through its local action dispatcher; arbitrary functions supplied by a model are rejected. The gateway returns tool-call requests to the app, the app validates and executes them, then sends the result back for SORA's final response.

If a configured provider does not support function calling, the gateway retries a rejected tool-enabled request without tools so ordinary chat can still work. In that case, SORA cannot perform AI-interpreted actions; the deterministic local command patterns remain available. Timer duration changes are blocked while an XP wager is active. The tool list intentionally excludes sending messages, purchases, deleting user data, and unrestricted device/app control.
