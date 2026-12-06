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

CORS is a browser-origin control, not authentication. Before public release, configure Cloudflare rate limiting/WAF rules for `POST /api/chat`, set usage limits at the AI provider, and monitor costs. Do not add the provider secret to the app, a public config file, or GitHub Actions artifacts. For a public multi-user service, add an authenticated identity/session layer and per-user quotas before enabling broad distribution.

## Voice

SORA uses browser/device speech synthesis and Web Speech recognition when available. Android WebView support varies by OS image and installed speech services. Typed chat always remains available. If the device does not expose speech recognition, the microphone button reports that limitation rather than pretending to listen.
