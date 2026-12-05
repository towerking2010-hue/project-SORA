// SORA v1.4 RIVAL - FULL APP
let state = JSON.parse(localStorage.getItem('sora_v14') || '{"xp":0,"level":1,"streak":0,"lastDay":"","minutes":{},"quests":[],"ach":[],"custom":[],"voice":true,"sound":true,"examDate":"","examName":""}');
let timerSec = 25*60, timerInt = null, timerRunning = false, pomodoroLen = 25;
let currentCard = 0, cardScore = 0, currentDeck = [], flipped = false, currentBet = 0;

function save(){ localStorage.setItem('sora_v14', JSON.stringify(state)); }
function $(id){ return document.getElementById(id); }

// --- SORA FACE + VOICE ---
const FACES = {normal:'assets/sora/sora-normal.png',happy:'assets/sora/sora-happy.png',angry:'assets/sora/sora-angry.png',sleepy:'assets/sora/sora-sleepy.png',proud:'assets/sora/sora-proud.png'};
function setSoraFace(face){
  const img = $('sora-img'); if(!img) return;
  img.src = FACES[face] || FACES.normal;
  img.onerror = ()=>{ img.src='icon-512.png'; };
}
function speak(text){
  if(!state.voice || !('speechSynthesis' in window)) return;
  try{
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[^a-zA-Z0-9 .,!?']/g,''));
    u.rate=1.15; u.pitch=1.4; u.volume=1;
    const v = speechSynthesis.getVoices();
    const cute = v.find(x=>/female|zira|aria|jenny|samantha|google us english/i.test(x.name)) || v.find(x=>x.lang&&x.lang.startsWith('en'));
    if(cute) u.voice=cute;
    speechSynthesis.speak(u);
  }catch(e){}
}
function showBubble(text, face='normal'){
  if($('bubble')) $('bubble').innerHTML = text;
  setSoraFace(face); speak(text);
}
function playSound(type){
  if(!state.sound) return;
  try{
    const ctx = new (window.AudioContext||window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = type==='win'?880:type==='lose'?180:520;
    o.type='sine'; g.gain.value=.15;
    o.start(); o.stop(ctx.currentTime+.25);
  }catch(e){}
}

// --- XP / LEVEL ---
function addXP(n, silent){
  state.xp += n; window.userXP = state.xp;
  const need = state.level*100;
  if(state.xp >= need){ state.level++; state.xp -= need; showBubble(`LEVEL UP! You're Level ${state.level} now! Don't get cocky.`, 'proud'); playSound('win'); checkAch('level'); }
  save(); render();
}
function render(){
  window.userXP = state.xp;
  if($('xp')) $('xp').textContent = state.xp;
  if($('level')) $('level').textContent = state.level;
  if($('streak')) $('streak').textContent = state.streak;
  if($('xp-bar')) $('xp-bar').style.width = Math.min(100, state.xp/(state.level*100)*100)+'%';
  if($('rival-wins')) $('rival-wins').textContent = (typeof rivalState!=='undefined'?rivalState.wins:0);
  if($('rival-losses')) $('rival-losses').textContent = (typeof rivalState!=='undefined'?rivalState.losses:0);
  if($('voice-state')) $('voice-state').textContent = state.voice?'ON':'OFF';
  if($('sound-state')) $('sound-state').textContent = state.sound?'ON':'OFF';
  renderQuests(); renderChart(); renderAch(); renderExam();
  if(typeof updateRivalBar==='function') updateRivalBar();
}

// --- STREAK ---
function checkStreak(){
  const today = new Date().toDateString();
  if(state.lastDay !== today){
    if(state.lastDay){
      const diff = Math.floor((new Date()-new Date(state.lastDay))/86400000);
      state.streak = diff===1 ? state.streak+1 : 1;
    } else state.streak = 1;
    state.lastDay = today; save();
  }
}

// --- QUESTS ---
const QUEST_POOL = ['Do 1 Pomodoro (25 min)','Finish 10 Flashcards','Review 5 Biology cards','Do 5 Maths problems','No phone for 30 min','Revise yesterday notes','Teach SORA 1 thing'];
function resetQuests(){
  state.quests = QUEST_POOL.sort(()=>Math.random()-.5).slice(0,4).map(t=>({text:t,done:false}));
  save(); renderQuests();
}
function renderQuests(){
  const el = $('quest-list'); if(!el) return;
  if(!state.quests.length) resetQuests();
  el.innerHTML = state.quests.map((q,i)=>`<div><span style="${q.done?'text-decoration:line-through;opacity:.5':''}">${q.done?'✅':'⬜'} ${q.text}</span><button class="small" style="flex:none" onclick="completeQuest(${i})">${q.done?'Done':'Do'}</button></div>`).join('');
}
function completeQuest(i){
  if(state.quests[i].done) return;
  state.quests[i].done=true; addXP(15); playSound('win');
  showBubble('Quest done! +15 XP. Hmph, not bad...','happy'); save(); renderQuests();
}

// --- POMODORO + BET + DUEL ---
function setPomodoro(m){ pomodoroLen=m; timerSec=m*60; resetPomodoro(); }
function startPomodoro(){
  if(timerRunning) return; timerRunning=true;
  showBubble('Focus! No cheating. I am watching you.','angry');
  timerInt=setInterval(()=>{
    timerSec--;
    const mm=String(Math.floor(timerSec/60)).padStart(2,'0'), ss=String(timerSec%60).padStart(2,'0');
    if($('timer')) $('timer').textContent=`${mm}:${ss}`;
    if(timerSec<=0){ finishPomodoro(); }
  },1000);
}
function pausePomodoro(){ timerRunning=false; clearInterval(timerInt); }
function resetPomodoro(){ pausePomodoro(); timerSec=pomodoroLen*60; if($('timer')) $('timer').textContent=String(pomodoroLen).padStart(2,'0')+':00'; }
function finishPomodoro(){
  pausePomodoro(); resetPomodoro();
  const day = new Date().toISOString().slice(0,10);
  state.minutes[day]=(state.minutes[day]||0)+pomodoroLen;
  addXP(20); playSound('win'); checkAch('pomodoro');
  if(typeof onPomodoroComplete==='function') onPomodoroComplete();
  else showBubble('Pomodoro done! +20 XP. You actually focused?!','happy');
}
function placeBet(){
  if(state.xp < 20){ showBubble("You don't even have 20 XP to bet. Cute.",'angry'); return; }
  currentBet=20;
  showBubble('Bet locked! Finish this Pomodoro and you get 40 XP total. Fail... I take your 20. Deal?','angry');
}

// --- FLASHCARDS ---
function getDeck(){
  const sel = $('deck-select').value;
  if(sel==='custom') return state.custom;
  if(typeof FLASHCARD_DATA!=='undefined' && FLASHCARD_DATA[sel]) return FLASHCARD_DATA[sel];
  return [{q:'What is 2+2?',a:'4'},{q:'Capital of Sri Lanka?',a:'Sri Jayawardenepura Kotte'}];
}
function loadDeck(){ currentDeck=getDeck(); currentCard=0; cardScore=0; nextCard(); }
function nextCard(){
  if(!currentDeck.length){ $('card-q').textContent='No cards in this deck. Add one below!'; $('card-a').textContent=''; return; }
  if(currentCard>=currentDeck.length){ currentCard=0; showBubble('Deck finished! Shuffle and go again.','happy'); }
  const c=currentDeck[currentCard];
  $('card-q').textContent=c.q; $('card-a').textContent=c.a; $('card-a').style.display='none'; flipped=false;
  $('card-total').textContent=currentDeck.length; $('card-score').textContent=cardScore;
}
function flipCard(){ flipped=!flipped; $('card-a').style.display=flipped?'block':'none'; }
function answerCard(correct){
  if(correct){
    cardScore++; addXP(10); playSound('win');
    showBubble('Correct! +10 XP. Lucky guess?','happy');
    currentCard++;
  } else {
    if(typeof onCardWrong==='function') onCardWrong();
    else showBubble('Wrong! SORA +10 XP. Even I got that one.','angry');
    playSound('lose');
    currentCard++;
  }
  save(); nextCard();
}
function addCustomCard(){
  const q=$('custom-q').value.trim(), a=$('custom-a').value.trim();
  if(!q||!a) return alert('Fill both!');
  state.custom.push({q,a}); save();
  $('custom-q').value=''; $('custom-a').value='';
  showBubble('New card added! I will quiz you on it later.','happy');
  if($('deck-select').value==='custom') loadDeck();
}

// --- EXAM ---
function saveExamDate(){
  state.examDate=$('exam-date').value; state.examName=$('exam-name').value; save(); renderExam();
}
function renderExam(){
  if($('exam-date') && state.examDate) $('exam-date').value=state.examDate;
  if($('exam-name') && state.examName) $('exam-name').value=state.examName;
  if(state.examDate && $('exam-count')){
    const diff=Math.ceil((new Date(state.examDate)-new Date())/86400000);
    $('exam-count').textContent = diff<0 ? `Exam passed! You survived.` : diff===0 ? `EXAM TODAY! Go crush it!` : `${diff} days left - ${state.examName||'Exam'}`;
  }
}
function renderChart(){
  const el=$('chart'); if(!el) return;
  let html='';
  for(let i=6;i>=0;i--){
    const d=new Date(); d.setDate(d.getDate()-i);
    const key=d.toISOString().slice(0,10);
    const mins=state.minutes[key]||0;
    const h=Math.max(8, Math.min(90, mins*1.5));
    html+=`<div style="height:${h}px">${mins>0?mins:''}</div>`;
  }
  el.innerHTML=html;
}

// --- ACHIEVEMENTS + DIARY ---
const ACHS = [{id:'first',name:'First Step',desc:'Finish 1 Pomodoro'},{id:'level',name:'Rising Star',desc:'Reach Level 3'},{id:'rival',name:'Rival Slayer',desc:'Win a Duel vs SORA'},{id:'streak',name:'On Fire',desc:'3 Day Streak'}];
function checkAch(type){
  if(type==='pomodoro' && !state.ach.includes('first')){ state.ach.push('first'); showBubble('🏆 Achievement: First Step!','proud'); }
  if(type==='level' && state.level>=3 && !state.ach.includes('level')){ state.ach.push('level'); showBubble('🏆 Achievement: Rising Star!','proud'); }
  save();
}
function renderAch(){
  const el=$('ach-list'); if(!el) return;
  el.innerHTML = ACHS.map(a=>`<div style="padding:8px 0;border-bottom:1px dashed #eee">${state.ach.includes(a.id)?'🏆':'🔒'} <b>${a.name}</b> - ${a.desc}</div>`).join('');
  if($('badge-count')) $('badge-count').textContent = state.ach.length+' Badges';
}
function generateDiary(){
  const mins = state.minutes[new Date().toISOString().slice(0,10)]||0;
  let t = mins>=50 ? `Today you actually tried. ${mins} minutes. I'm proud... don't tell anyone I said that.` : mins>=25 ? `You did ${mins} minutes today. Not terrible. Tomorrow we do more.` : `You barely studied today. I'm disappointed... but I'll wait for you tomorrow. Don't make me wait too long.`;
  if($('diary-text')) $('diary-text').textContent=t;
  showBubble(t,'sleepy');
}

// --- MISC ---
function showPage(name, btn){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  $('page-'+name).classList.add('active');
  document.querySelectorAll('.tabs button').forEach(b=>b.classList.remove('active'));
  if(btn) btn.classList.add('active');
  if(name==='cards' && !currentDeck.length) loadDeck();
}
function toggleVoice(){ state.voice=!state.voice; save(); render(); }
function toggleSound(){ state.sound=!state.sound; save(); render(); }
function setTheme(bg, accent){
  document.body.style.background=bg;
  document.querySelectorAll('button:not(.secondary)').forEach(b=>b.style.background=accent);
  document.querySelector(':root').style.setProperty('--accent',accent);
}
if('serviceWorker' in navigator){ navigator.serviceWorker.register('./sw.js').catch(()=>{}); }

// --- INIT ---
checkStreak();
render();
if(typeof onAppOpen==='function') onAppOpen();
setTimeout(()=>{ if(typeof QUOTES!=='undefined' && QUOTES.length) showBubble(QUOTES[Math.floor(Math.random()*QUOTES.length)],'normal'); }, 800);