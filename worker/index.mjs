/**
 * SORA AI gateway — Cloudflare Worker, OpenAI-compatible provider adapter.
 * Configure AI_API_KEY, AI_BASE_URL and AI_MODEL as Worker secrets/vars.
 * Never put provider credentials in the mobile app or this repository.
 */
const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
function json(body, status=200, extra={}) { return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } }); }
function cors(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(x=>x.trim()).filter(Boolean);
  const ok = origin && (allowed.includes(origin) || origin === 'capacitor://localhost' || origin === 'https://localhost' || origin === 'http://localhost');
  return ok ? { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' } : {};
}
function validMessages(messages) {
  return Array.isArray(messages) && messages.length > 0 && messages.length <= 21 &&
    messages.every(m => m && ['system','user','assistant'].includes(m.role) && typeof m.content === 'string' && m.content.length <= 12000) &&
    messages.reduce((n,m)=>n+m.content.length,0) <= 30000;
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const corsHeaders = cors(origin, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });
    const url = new URL(request.url);
    if (url.pathname !== '/api/chat') return json({ error: 'Not found' }, 404);
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405, corsHeaders);
    if (origin && !Object.keys(corsHeaders).length) return json({ error: 'Origin not allowed' }, 403);
    if (!env.AI_API_KEY || !env.AI_BASE_URL || !env.AI_MODEL) return json({ error: 'AI service is not configured on the server.' }, 503, corsHeaders);
    let body;
    try { body = await request.json(); } catch { return json({ error: 'Request body must be valid JSON.' }, 400, corsHeaders); }
    if (!validMessages(body.messages)) return json({ error: 'Messages are missing or exceed the allowed size.' }, 400, corsHeaders);
    const base = String(env.AI_BASE_URL).replace(/\/+$/, '');
    if (!/^https:\/\//i.test(base)) return json({ error: 'AI_BASE_URL must use HTTPS.' }, 500, corsHeaders);
    try {
      const upstream = await fetch(base + '/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + env.AI_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: env.AI_MODEL, messages: body.messages, temperature: 0.7, max_tokens: 1200 }),
        signal: AbortSignal.timeout(55000)
      });
      const data = await upstream.json().catch(()=>({}));
      if (!upstream.ok) return json({ error: upstream.status === 429 ? 'AI provider rate limit reached. Try again shortly.' : 'AI provider request failed.' }, upstream.status === 429 ? 429 : 502, corsHeaders);
      const reply = data.choices?.[0]?.message?.content;
      if (typeof reply !== 'string' || !reply.trim()) return json({ error: 'AI provider returned no message.' }, 502, corsHeaders);
      return json({ reply: reply.trim() }, 200, corsHeaders);
    } catch (error) {
      return json({ error: error.name === 'TimeoutError' ? 'AI provider timed out.' : 'Could not reach the AI provider.' }, 502, corsHeaders);
    }
  }
};
