import test from 'node:test';
import assert from 'node:assert/strict';
import gateway from '../worker/index.mjs';

test('SORA gateway exposes only approved tool definitions and returns tool calls', async () => {
  const originalFetch = globalThis.fetch;
  let providerRequest;
  globalThis.fetch = async (url, options) => {
    providerRequest = { url, body: JSON.parse(options.body) };
    return new Response(JSON.stringify({ choices:[{ message:{
      role:'assistant',
      content:null,
      tool_calls:[{ id:'call_task_1', type:'function', function:{ name:'add_task', arguments:JSON.stringify({title:'Revise biology',remind_in_minutes:20}) } }]
    } }] }), { status:200, headers:{'Content-Type':'application/json'} });
  };
  try {
    const response = await gateway.fetch(new Request('https://sora.test/api/chat', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({messages:[{role:'system',content:'You are SORA.'},{role:'user',content:'Remind me to revise biology in 20 minutes.'}]})
    }), {AI_API_KEY:'server-secret',AI_BASE_URL:'https://provider.test/v1',AI_MODEL:'test-model'});
    const data = await response.json();
    assert.equal(response.status,200);
    assert.equal(data.toolCalls[0].name,'add_task');
    assert.equal(data.toolCalls[0].id,'call_task_1');
    assert.ok(providerRequest.body.tools.some(t=>t.function.name==='add_task'));
    assert.equal(providerRequest.body.tool_choice,'auto');
    assert.equal(JSON.stringify(providerRequest.body).includes('server-secret'),false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('SORA gateway accepts tool result messages but rejects unapproved tool names', async () => {
  const originalFetch = globalThis.fetch;
  let invoked = false;
  globalThis.fetch = async () => {
    invoked = true;
    return new Response(JSON.stringify({choices:[{message:{content:'Done.'}}]}),{status:200});
  };
  try {
    const valid = await gateway.fetch(new Request('https://sora.test/api/chat',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({messages:[
        {role:'assistant',content:null,tool_calls:[{id:'call_1',type:'function',function:{name:'list_tasks',arguments:'{}'}}]},
        {role:'tool',tool_call_id:'call_1',content:'{"ok":true,"tasks":[]}'}
      ]})
    }),{AI_API_KEY:'secret',AI_BASE_URL:'https://provider.test/v1',AI_MODEL:'test'});
    assert.equal(valid.status,200);
    assert.equal(invoked,true);
    invoked=false;
    const invalid = await gateway.fetch(new Request('https://sora.test/api/chat',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({messages:[
        {role:'assistant',content:null,tool_calls:[{id:'call_2',type:'function',function:{name:'delete_everything',arguments:'{}'}}]}
      ]})
    }),{AI_API_KEY:'secret',AI_BASE_URL:'https://provider.test/v1',AI_MODEL:'test'});
    assert.equal(invalid.status,400);
    assert.equal(invoked,false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('SORA gateway rejects over-limit clients before calling the provider', async () => {
  const originalFetch = globalThis.fetch;
  let providerCalled = false;
  globalThis.fetch = async () => { providerCalled = true; return new Response('{}',{status:200}); };
  try {
    const response = await gateway.fetch(new Request('https://sora.test/api/chat',{
      method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':'203.0.113.9'},
      body:JSON.stringify({messages:[{role:'user',content:'hello'}]})
    }),{AI_API_KEY:'secret',AI_BASE_URL:'https://provider.test/v1',AI_MODEL:'test',CHAT_LIMITER:{limit:async ({key})=>({success:key!=='203.0.113.9'})},REQUIRE_RATE_LIMIT:'true'});
    assert.equal(response.status,429);
    assert.equal(providerCalled,false);
  } finally { globalThis.fetch = originalFetch; }
});

test('production gateway fails closed when its required limiter binding is missing', async () => {
  const response = await gateway.fetch(new Request('https://sora.test/api/chat',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:'hello'}]})
  }),{AI_API_KEY:'secret',AI_BASE_URL:'https://provider.test/v1',AI_MODEL:'test',REQUIRE_RATE_LIMIT:'true'});
  assert.equal(response.status,503);
});

test('SORA gateway rejects oversized payloads before parsing or provider access', async () => {
  const huge = 'x'.repeat(66000);
  const response = await gateway.fetch(new Request('https://sora.test/api/chat',{
    method:'POST',headers:{'Content-Type':'application/json'},body:'{"messages":[{"role":"user","content":"'+huge+'"}]}'
  }),{AI_API_KEY:'secret',AI_BASE_URL:'https://provider.test/v1',AI_MODEL:'test'});
  assert.equal(response.status,413);
});
