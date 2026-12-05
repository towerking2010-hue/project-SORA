import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('application scripts parse without syntax errors', async () => {
  for (const path of ['app.js', 'data/rival.js', 'data/flashcards.js', 'data/quotes.js', 'sw.js']) {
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
    assert.match(app, new RegExp(face + ':'));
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
  assert.match(app, /theme:'midnight'/);
  for (const theme of ['midnight', 'lavender', 'aurora', 'light']) {
    assert.ok(html.includes("setTheme('" + theme + "')"), theme + ' theme should be selectable');
  }
  assert.match(css, /--accent:#9b8cff/);
  assert.equal(manifest.icons[0].src, 'sora-icon.webp');
  assert.match(installer, /sora_launcher\.webp/);
});
