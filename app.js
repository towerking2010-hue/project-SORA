// SORA v1.3 FINAL - Voice Fixed + Expressions Face Swap + 12 Sounds + Exam Countdown
var state = {
  name: 'SORA', theme: 'light', sound: true, voice: true, pack: 'general',
  xp: 0, level: 1, streak: 0, pomoToday: 0, cardIndex: 0, flipped: false,
  timerMode: 'focus', timerLeft: 25*60, timerRunning: false, timerId: null,
  customCards: {}, customImg: null, questsDone: {}, lastDate: '', week: {},
  achievements: [], examDate: '', wrongMap: {}, mood: 'normal'
};
function save(){ try{ localStorage.setItem('sora_v1', JSON.stringify(state)); }catch(e){} }
function load(){ try{ var s=localStorage.getItem('sora_v1'); if(s){ var o=JSON.parse(s); for(var k in o){ state[k]=o[k]; } } }catch(e){} }
function todayKey(){ var d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
function toast(msg){ var t=document.getElementById('toast'); if(!t) return; t.textContent=msg; t.classList.remove('hidden'); setTimeout(function(){ t.classList.add('hidden'); }, 2200); }

// ===== CUSTOM SOUND ENGINE - 12 SOUNDS, NO FILES =====
var audioCtx = null;
function getCtx(){ if(!audioCtx){ try{ audioCtx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } if(audioCtx && audioCtx.state==='suspended') audioCtx.resume(); return audioCtx; }
function tone(freq, dur, type, vol, delay, slideTo){
  if(!state.sound) return; var ctx=getCtx(); if(!ctx) return;
  var t0 = ctx.currentTime + (delay||0);
  var o = ctx.createOscillator(); o.type = type||'sine'; o.frequency.setValueAtTime(freq, t0);
  if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0+dur);
  var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol||0.15, t0+0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0+dur);
  o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0+dur+0.05);
}
function playSound(name){
  if(!state.sound) return;
  if(name==='click'){ tone(600,0.08,'sine',0.12); }
  else if(name==='pop'){ tone(300,0.12,'sine',0.18,0,900); }
  else if(name==='ding'){ tone(880,0.15,'sine',0.18); tone(1320,0.25,'sine',0.15,0.1); }
  else if(name==='wrong'){ tone(200,0.2,'sawtooth',0.08,0,120); }
  else if(name==='shuffle'){ tone(500,0.06,'square',0.06); tone(700,0.06,'square',0.06,0.07); tone(900,0.06,'square',0.06,0.14); }
  else if(name==='levelup'){ tone(523,0.15,'sine',0.18); tone(659,0.15,'sine',0.18,0.12); tone(784,0.15,'sine',0.18,0.24); tone(1046,0.35,'sine',0.2,0.36); }
  else if(name==='quest'){ tone(784,0.12,'triangle',0.18); tone(1046,0.3,'triangle',0.18,0.1); }
  else if(name==='pomo'){ tone(880,0.2,'sine',0.2); tone(880,0.2,'sine',0.2,0.25); tone(1174,0.4,'sine',0.2,0.5); }
  else if(name==='break'){ tone(660,0.3,'sine',0.15); tone(440,0.4,'sine',0.15,0.3); }
  else if(name==='roast'){ tone(400,0.1,'sawtooth',0.07); tone(300,0.15,'sawtooth',0.07,0.1); }
  else if(name==='talk'){ tone(700,0.08,'sine',0.1); tone(900,0.1,'sine',0.1,0.08); }
  else if(name==='achievement'){ tone(1046,0.15,'sine',0.18); tone(1318,0.15,'sine',0.18,0.12); tone(1568,0.4,'sine',0.2,0.24); }
  else { tone(880,0.2,'sine',0.15); }
}
function playBeep(){ playSound('ding'); }

