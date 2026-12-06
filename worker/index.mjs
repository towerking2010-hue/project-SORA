/**
 * SORA AI gateway — Cloudflare Worker, OpenAI-compatible provider adapter.
 * Provider credentials remain server-side. The gateway exposes only the
 * allow-listed SORA tools below; clients cannot add arbitrary functions.
 */
const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
const TOOL_NAMES = new Set(['start_focus_timer','pause_focus_timer','add_task','list_tasks','complete_task','create_flashcard','save_note','get_progress','make_study_plan']);
const TOOLS = [
  { type:'function', function:{ name:'start_focus_timer', description:'Start SORA focus timer. Optionally choose a duration in minutes from 1 to 180.', parameters:{ type:'object', properties:{ minutes:{type:'integer',minimum:1,maximum:180} }, additionalProperties:false } } },
  { type:'function', function:{ name:'pause_focus_timer', description:'Pause the currently running SORA focus timer.', parameters:{ type:'object', properties:{}, additionalProperties:false } } },
  { type:'function', function:{ name:'add_task', description:'Add a task to the local SORA planner. Optionally create a reminder in 1 to 10080 minutes.', parameters:{ type:'object', properties:{ title:{type:'string',minLength:1,maxLength:180}, remind_in_minutes:{type:'integer',minimum:1,maximum:10080} }, required:['title'], additionalProperties:false } } },
  { type:'function', function:{ name:'list_tasks', description:'List the learner’s unfinished local planner tasks.', parameters:{ type:'object', properties:{}, additionalProperties:false } } },
  { type:'function', function:{ name:'complete_task', description:'Mark an existing unfinished task complete by its current list number.', parameters:{ type:'object', properties:{ task_number:{type:'integer',minimum:1,maximum:100} }, required:['task_number'], additionalProperties:false } } },
  { type:'function', function:{ name:'create_flashcard', description:'Create a custom flashcard in the local SORA flashcard deck.', parameters:{ type:'object', properties:{ question:{type:'string',minLength:1,maxLength:1000}, answer:{type:'string',minLength:1,maxLength:3000} }, required:['question','answer'], additionalProperties:false } } },
  { type:'function', function:{ name:'save_note', description:'Save a note to the local SORA Study Library.', parameters:{ type:'object', properties:{ title:{type:'string',minLength:1,maxLength:100}, body:{type:'string',minLength:1,maxLength:30000}, subject:{type:'string',maxLength:60} }, required:['title','body'], additionalProperties:false } } },
  { type:'function', function:{ name:'get_progress', description:'Read local SORA level, XP, streak, study minutes and library counts.', parameters:{ type:'object', properties:{}, additionalProperties:false } } },
  { type:'function', function:{ name:'make_study_plan', description:'Create a simple study plan using the learner’s saved notes, due cards, exam date and recent study data.', parameters:{ type:'object', properties:{}, additionalProperties:false } } }
];
function json(body, status=200, extra={}) { return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } }); }
function cors(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(x=>x.trim()).filter(Boolean);
  const ok = origin && (allowed.includes(origin) || origin === 'capacitor://localhost' || origin === 'https://localhost' || origin === 'http://localhost');
  return ok ? { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' } : {};
}
function validMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 32) return false;
  let total = 0;
  for (const m of messages) {
    if (!m || !['system','user','assistant','tool'].includes(m.role)) return false;
    if (typeof m.content === 'string') total += m.content.length;
    else if (!(m.role === 'assistant' && m.content === null && Array.isArray(m.tool_calls))) return false;
    if (m.role === 'tool' && (typeof m.tool_call_id !== 'string' || m.tool_call_id.length > 160)) return false;
    if (m.role === 'assistant' && m.tool_calls !== undefined) {
      if (!Array.isArray(m.tool_calls) || m.tool_calls.length > 8) return false;
      for (const call of m.tool_calls) {
        const name = call?.function?.name;
        const args = call?.function?.arguments;
        if (typeof call?.id !== 'string' || call.id.length > 160 || !TOOL_NAMES.has(name) || typeof args !== 'string' || args.length > 8000) return false;
      }
    }
    if (total > 30000) return false;
  }
  return true;
}
function providerBody(model, messages, withTools=true) {
  const body = { model, messages, temperature:0.7, max_tokens:1400 };
  if (withTools) { body.tools = TOOLS; body.tool_choice = 'auto'; }
  return body;
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const corsHeaders = cors(origin, env);
    if (request.method === 'OPTIONS') return new Response(null, { status:204, headers:corsHeaders });
    const url = new URL(request.url);
    if (url.pathname !== '/api/chat') return json({ error:'Not found' },404);
    if (request.method !== 'POST') return json({ error:'Method not allowed' },405,corsHeaders);
    if (origin && !Object.keys(corsHeaders).length) return json({ error:'Origin not allowed' },403,corsHeaders);
    if (env.REQUIRE_RATE_LIMIT === 'true' && !env.CHAT_LIMITER) return json({ error:'AI gateway protection is not configured.' },503,corsHeaders);
    if (env.CHAT_LIMITER) {
      const clientKey = request.headers.get('CF-Connecting-IP') || 'unknown-client';
      try {
        const decision = await env.CHAT_LIMITER.limit({ key:clientKey });
        if (!decision?.success) return json({ error:'SORA is receiving too many requests from this network. Please wait a minute and try again.' },429,corsHeaders);
      } catch { return json({ error:'AI gateway protection is temporarily unavailable.' },503,corsHeaders); }
    }
    if (!env.AI_API_KEY || !env.AI_BASE_URL || !env.AI_MODEL) return json({ error:'AI service is not configured on the server.' },503,corsHeaders);
    const declaredLength = Number(request.headers.get('Content-Length') || 0);
    if (declaredLength > 65536) return json({ error:'Request is too large.' },413,corsHeaders);
    let rawBody;
    try { rawBody = await request.text(); } catch { return json({ error:'Could not read request body.' },400,corsHeaders); }
    if (new TextEncoder().encode(rawBody).byteLength > 65536) return json({ error:'Request is too large.' },413,corsHeaders);
    let body;
    try { body = JSON.parse(rawBody); } catch { return json({ error:'Request body must be valid JSON.' },400,corsHeaders); }
    if (!validMessages(body.messages)) return json({ error:'Messages are missing or exceed the allowed size.' },400,corsHeaders);
    const base = String(env.AI_BASE_URL).replace(/\/+$/,'');
    if (!/^https:\/\//i.test(base)) return json({ error:'AI_BASE_URL must use HTTPS.' },500,corsHeaders);
    try {
      const headers = { 'Authorization':'Bearer '+env.AI_API_KEY, 'Content-Type':'application/json' };
      const options = { method:'POST', headers, signal:AbortSignal.timeout(55000) };
      let upstream = await fetch(base+'/chat/completions',{...options,body:JSON.stringify(providerBody(env.AI_MODEL,body.messages,true))});
      // Some OpenAI-compatible endpoints support chat but not function calling. Retry
      // once without tools so ordinary conversation still works on those providers.
      if (!upstream.ok && [400,422].includes(upstream.status)) {
        upstream = await fetch(base+'/chat/completions',{...options,body:JSON.stringify(providerBody(env.AI_MODEL,body.messages,false))});
      }
      const data = await upstream.json().catch(()=>({}));
      if (!upstream.ok) return json({error:upstream.status===429?'AI provider rate limit reached. Try again shortly.':'AI provider request failed.'},upstream.status===429?429:502,corsHeaders);
      const message = data.choices?.[0]?.message || {};
      const reply = typeof message.content === 'string' ? message.content.trim() : '';
      const toolCalls = Array.isArray(message.tool_calls) ? message.tool_calls.slice(0,8).flatMap(call => {
        const name = call?.function?.name;
        const args = call?.function?.arguments;
        if (!call?.id || !TOOL_NAMES.has(name) || typeof args !== 'string' || args.length > 8000) return [];
        return [{ id:String(call.id || ''), name, arguments:args }];
      }) : [];
      if (!reply && !toolCalls.length) return json({error:'AI provider returned no message.'},502,corsHeaders);
      return json({reply,toolCalls},200,corsHeaders);
    } catch (error) {
      return json({error:error.name==='TimeoutError'?'AI provider timed out.':'Could not reach the AI provider.'},502,corsHeaders);
    }
  }
};
