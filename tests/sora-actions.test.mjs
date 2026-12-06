import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../actions.js', import.meta.url), 'utf8');

function createHarness() {
  const values = new Map();
  const calls = [];
  const window = {
    showBubble: message => calls.push(['bubble', message]),
    startPomodoro: () => calls.push(['start']),
    pausePomodoro: () => calls.push(['pause']),
    resetPomodoro: () => calls.push(['reset']),
    setPomodoro: minutes => calls.push(['minutes', minutes]),
    showPage: page => calls.push(['page', page]),
    SORALibrary: { render: () => calls.push(['library-render']) }
  };
  const document = { addEventListener() {}, getElementById() { return null; } };
  const localStorage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); }
  };
  const context = {
    window, document, localStorage, navigator: {}, console,
    Date, Math, JSON, String, Number, Array, Object, RegExp,
    setInterval() { return 1; },
    confirm() { return true; }
  };
  vm.runInNewContext(source, context, { filename: 'actions.js' });
  return { api: window.SORAActions, values, calls, window };
}

test('SORA can add, list and complete persistent tasks', () => {
  const h = createHarness();
  assert.match(h.api.handleCommand('add task revise Biology'), /Added to your task list/);
  assert.match(h.api.handleCommand('show tasks'), /revise Biology/);
  assert.match(h.api.handleCommand('complete task 1'), /Marked .* complete/);
  assert.match(h.api.handleCommand('show tasks'), /task list is clear/);
  const stored = JSON.parse(h.values.get('sora_actions_v1'));
  assert.equal(stored.tasks[0].completedAt > 0, true);
});

test('SORA can set an in-app reminder with a future due time', () => {
  const h = createHarness();
  assert.match(h.api.handleCommand('remind me to take a break in 30 minutes'), /in 30 minutes/);
  const stored = JSON.parse(h.values.get('sora_actions_v1'));
  assert.equal(stored.tasks[0].title, 'take a break');
  assert.equal(stored.tasks[0].dueAt > Date.now(), true);
});

test('SORA can start, pause and reset the existing focus timer', () => {
  const h = createHarness();
  assert.match(h.api.handleCommand('start pomodoro for 50 minutes'), /Focus timer started/);
  assert.deepEqual(h.calls.slice(0, 3), [['minutes', 50], ['start'], ['page', 'home']]);
  assert.match(h.api.handleCommand('pause timer'), /Timer paused/);
  assert.match(h.api.handleCommand('reset timer'), /Timer reset/);
  assert.ok(h.calls.some(call => call[0] === 'pause'));
  assert.ok(h.calls.some(call => call[0] === 'reset'));
});

test('SORA can create flashcards and save Study Library notes locally', () => {
  const h = createHarness();
  assert.match(h.api.handleCommand('create flashcard: What is a cell? | The basic unit of life.'), /Flashcard added/);
  assert.match(h.api.handleCommand('save note: Cell basics | Cells are the basic unit of life.'), /Saved .* to your Study Library/);
  const app = JSON.parse(h.values.get('sora_v14'));
  const library = JSON.parse(h.values.get('sora_learning_v1'));
  assert.equal(app.custom[0].q, 'What is a cell?');
  assert.equal(library.notes[0].title, 'Cell basics');
});

test('native Android reminders are scheduled and cancelled with task completion', async () => {
  const h = createHarness();
  const scheduled = [], cancelled = [];
  h.window.Capacitor = { Plugins:{ LocalNotifications:{
    async checkPermissions(){ return {display:'granted'}; },
    async requestPermissions(){ return {display:'granted'}; },
    async schedule(options){ scheduled.push(options); },
    async cancel(options){ cancelled.push(options); }
  } } };
  const task = h.api.addTask('Revise chemistry',Date.now()+60000);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(scheduled.length,1);
  assert.equal(scheduled[0].notifications[0].body,'Revise chemistry');
  assert.equal(JSON.parse(h.values.get('sora_actions_v1')).tasks[0].notificationScheduledAt > 0,true);
  h.api.completeTask(1);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(cancelled.length,1);
  assert.equal(cancelled[0].notifications[0].id,scheduled[0].notifications[0].id);
});

test('unknown requests are not falsely reported as completed actions', () => {
  const h = createHarness();
  assert.equal(h.api.handleCommand('send an email to my teacher'), null);
});

test('AI tool dispatcher executes only approved local tools', () => {
  const h = createHarness();
  const added = h.api.executeTool('add_task', {title:'Prepare maths notes',remind_in_minutes:15});
  assert.equal(added.ok,true);
  assert.equal(added.task.title,'Prepare maths notes');
  assert.equal(h.api.executeTool('delete_everything',{}).ok,false);
  assert.equal(h.api.executeTool('complete_task',{task_number:1}).ok,true);
});

test("web and Android launcher builds preserve the owner's approved canonical SORA artwork", async () => {
  const builder = await readFile(new URL('../scripts/prepare-web.mjs', import.meta.url), 'utf8');
  const androidIcon = await readFile(new URL('../scripts/install-android-icon.mjs', import.meta.url), 'utf8');
  const manifest = JSON.parse(await readFile(new URL('../manifest.json', import.meta.url), 'utf8'));
  assert.ok(builder.includes('sora-icon.webp'));
  assert.ok(!builder.includes("cp(resolve(root, 'assets/sora/sora-normal.png'), resolve(out, 'sora-icon.webp'))"));
  assert.ok(androidIcon.includes("const sourceIcon = resolve(root, 'sora-icon.webp')"));
  assert.equal(manifest.icons[0].src, 'sora-icon.webp');
});

test('SORA does not change a timer duration while an XP wager is active', () => {
  const h = createHarness();
  h.values.set('sora_v14', JSON.stringify({currentBet:20}));
  assert.match(h.api.handleCommand('start pomodoro for 50 minutes'), /active XP wager/);
  assert.equal(h.calls.length, 0);
});
