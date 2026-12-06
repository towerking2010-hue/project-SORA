/* SORA companion action engine v1.
 * Local, transparent actions: focus timer, task list, reminders, flashcards and notes.
 * No external account or network is required. */
'use strict';
(() => {
  const KEY = 'sora_actions_v1';
  const $ = id => document.getElementById(id);
  const now = () => Date.now();
  const makeId = () => 'task_' + now().toString(36) + Math.random().toString(36).slice(2, 7);
  const clean = value => String(value || '').trim().replace(/\s+/g, ' ').slice(0, 180);
  const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function load() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || '{}');
      return { tasks: Array.isArray(value.tasks) ? value.tasks.filter(t => t && typeof t.title === 'string') : [] };
    } catch { return { tasks: [] }; }
  }
  let state = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch { notify('I could not save that because this device is low on storage.'); return false; }
  }
  function notify(message) {
    if (typeof window.showBubble === 'function') window.showBubble(message, 'happy');
    else if ($('planner-status')) $('planner-status').textContent = message;
  }
  function nativeNotifications() { return window.Capacitor?.Plugins?.LocalNotifications || null; }
  function notificationIdFor(task) {
    let hash = 2166136261;
    for (const ch of String(task.id)) { hash ^= ch.charCodeAt(0); hash = Math.imul(hash,16777619); }
    return (hash >>> 0) % 2147483646 + 1;
  }
  async function scheduleNativeReminder(task) {
    const plugin = nativeNotifications();
    if (!plugin || !task?.dueAt || task.completedAt || task.notificationScheduledAt) return false;
    try {
      const permission = await plugin.checkPermissions();
      if (permission?.display !== 'granted') return false;
      const id = notificationIdFor(task);
      await plugin.schedule({ notifications:[{ id, title:'SORA reminder', body:task.title, schedule:{ at:new Date(task.dueAt) }, autoCancel:true }] });
      if (task.completedAt) { try { await plugin.cancel({ notifications:[{id}] }); } catch {} return false; }
      task.notificationId = id;
      task.notificationScheduledAt = now();
      save();
      return true;
    } catch (error) { console.warn('Native SORA reminder could not be scheduled.',error); return false; }
  }
  async function cancelNativeReminder(task) {
    const plugin = nativeNotifications();
    if (!plugin || !task?.notificationId) return;
    try { await plugin.cancel({ notifications:[{ id:task.notificationId }] }); } catch (error) { console.warn('Could not cancel SORA reminder.',error); }
  }
  function addTask(title, dueAt = null) {
    const safeTitle = clean(title);
    if (!safeTitle) return null;
    const task = { id: makeId(), title: safeTitle, createdAt: now(), dueAt, completedAt: null, remindedAt: null };
    state.tasks.unshift(task);
    if (!save()) { state.tasks.shift(); return null; }
    render();
    if (dueAt) scheduleNativeReminder(task);
    return task;
  }
  function completeTask(index) {
    const pending = state.tasks.filter(t => !t.completedAt);
    const task = pending[index - 1];
    if (!task) return null;
    task.completedAt = now();
    cancelNativeReminder(task);
    save(); render();
    return task;
  }
  function render() {
    const list = $('planner-task-list');
    const pending = state.tasks.filter(t => !t.completedAt);
    const done = state.tasks.filter(t => t.completedAt);
    if ($('planner-open-count')) $('planner-open-count').textContent = pending.length;
    if ($('planner-done-count')) $('planner-done-count').textContent = done.length;
    if (list) {
      list.innerHTML = state.tasks.map(t => '<article class="planner-task'+(t.completedAt?' is-done':'')+'"><div><b>'+escapeHTML(t.title)+'</b><small>'+(t.completedAt?'Completed':t.dueAt?'Reminder '+new Date(t.dueAt).toLocaleString():'No reminder set')+'</small></div>'+(t.completedAt?'':'<button class="secondary small" data-task-done="'+escapeHTML(t.id)+'" type="button">Done</button>')+'</article>').join('') || '<p class="planner-empty">Nothing on your list yet. Ask SORA to add your first task.</p>';
      list.querySelectorAll('[data-task-done]').forEach(button => button.addEventListener('click', () => {
        const task = state.tasks.find(t => t.id === button.dataset.taskDone && !t.completedAt);
        if (task) { task.completedAt = now(); cancelNativeReminder(task); save(); render(); notify('Task completed. Nice work!'); }
      }));
    }
  }
  function taskSummary() {
    const pending = state.tasks.filter(t => !t.completedAt);
    if (!pending.length) return 'Your task list is clear. Hmph, surprisingly organised.';
    return 'Here are your open tasks:\n' + pending.slice(0, 10).map((t, i) => (i + 1) + '. ' + t.title + (t.dueAt ? ' — reminder ' + new Date(t.dueAt).toLocaleString() : '')).join('\n');
  }
  function addFlashcard(question, answer) {
    const key = 'sora_v14';
    let app;
    try { app = JSON.parse(localStorage.getItem(key) || '{}'); } catch { app = {}; }
    if (!Array.isArray(app.custom)) app.custom = [];
    app.custom.push({ q: clean(question).slice(0, 1000), a: String(answer || '').trim().slice(0, 3000) });
    try { localStorage.setItem(key, JSON.stringify(app)); return true; } catch { return false; }
  }
  function addNote(title, body, subject = 'General') {
    const key = 'sora_learning_v1';
    let library;
    try { library = JSON.parse(localStorage.getItem(key) || '{}'); } catch { library = {}; }
    if (!Array.isArray(library.notes)) library.notes = [];
    if (!Array.isArray(library.cards)) library.cards = [];
    library.notes.unshift({ id: makeId(), subject: clean(subject).slice(0, 60) || 'General', title: clean(title).slice(0, 100), body: String(body || '').trim().slice(0, 30000), createdAt: now(), updatedAt: now() });
    try { localStorage.setItem(key, JSON.stringify(library)); window.SORALibrary?.render?.(); return true; } catch { return false; }
  }
  function progressSummary() {
    let app = {}, library = {};
    try { app = JSON.parse(localStorage.getItem('sora_v14') || '{}'); } catch {}
    try { library = JSON.parse(localStorage.getItem('sora_learning_v1') || '{}'); } catch {}
    const pending = state.tasks.filter(t => !t.completedAt).length;
    const minutes = Object.values(app.minutes || {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
    return 'Your progress: Level ' + (Number(app.level) || 1) + ', ' + (Number(app.xp) || 0) + ' XP, ' + (Number(app.streak) || 0) + '-day streak, ' + minutes + ' focused minutes recorded, ' + (Array.isArray(library.notes) ? library.notes.length : 0) + ' saved notes, and ' + pending + ' open tasks.';
  }
  function studyPlan() {
    let app = {}, library = {};
    try { app = JSON.parse(localStorage.getItem('sora_v14') || '{}'); } catch {}
    try { library = JSON.parse(localStorage.getItem('sora_learning_v1') || '{}'); } catch {}
    const notes = Array.isArray(library.notes) ? library.notes : [];
    const cards = Array.isArray(library.cards) ? library.cards : [];
    const due = cards.filter(c => !c.due || c.due <= new Date().toISOString().slice(0, 10)).length;
    const minutes = Object.values(app.minutes || {}).slice(-7).reduce((sum, n) => sum + (Number(n) || 0), 0);
    const exam = app.examDate ? ' Your exam is set for ' + app.examDate + (app.examName ? ' (' + app.examName + ')' : '') + '.' : '';
    const first = notes[0]?.subject ? 'Start with ' + notes[0].subject + ' from your saved library.' : 'Choose one subject and add your notes to the Study Library.';
    return 'Here is a simple plan for today:\n1. 25 minutes: ' + first + '\n2. 10 minutes: review ' + due + ' due flashcard(s).\n3. 5 minutes: take a break, then decide whether to do another focus session.\n4. Finish by writing down one thing you learned.\nYou have logged ' + minutes + ' focused minutes in the last seven recorded days.' + exam;
  }
  function handleCommand(raw) {
    const input = String(raw || '').trim();
    let match;
    if (/^(?:please )?(?:start|begin|resume)(?: my)? (?:the )?(?:pomodoro|focus timer|timer)(?:\s+for\s+(\d{1,3})\s*(?:m|min|minutes?))?\.?$/i.test(input)) {
      match = input.match(/\bfor\s+(\d{1,3})\s*(?:m|min|minutes?)\b/i);
      if (match && typeof window.setPomodoro === 'function') {
        let app = {};
        try { app = JSON.parse(localStorage.getItem('sora_v14') || '{}'); } catch {}
        if (Number(app.currentBet) > 0) return 'You have an active XP wager. Finish that focus session before changing its duration; I left the timer untouched.';
        window.setPomodoro(Number(match[1]));
      }
      window.startPomodoro?.(); window.showPage?.('home');
      return 'Focus timer started. I will keep you on track. No sneaky distractions!';
    }
    if (/^(?:please )?pause(?: my)? (?:the )?(?:pomodoro|focus timer|timer)\.?$/i.test(input)) {
      window.pausePomodoro?.(); return 'Timer paused. Take a breath; we can continue when you are ready.';
    }
    if (/^(?:please )?reset(?: my)? (?:the )?(?:pomodoro|focus timer|timer)\.?$/i.test(input)) {
      if (typeof window.resetPomodoro !== 'function') return 'The timer controls are not available right now.';
      if (!confirm('Reset the focus timer? An active XP wager may be forfeited.')) return 'Okay, I left the timer unchanged.';
      window.resetPomodoro();
      return 'Timer reset. Ready for a fresh session?';
    }
    match = input.match(/^(?:please )?(?:add|create) (?:a )?task\s*[:\-]?\s*(.+)$/i);
    if (match) { const task = addTask(match[1]); return task ? 'Added to your task list: ' + task.title : 'I could not save that task. Try a shorter title.'; }
    match = input.match(/^remind me to\s+(.+?)\s+in\s+(\d{1,4})\s*(minutes?|mins?|hours?|hrs?)\.?$/i);
    if (match) {
      const amount = Number(match[2]), unit = /^h/i.test(match[3]) ? 3600000 : 60000;
      const task = addTask(match[1], now() + amount * unit);
      return task ? 'I set an in-app reminder for “' + task.title + '” in ' + amount + ' ' + match[3] + '. I will notify you while SORA is open; device notifications depend on permission and Android support.' : 'I could not save that reminder.';
    }
    if (/^(?:show|list|what are) (?:my )?tasks\??$/i.test(input) || /what(?:'s| is) on my (?:task )?list\??/i.test(input)) return taskSummary();
    match = input.match(/^(?:complete|finish|mark)(?: task)?\s*#?\s*(\d+)(?:\s+done)?\.?$/i);
    if (match) { const task = completeTask(Number(match[1])); return task ? 'Marked “' + task.title + '” complete. I knew you could do it!' : 'I could not find that open task number.'; }
    match = input.match(/^(?:create|make|add)(?: a)? flashcard\s*:\s*(.+?)\s*(?:\||->)\s*(.+)$/i);
    if (match) return addFlashcard(match[1], match[2]) ? 'Flashcard added to your custom deck. Go to Cards and choose “My Cards” when you are ready.' : 'I could not save that flashcard.';
    match = input.match(/^save note\s*:\s*([^|]+)\|\s*([\s\S]+)$/i);
    if (match) return addNote(match[1], match[2]) ? 'Saved “' + clean(match[1]) + '” to your Study Library on this device.' : 'I could not save that note.';
    if (/^(?:show|tell me) (?:my )?progress\??$/i.test(input) || /^how am i doing\??$/i.test(input)) return progressSummary();
    if (/^(?:make|create|plan) (?:my )?(?:study )?plan(?: for today)?\??$/i.test(input) || /^what should i study\??$/i.test(input)) return studyPlan();
    return null;
  }
  function executeTool(name, args = {}) {
    if (!args || typeof args !== 'object' || Array.isArray(args)) return { ok:false, error:'Tool arguments must be an object.' };
    switch (name) {
      case 'start_focus_timer': {
        const minutes = args.minutes === undefined ? null : Number(args.minutes);
        if (minutes !== null && (!Number.isInteger(minutes) || minutes < 1 || minutes > 180)) return { ok:false, error:'Timer duration must be between 1 and 180 minutes.' };
        let app = {};
        try { app = JSON.parse(localStorage.getItem('sora_v14') || '{}'); } catch {}
        if (minutes !== null && Number(app.currentBet) > 0) return { ok:false, error:'An XP wager is active. Finish the current session before changing its duration.' };
        if (minutes !== null) window.setPomodoro?.(minutes);
        if (typeof window.startPomodoro !== 'function') return { ok:false, error:'The focus timer is unavailable.' };
        window.startPomodoro(); window.showPage?.('home');
        return { ok:true, message:'Focus timer started.', minutes:minutes || Number(app.pomodoroLen) || 25 };
      }
      case 'pause_focus_timer':
        if (typeof window.pausePomodoro !== 'function') return { ok:false, error:'The focus timer is unavailable.' };
        window.pausePomodoro(); return { ok:true, message:'Focus timer paused.' };
      case 'add_task': {
        const title = clean(args.title);
        if (!title) return { ok:false, error:'Task title is required.' };
        let dueAt = null;
        if (args.remind_in_minutes !== undefined) {
          const minutes = Number(args.remind_in_minutes);
          if (!Number.isInteger(minutes) || minutes < 1 || minutes > 10080) return { ok:false, error:'Reminder must be between 1 minute and 7 days.' };
          dueAt = now() + minutes * 60000;
        }
        const task = addTask(title, dueAt);
        return task ? { ok:true, message:'Task saved.', task:{ title:task.title, dueAt:task.dueAt } } : { ok:false, error:'Task could not be saved.' };
      }
      case 'list_tasks':
        return { ok:true, tasks:state.tasks.filter(t => !t.completedAt).slice(0,100).map((t,i)=>({number:i+1,title:t.title,dueAt:t.dueAt||null})) };
      case 'complete_task': {
        const number = Number(args.task_number);
        if (!Number.isInteger(number) || number < 1 || number > 100) return { ok:false, error:'Task number is invalid.' };
        const task = completeTask(number);
        return task ? { ok:true, message:'Task completed.', title:task.title } : { ok:false, error:'No unfinished task has that number.' };
      }
      case 'create_flashcard': {
        const question = String(args.question || '').trim(), answer = String(args.answer || '').trim();
        if (!question || question.length > 1000 || !answer || answer.length > 3000) return { ok:false, error:'Flashcard question or answer is missing or too long.' };
        return addFlashcard(question,answer) ? { ok:true, message:'Flashcard saved to the custom deck.' } : { ok:false, error:'Flashcard could not be saved.' };
      }
      case 'save_note': {
        const title = String(args.title || '').trim(), body = String(args.body || '').trim(), subject = clean(args.subject || 'General');
        if (!title || title.length > 100 || !body || body.length > 30000 || subject.length > 60) return { ok:false, error:'Note title, subject or content is invalid.' };
        return addNote(title,body,subject) ? { ok:true, message:'Note saved to the local Study Library.', title, subject } : { ok:false, error:'Note could not be saved.' };
      }
      case 'get_progress':
        return { ok:true, summary:progressSummary() };
      case 'make_study_plan':
        return { ok:true, plan:studyPlan() };
      default:
        return { ok:false, error:'That action is not on SORA’s approved tool list.' };
    }
  }
  async function checkReminders() {
    const due = state.tasks.filter(t => t.dueAt && !t.completedAt && !t.remindedAt && !t.notificationScheduledAt && t.dueAt <= now());
    for (const task of due) {
      task.remindedAt = now();
      const title = 'SORA reminder';
      const body = task.title;
      try {
        if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker?.ready) {
          const registration = await navigator.serviceWorker.ready;
          if (registration.showNotification) await registration.showNotification(title, { body, tag: task.id, icon: 'sora-icon.webp' });
          else notify('Reminder: ' + body);
        } else notify('Reminder: ' + body);
      } catch { notify('Reminder: ' + body); }
    }
    if (due.length) save();
  }
  async function requestNotifications() {
    const plugin = nativeNotifications();
    if (plugin) {
      try {
        let permission = await plugin.checkPermissions();
        if (permission?.display !== 'granted') permission = await plugin.requestPermissions();
        if (permission?.display !== 'granted') { notify('Notifications were not enabled. In-app reminders remain available.'); return; }
        let scheduled = 0;
        for (const task of state.tasks.filter(t => t.dueAt && !t.completedAt && !t.notificationScheduledAt && t.dueAt > now())) if (await scheduleNativeReminder(task)) scheduled++;
        notify('Device notifications enabled. '+scheduled+' upcoming reminder(s) scheduled.');
        return;
      } catch (error) { console.warn('Native notification permission unavailable.',error); notify('Could not enable device notifications. In-app reminders remain available.'); return; }
    }
    if (!('Notification' in window)) { notify('This app runtime does not support device notifications. In-app reminders still work while SORA is open.'); return; }
    try { const permission = await Notification.requestPermission(); notify(permission === 'granted' ? 'Browser notifications enabled. For reminders after the app closes, install the Android app with native notifications.' : 'Notifications were not enabled. In-app reminders remain available.'); }
    catch { notify('Could not request notification permission on this device.'); }
  }
  function bind() {
    $('planner-add-task')?.addEventListener('click', () => {
      const title = $('planner-task-input')?.value || '';
      if (addTask(title)) $('planner-task-input').value = '';
    });
    $('planner-task-input')?.addEventListener('keydown', event => { if (event.key === 'Enter') $('planner-add-task')?.click(); });
    $('planner-notifications')?.addEventListener('click', requestNotifications);
  }
  window.SORAActions = { handleCommand, executeTool, addTask, completeTask, render, taskSummary, getContext: () => taskSummary(), requestNotifications };
  document.addEventListener('DOMContentLoaded', () => { bind(); render(); checkReminders(); setInterval(checkReminders, 30000); });
})();