// ===== SORA VOICE v1.2 - FORCED CUTE FEMALE VOICE =====
function speak(text){
  if(!state.voice) return;
  try{
    if(!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.rate = 1.15;
    u.pitch = 1.6;
    u.volume = 1;
    var voices = window.speechSynthesis.getVoices();
    var pick = null;
    var femaleNames = ['Samantha','Zira','Aria','Jenny','Emma','Ava','Google UK English Female','Google US English Female','Female','Microsoft Zira','Natasha','Sora'];
    for(var i=0;i<voices.length;i++){
      for(var j=0;j<femaleNames.length;j++){
        if(voices[i].name.indexOf(femaleNames[j])!==-1){ pick = voices[i]; break; }
      }
      if(pick) break;
    }
    if(!pick){
      for(var k=0;k<voices.length;k++){
        if(voices[k].name.indexOf('Google UK English')!==-1){ pick = voices[k]; break; }
      }
    }
    if(!pick){
      for(var k2=0;k2<voices.length;k2++){
        if(voices[k2].lang==='en-GB' || voices[k2].lang==='en_GB'){ pick = voices[k2]; break; }
      }
    }
    if(!pick){
      for(var k3=0;k3<voices.length;k3++){
        if(voices[k3].lang && voices[k3].lang.indexOf('en')===0 && voices[k3].name.indexOf('Male')===-1){ pick = voices[k3]; break; }
      }
    }
    if(pick) u.voice = pick;
    window.speechSynthesis.speak(u);
  }catch(e){}
}
function toggleVoice(){ state.voice=!state.voice; save(); updateUI(); toast(state.voice?'Voice: ON 🎤':'Voice: OFF 🔇'); if(state.voice) speak('Hi, I am Sora!'); }

// ===== EXPRESSIONS v1.3 - FACE SWAP =====
function setMood(mood){
  state.mood=mood; save();
  var img=document.getElementById('soraImg'); if(!img) return;
  var files={ normal:'assets/sora/sora-normal.png', happy:'assets/sora/sora-happy.png', angry:'assets/sora/sora-angry.png', sleepy:'assets/sora/sora-sleepy.png', proud:'assets/sora/sora-proud.png', sad:'assets/sora/sora-happy.png' };
  if(!state.customImg && files[mood]) img.src = files[mood];
  var colors={ normal:'#ff6fae', happy:'#2ecc71', angry:'#ff4444', sleepy:'#9b59b6', proud:'#ff9e2c', sad:'#3498db' };
  img.style.borderColor = colors[mood]||'#ff6fae';
  var emoji={ normal:'', happy:'😊', angry:'😤', sleepy:'😴', proud:'😎', sad:'🥺' };
  var label=document.getElementById('moodLabel'); if(label) label.textContent = emoji[mood] ? emoji[mood]+' '+mood : 'SORA';
  img.classList.remove('pop'); void img.offsetWidth; img.classList.add('pop');
}
function showScreen(name){
  var screens=document.querySelectorAll('.screen'); for(var i=0;i<screens.length;i++){ screens[i].classList.remove('active'); }
  var el=document.getElementById('screen-'+name); if(el) el.classList.add('active');
  var btns=document.querySelectorAll('.navBtn'); for(var j=0;j<btns.length;j++){ btns[j].classList.remove('active'); }
  var nb=document.getElementById('nav-'+name); if(nb) nb.classList.add('active');
  playSound('click');
  if(name==='cards') renderCard(); if(name==='quests') renderAll();
  window.scrollTo(0,0);
}
function applyTheme(){
  var th=state.theme; if(th==='auto'){ th = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
  document.documentElement.setAttribute('data-theme', th);
  var root=document.documentElement;
  var themes={ sakura:'#ff6fae', midnight:'#6c5ce7', ocean:'#00b894', matcha:'#55a630', light:'#ff6fae', dark:'#ff6fae', auto:'#ff6fae' };
  if(themes[state.theme]) root.style.setProperty('--pink', themes[state.theme]);
  var btns=document.querySelectorAll('.themeBtn'); for(var i=0;i<btns.length;i++){ btns[i].classList.toggle('active', btns[i].getAttribute('data-theme')===state.theme); }
}
function setTheme(t){ state.theme=t; applyTheme(); save(); playSound('pop'); toast('Theme: '+t); }
function updateUI(){
  var m={ level:document.getElementById('level'), level2:document.getElementById('level2'), xp:document.getElementById('xp'), streak:document.getElementById('streak'), pomoCount:document.getElementById('pomoCount') };
  if(m.level) m.level.textContent=state.level; if(m.level2) m.level2.textContent=state.level;
  if(m.xp) m.xp.textContent=state.xp; if(m.streak) m.streak.textContent=state.streak;
  var s2=document.getElementById('streak2'); if(s2) s2.textContent=state.streak;
  if(m.pomoCount) m.pomoCount.textContent=state.pomoToday;
  var bar=document.getElementById('xpBar'); if(bar) bar.style.width=state.xp+'%';
  var nameEl=document.getElementById('soraName'); if(nameEl) nameEl.textContent=state.name;
  var nameInput=document.getElementById('nameInput'); if(nameInput && document.activeElement!==nameInput) nameInput.value=state.name;
  var soundBtn=document.getElementById('soundBtn'); if(soundBtn) soundBtn.textContent=state.sound?'Sound: ON 🔊':'Sound: OFF 🔇';
  var voiceBtn=document.getElementById('voiceBtn'); if(voiceBtn) voiceBtn.textContent=state.voice?'Voice: ON 🎤':'Voice: OFF 🔇';
  var img=document.getElementById('soraImg'); if(img && state.customImg) img.src=state.customImg;
  var packSel=document.getElementById('packSelect'); if(packSel) packSel.value=state.pack;
  renderExam();
}
function addXP(n, reason){
  state.xp+=n;
  while(state.xp>=100){ state.xp-=100; state.level++; toast('LEVEL UP! Level '+state.level); playSound('levelup'); speak('Level up! You are amazing!'); setMood('proud'); }
  if(reason) toast('+'+n+' XP - '+reason);
  checkAchievements(); updateUI(); renderAll(); save();
}
function getQuotes(){ if(window.SORA_QUOTES) return window.SORA_QUOTES; return ['Let\'s study!']; }
function talkSora(){
  var q=getQuotes(); var t=q[Math.floor(Math.random()*q.length)];
  var el=document.getElementById('soraText'); if(el) el.textContent=t;
  playSound('talk'); speak(t); setMood('happy');
}
function roastMe(){
  var roasts=['Hmph. You opened the app. That is the hardest part, I guess.','Your notes are crying. Go study.','You said 5 more minutes 3 hours ago.','Even my code studies harder than you.','Procrastination level: LEGENDARY. Study level: loading.','Your exam is not going to pass itself.'];
  var t=roasts[Math.floor(Math.random()*roasts.length)];
  var el=document.getElementById('soraText'); if(el) el.textContent=t;
  playSound('roast'); speak(t); setMood('angry');
}
function pickPack(p){ state.pack=p; save(); hideModal(); playSound('pop'); toast('Pack: '+p); showScreen('cards'); }
function skipModal(){ hideModal(); }
function hideModal(){ var m=document.getElementById('setupModal'); if(m) m.classList.add('hidden'); }
function showModal(){ var m=document.getElementById('setupModal'); if(m) m.classList.remove('hidden'); }
function saveName(){ var v=document.getElementById('nameInput').value.trim(); if(!v){ toast('Type a name first!'); return; } state.name=v; save(); updateUI(); speak('Okay, call me '+v); toast('SORA is now called '+v); }
function toggleSound(){ state.sound=!state.sound; save(); updateUI(); if(state.sound) playSound('pop'); }
function testSound(){ playSound('levelup'); toast('Sound test! All sounds working 🔊'); }
function toggleRain(){
  var a=document.getElementById('rainAudio'); var b=document.getElementById('rainBtn'); if(!a) return;
  if(a.paused){ a.play().catch(function(){}); if(b) b.textContent='Rain: ON'; toast('Rain ON'); } else { a.pause(); if(b) b.textContent='Rain: OFF'; }
}
function uploadSora(e){ var f=e.target.files[0]; if(!f) return; var r=new FileReader(); r.onload=function(){ state.customImg=r.result; save(); updateUI(); toast('Image saved!'); }; r.readAsDataURL(f); }
function resetSoraImg(){ state.customImg=null; save(); var img=document.getElementById('soraImg'); if(img) img.src='assets/sora/sora-normal.png'; toast('Back to default'); setMood('normal'); }
function formatTime(s){ var m=Math.floor(s/60); var sec=s%60; return (m<10?'0'+m:m)+':'+(sec<10?'0'+sec:sec); }
function renderTimer(){ var t=document.getElementById('timer'); if(t) t.textContent=formatTime(state.timerLeft); var l=document.getElementById('modeLabel'); if(l) l.textContent=(state.timerMode==='focus'?'FOCUS MODE':'BREAK MODE')+' - '+formatTime(state.timerLeft); var b=document.getElementById('switchBtn'); if(b) b.textContent=state.timerMode==='focus'?'Switch to Break':'Switch to Focus'; }
function startTimer(){
  if(state.timerRunning) return; state.timerRunning=true; playSound('click'); speak('Focus time! Let us go!');
  state.timerId=setInterval(function(){
    state.timerLeft--;
    if(state.timerLeft<=0){
      clearInterval(state.timerId); state.timerRunning=false;
      if(state.timerMode==='focus'){
        var mins=parseInt(document.getElementById('focusSelect').value||'25',10);
        state.pomoToday++; var dk=todayKey(); if(!state.week[dk]) state.week[dk]=0; state.week[dk]+=mins;
        playSound('pomo'); speak('Pomodoro done! Good job! Take a break!'); setMood('proud');
        addXP(20,'Pomodoro done'); completeQuest('pomo');
        state.timerMode='break'; state.timerLeft=parseInt(document.getElementById('breakSelect').value||'5',10)*60;
      } else { playSound('break'); speak('Break over! Back to focus!'); setMood('normal'); state.timerMode='focus'; state.timerLeft=parseInt(document.getElementById('focusSelect').value||'25',10)*60; }
      save(); updateUI(); renderAll();
    }
    renderTimer();
  },1000);
  toast('Timer started! Focus!');
}
function pauseTimer(){ if(state.timerId) clearInterval(state.timerId); state.timerRunning=false; playSound('click'); toast('Paused'); }
function resetTimer(){ pauseTimer(); if(state.timerMode==='focus') state.timerLeft=parseInt(document.getElementById('focusSelect').value||'25',10)*60; else state.timerLeft=parseInt(document.getElementById('breakSelect').value||'5',10)*60; renderTimer(); }
function switchMode(){ pauseTimer(); if(state.timerMode==='focus'){ state.timerMode='break'; state.timerLeft=parseInt(document.getElementById('breakSelect').value||'5',10)*60; setMood('sleepy'); } else { state.timerMode='focus'; state.timerLeft=parseInt(document.getElementById('focusSelect').value||'25',10)*60; setMood('normal'); } renderTimer(); playSound('pop'); }
function toggleFocusMode(){ var el=document.getElementById('screen-focus'); if(el) el.classList.toggle('hidden'); if(el && !el.classList.contains('hidden')) speak('Focus mode on. Phone away!'); }
var QUESTS=[{id:'pomo',text:'Do 1 Pomodoro',xp:20},{id:'cards',text:'Review 5 Cards',xp:15},{id:'right',text:'Get 3 Cards Right',xp:15}];
var questProgress={pomo:0,cards:0,right:0};
function completeQuest(id){ if(id==='pomo') questProgress.pomo++; if(id==='cards') questProgress.cards++; if(id==='right') questProgress.right++; renderAll(); var done=0; if(questProgress.pomo>=1) done++; if(questProgress.cards>=5) done++; if(questProgress.right>=3) done++; if(done===3 && !state.questsDone[todayKey()]){ state.questsDone[todayKey()]=true; playSound('quest'); speak('All quests done! You are unstoppable!'); addXP(30,'All quests done!'); } }
function renderQuests(){ var html=''; var checks=[questProgress.pomo>=1,questProgress.cards>=5,questProgress.right>=3]; var doneCount=0; for(var i=0;i<QUESTS.length;i++){ var done=checks[i]; if(done) doneCount++; html+='<div class="quest '+(done?'done':'')+'"><span>'+QUESTS[i].text+'</span><span>'+(done?'Done':' '+QUESTS[i].xp+' XP')+'</span></div>'; } var l1=document.getElementById('questList'); if(l1) l1.innerHTML=html; var l2=document.getElementById('questList2'); if(l2) l2.innerHTML=html; var l3=document.getElementById('questList3'); if(l3) l3.innerHTML=html; var bar=document.getElementById('questBar'); if(bar) bar.style.width=(doneCount/3*100)+'%'; var txt=document.getElementById('questText'); if(txt) txt.textContent=doneCount+'/3 quests done'; }
function getAllCards(){ var base=[]; if(window.FLASHCARDS && window.FLASHCARDS[state.pack]) base=window.FLASHCARDS[state.pack].slice(); var custom=state.customCards[state.pack]||[]; return base.concat(custom); }
function loadPackFromSelect(){ var s=document.getElementById('packSelect'); if(!s) return; state.pack=s.value; state.cardIndex=0; state.flipped=false; save(); renderCard(); }
function renderCard(){ var cards=getAllCards(); var el=document.getElementById('flashCard'); var cnt=document.getElementById('cardCount'); if(!el) return; if(cards.length===0){ el.textContent='No cards yet. Add one below!'; if(cnt) cnt.textContent='0 cards'; return; } if(state.cardIndex>=cards.length) state.cardIndex=0; var c=cards[state.cardIndex]; el.textContent=state.flipped?c.a:c.q; if(cnt) cnt.textContent='Card '+(state.cardIndex+1)+' / '+cards.length+' - Pack: '+state.pack; }
function flipCard(){ state.flipped=!state.flipped; renderCard(); playSound('pop'); }
function nextCard(){ state.cardIndex++; state.flipped=false; renderCard(); playSound('click'); }
function shuffleCards(){ var cards=getAllCards(); if(cards.length<2){ toast('Need 2+ cards'); return; } state.cardIndex=Math.floor(Math.random()*cards.length); state.flipped=false; renderCard(); playSound('shuffle'); toast('Shuffled!'); }
function markRight(){ playSound('ding'); setMood('happy'); addXP(5,'Card right'); questProgress.cards++; questProgress.right++; completeQuest('cards'); state.cardIndex++; state.flipped=false; renderCard(); }
function markWrong(){
  playSound('wrong'); setMood('sad');
  var key=state.pack+'_'+state.cardIndex; state.wrongMap[key]=(state.wrongMap[key]||0)+1; save();
  questProgress.cards++; completeQuest('cards');
  state.cardIndex++; state.flipped=false; renderCard(); toast('It is okay! This card will come back 💖'); speak('It is okay, you will get it next time!');
}
function addCard(){ var q=document.getElementById('qInput').value.trim(); var a=document.getElementById('aInput').value.trim(); if(!q||!a){ toast('Fill both!'); return; } if(!state.customCards[state.pack]) state.customCards[state.pack]=[]; state.customCards[state.pack].push({q:q,a:a}); document.getElementById('qInput').value=''; document.getElementById('aInput').value=''; save(); renderCard(); playSound('pop'); toast('Card added!'); addXP(3,'Card added'); }
function clearCards(){ if(!confirm('Delete ALL custom cards for this pack?')) return; state.customCards[state.pack]=[]; state.cardIndex=0; save(); renderCard(); toast('Cleared!'); }
function editCard(){ var cards=getAllCards(); if(cards.length===0) return; var c=cards[state.cardIndex]; var nq=prompt('Edit Question:',c.q); if(nq===null) return; var na=prompt('Edit Answer:',c.a); if(na===null) return; var baseLen=(window.FLASHCARDS && window.FLASHCARDS[state.pack])?window.FLASHCARDS[state.pack].length:0; if(state.cardIndex>=baseLen){ state.customCards[state.pack][state.cardIndex-baseLen]={q:nq,a:na}; save(); renderCard(); toast('Edited!'); } else { toast('Built-in cards cannot be edited.'); } }
function deleteOneCard(){ var cards=getAllCards(); if(cards.length===0) return; var baseLen=(window.FLASHCARDS && window.FLASHCARDS[state.pack])?window.FLASHCARDS[state.pack].length:0; if(state.cardIndex<baseLen){ toast('Built-in cannot be deleted.'); return; } if(!confirm('Delete this card?')) return; state.customCards[state.pack].splice(state.cardIndex-baseLen,1); if(state.cardIndex>0) state.cardIndex--; save(); renderCard(); toast('Deleted!'); }
function checkAchievements(){ var defs=[{id:'first_pomo',name:'First Focus',cond:function(){return state.pomoToday>=1;}},{id:'level5',name:'Level 5',cond:function(){return state.level>=5;}},{id:'level10',name:'Level 10',cond:function(){return state.level>=10;}},{id:'streak3',name:'3 Day Streak',cond:function(){return state.streak>=3;}},{id:'cards10',name:'10 Cards',cond:function(){return questProgress.cards>=10;}}]; for(var i=0;i<defs.length;i++){ if(defs[i].cond() && state.achievements.indexOf(defs[i].id)===-1){ state.achievements.push(defs[i].id); playSound('achievement'); toast('Achievement: '+defs[i].name); } } }
function renderAchievements(){ var defs=[{id:'first_pomo',name:'First Focus'},{id:'level5',name:'Level 5'},{id:'level10',name:'Level 10'},{id:'streak3',name:'3 Day Streak'},{id:'cards10',name:'10 Cards'}]; var html=''; for(var i=0;i<defs.length;i++){ var un=state.achievements.indexOf(defs[i].id)!==-1; html+='<span class="ach '+(un?'unlocked':'')+'">'+defs[i].name+' '+(un?'Done':'Locked')+'</span>'; } var a1=document.getElementById('achList'); if(a1) a1.innerHTML=html; var a2=document.getElementById('achList2'); if(a2) a2.innerHTML=html; }
function renderWeek(){ var days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat']; var html='<div class="week">'; var total=0; var max=1; var vals=[]; for(var i=6;i>=0;i--){ var d=new Date(); d.setDate(d.getDate()-i); var k=d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); var v=state.week[k]||0; vals.push({day:days[d.getDay()],v:v}); total+=v; if(v>max) max=v; } for(var j=0;j<vals.length;j++){ var h=Math.max(4,vals[j].v/max*90); html+='<div class="week-col"><div class="week-bar" style="height:'+h+'px"></div><span>'+vals[j].day+'</span><span>'+vals[j].v+'m</span></div>'; } html+='</div>'; var w1=document.getElementById('weekChart'); if(w1) w1.innerHTML=html; var w2=document.getElementById('weekChart2'); if(w2) w2.innerHTML=html; var t1=document.getElementById('totalMins'); if(t1) t1.textContent='Total this week: '+total+' minutes'; var t2=document.getElementById('totalMins2'); if(t2) t2.textContent='Total this week: '+total+' minutes'; }
function renderAll(){ renderQuests(); renderAchievements(); renderWeek(); }
function copyStats(){ var txt='My SORA Stats - Level '+state.level+' - '+state.xp+' XP - '+state.streak+' day streak - '+state.pomoToday+' pomodoros today'; if(navigator.clipboard){ navigator.clipboard.writeText(txt).then(function(){ toast('Copied!'); }); } else { prompt('Copy:',txt); } }
function setReminder(){ if(!('Notification' in window)){ toast('Notifications not supported'); return; } Notification.requestPermission().then(function(p){ if(p==='granted') toast('Reminder ON!'); else toast('Denied'); }); }
function showDebug(){ var el=document.getElementById('debugText'); if(el) el.innerHTML='v1.3 OK - Voice: '+(state.voice?'ON':'OFF')+' - Sounds: 12 - Mood: '+state.mood+'<br>Level: '+state.level+' XP: '+state.xp+'<br>Voices found: '+(window.speechSynthesis?window.speechSynthesis.getVoices().length:0); toast('Debug done!'); }
function showInstall(){ var el=document.getElementById('installHelp'); if(el) el.style.display=el.style.display==='none'?'block':'none'; }
function resetAll(){ if(!confirm('Reset EVERYTHING?')) return; localStorage.removeItem('sora_v1'); location.reload(); }
function setExamDate(){ var v=document.getElementById('examInput').value; if(!v){ toast('Pick a date first!'); return; } state.examDate=v; save(); renderExam(); speak('Exam set! Let us crush it!'); toast('Exam date saved!'); }
function renderExam(){
  var el=document.getElementById('examCountdown'); if(!el) return;
  if(!state.examDate){ el.textContent='No exam set yet. Set one below!'; return; }
  var now=new Date(); var ex=new Date(state.examDate); var diff=Math.ceil((ex-now)/86400000);
  if(diff<0) el.textContent='Exam passed! Hope you crushed it!';
  else if(diff===0) el.textContent='EXAM TODAY! You got this! GO!';
  else el.textContent=diff+' days left until exam! '+ (diff<=7 ? 'FINAL WEEK - NO MERCY!' : 'Keep grinding!');
}
function checkDaily(){ var tk=todayKey(); if(state.lastDate!==tk){ if(state.lastDate){ var y=new Date(); y.setDate(y.getDate()-1); var yk=y.getFullYear()+'-'+(y.getMonth()+1)+'-'+y.getDate(); if(state.lastDate===yk){ state.streak++; } else { state.streak=1; } } else { state.streak=1; } state.lastDate=tk; state.pomoToday=0; questProgress={pomo:0,cards:0,right:0}; save(); } }
function init(){
  load(); checkDaily(); applyTheme(); updateUI(); renderTimer(); renderCard(); renderAll(); setMood(state.mood||'normal');
  if(window.speechSynthesis){
    window.speechSynthesis.getVoices();
    if(window.speechSynthesis.onvoiceschanged!==undefined) window.speechSynthesis.onvoiceschanged=function(){ window.speechSynthesis.getVoices(); };
  }
  if(!localStorage.getItem('sora_v1_seen')){ showModal(); localStorage.setItem('sora_v1_seen','1'); }
  if(window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(){ if(state.theme==='auto') applyTheme(); });
  if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js').catch(function(){}); }
}
document.addEventListener('DOMContentLoaded', init);