import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('application scripts parse without syntax errors', async () => {
  for (const path of ['app.js', 'chat.js', 'library.js', 'actions.js', 'data/rival.js', 'data/flashcards.js', 'data/quotes.js', 'sw.js']) {
    new vm.Script(await read(path), { filename: path });
  }
});

test('flashcard data exposes all four populated decks', async () => {
  const context = { window: {} };
  vm.runInNewContext(await read('data/flashcards.js'), context);
  for (const deck of ['general', 'bio', 'maths', 'commerce']) {
    assert.ok(Array.isArray(context.window.FLASHCARDS[deck]), deck + ' deck should be an array');
    assert.ok(context.window.FLASHCARDS[deck].length >= 5, deck + ' deck should contain cards');
    for (const card of context.window.FLASHCARDS[deck]) {
      assert.equal(typeof card.q, 'string');
      assert.equal(typeof card.a, 'string');
      assert.ok(card.q.length && card.a.length);
    }
  }
});

test('quote data is exposed under the name used by the app', async () => {
  const context = { window: {} };
  vm.runInNewContext(await read('data/quotes.js'), context);
  assert.ok(Array.isArray(context.window.SORA_QUOTES));
  assert.ok(context.window.SORA_QUOTES.length > 0);
});

test('app references the actual data globals and includes every face', async () => {
  const app = await read('app.js');
  assert.match(app, /window\.FLASHCARDS/);
  assert.match(app, /SORA_QUOTES/);
  for (const face of ['normal', 'happy', 'angry', 'sleepy', 'proud', 'shocked']) {
    assert.match(app, new RegExp(face + ':\\s*\'sora-icon\\.webp\''), face + ' state must use the approved canonical SORA artwork');
  }
  assert.doesNotMatch(app, /FLASHCARD_DATA/);
});

test('offline shell includes rival script, all faces and app icons', async () => {
  const sw = await read('sw.js');
  for (const asset of ['data/rival.js', 'sora-shocked.png', 'sora-icon.webp']) {
    assert.ok(sw.includes(asset), 'service worker should cache ' + asset);
  }
});

test('Capacitor webDir matches generated web output', async () => {
  const config = JSON.parse(await read('capacitor.config.json'));
  assert.equal(config.webDir, 'www');
});

test('celestial theme and new icon are wired into the app', async () => {
  const app = await read('app.js');
  const html = await read('index.html');
  const css = await read('style.css');
  const manifest = JSON.parse(await read('manifest.json'));
  const installer = await read('scripts/install-android-icon.mjs');
  const builder = await read('scripts/prepare-web.mjs');
  assert.match(app, /theme:'midnight'/);
  for (const theme of ['midnight', 'lavender', 'aurora', 'light']) {
    assert.ok(html.includes("setTheme('" + theme + "')"), theme + ' theme should be selectable');
  }
  assert.match(css, /--accent:#9b8cff/);
  assert.equal(manifest.icons[0].src, 'sora-icon.webp');
  assert.match(installer, /sora_launcher\.webp/);
  assert.match(installer, /const sourceIcon = resolve\(root, 'sora-icon\.webp'\)/);
  assert.match(builder, /sora-icon\.webp/);
  assert.doesNotMatch(builder, /cp\(resolve\(root, 'assets\/sora\/sora-normal\.png'\), resolve\(out, 'sora-icon\.webp'\)\)/);
  assert.match(html, /id="sora-img" src="sora-icon\.webp"/);
});


test('SORA 2.0 chat screen and offline assets are wired into the build', async () => {
  const html = await read('index.html');
  const builder = await read('scripts/prepare-web.mjs');
  const sw = await read('sw.js');
  for (const id of ['page-chat','page-planner','sora-chat-messages','sora-chat-history','sora-chat-input','sora-chat-mode','sora-ai-endpoint','sora-memory','sora-backup-export','sora-backup-import']) {
    assert.ok(html.includes(id), 'chat screen should include ' + id);
  }
  assert.ok(html.includes('chat.js'));
  assert.ok(html.includes('chat.css'));
  assert.ok(html.includes('actions.js'));
  assert.ok(html.includes('actions.css'));
  assert.match(builder, /chat\.js/);
  assert.match(builder, /chat\.css/);
  assert.match(builder, /actions\.js/);
  assert.match(builder, /actions\.css/);
  assert.match(sw, /sora-shell-v7/);
  assert.match(sw, /chat\.js/);
  assert.match(sw, /chat\.css/);
  assert.match(sw, /actions\.js/);
  assert.match(sw, /actions\.css/);
});

test('native Android reminders and user-controlled companion memory are configured', async () => {
  const pkg = JSON.parse(await read('package.json'));
  const actions = await read('actions.js');
  const chat = await read('chat.js');
  const html = await read('index.html');
  assert.match(pkg.dependencies['@capacitor/local-notifications'], /^\\^6\\./);
  assert.match(actions, /Capacitor\\?\\.Plugins\\?\\.LocalNotifications/);
  assert.match(actions, /plugin\\.schedule/);
  assert.match(actions, /plugin\\.cancel/);
  assert.match(chat, /User-provided memory/);
  assert.match(html, /this note is included in chat requests/i);
});

test('AI gateway validates requests and never requires a client-side provider key', async () => {
  const { default: gateway } = await import('../worker/index.mjs');
  const missingConfig = await gateway.fetch(new Request('https://sora.test/api/chat', {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({messages:[{role:'user',content:'Hello'}]})
  }), {});
  assert.equal(missingConfig.status, 503);
  const invalidPayload = await gateway.fetch(new Request('https://sora.test/api/chat', {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({messages:'not-an-array'})
  }), {AI_API_KEY:'test',AI_BASE_URL:'https://provider.test/v1',AI_MODEL:'test'});
  assert.equal(invalidPayload.status, 400);
  const notFound = await gateway.fetch(new Request('https://sora.test/other', {method:'GET'}), {});
  assert.equal(notFound.status, 404);
  const preflight = await gateway.fetch(new Request('https://sora.test/api/chat', {method:'OPTIONS',headers:{Origin:'https://localhost'}}), {});
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), 'https://localhost');
  const blocked = await gateway.fetch(new Request('https://sora.test/api/chat', {method:'POST',headers:{Origin:'https://untrusted.test','Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:'Hello'}]})}), {AI_API_KEY:'test',AI_BASE_URL:'https://provider.test/v1',AI_MODEL:'test'});
  assert.equal(blocked.status, 403);
  const client = await read('chat.js');
  assert.doesNotMatch(client, /AI_API_KEY|Bearer\s*\+/);
});

test('study library, notes import and spaced repetition are wired into the app', async () => {
  const html = await read('index.html');
  const builder = await read('scripts/prepare-web.mjs');
  const sw = await read('sw.js');
  const library = await read('library.js');
  for (const id of ['page-library','library-note-body','library-import-file','library-add-card','library-review-card','library-grade-buttons']) assert.ok(html.includes(id), 'missing library UI: '+id);
  assert.match(html,/showPage\('library',this\)/);
  assert.match(builder,/library\.js/); assert.match(builder,/library\.css/); assert.match(builder,/actions\.js/); assert.match(builder,/actions\.css/);
  assert.match(sw,/sora-shell-v7/); assert.match(sw,/library\.js/); assert.match(sw,/library\.css/); assert.match(sw,/actions\.js/); assert.match(sw,/actions\.css/);
  assert.match(library,/sora_learning_v1/); assert.match(library,/function gradeCard/); assert.match(library,/function importFile/);
  assert.doesNotMatch(library,/fetch\s*\(/);
});
