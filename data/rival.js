// SORA v1.4 RIVAL ENGINE
const RIVAL_TAUNTS = {
  win: ["Tch... fine. You win THIS time. Rematch tomorrow.","Don't get cocky. I let you win. ...Maybe.","Okay okay, you're good. I hate that you're good."],
  lose: ["Too easy. I didn't even try.","Hah! I'm winning. Catch up, slowpoke.","Is that all you got? My code studies harder than you."],
  comeback: ["Oh, look who finally showed up. Thought you quit.","Last time you said you'd study and didn't. Are we doing that again?","You okay? ...Don't make me worry."],
  streak: ["Even I got that one right... and I'm code.","3 wrong? Focus! I'm watching you.","Hey hey hey. Wake up. Rival's winning."]
};
let rivalState = JSON.parse(localStorage.getItem('sora_rival_v14') || '{"soraXP":0,"wins":0,"losses":0,"duel":null,"lastSeen":null}');
function saveRival(){ localStorage.setItem('sora_rival_v14', JSON.stringify(rivalState)); }
function updateRivalBar(){
  const youXP = window.userXP || 0;
  const soraXP = rivalState.soraXP;
  const el1=document.getElementById('you-xp'); if(el1) el1.textContent=youXP+' XP';
  const el2=document.getElementById('sora-xp'); if(el2) el2.textContent=soraXP+' XP';
  const bar=document.getElementById('rival-progress'); if(bar) bar.style.width=(youXP/(youXP+soraXP||1)*100)+'%';
  const d=document.getElementById('duel-status'); if(d && rivalState.duel) d.textContent=`⚔️ Duel: YOU ${rivalState.duel.you} - ${rivalState.duel.sora} SORA | First to 3 wins!`;
}
function rivalGain(amount){ rivalState.soraXP+=amount; saveRival(); updateRivalBar(); }
function startDuel(){
  rivalState.duel={you:0,sora:0,date:new Date().toDateString()};
  saveRival(); updateRivalBar();
  showBubble("Today's Duel: First to 3 Pomodoros wins. Loser does 10 flashcards. You in?",'angry');
  setTimeout(()=>{ if(rivalState.duel){ rivalState.duel.sora++; rivalGain(10); showBubble("I just finished one. Your turn, slowpoke.",'proud'); } }, 60000);
}
function onPomodoroComplete(){
  if(rivalState.duel){ rivalState.duel.you++; saveRival(); }
  if(typeof currentBet!=='undefined' && currentBet>0){
    addXP(20); showBubble('DOUBLE XP! See? Betting on yourself works.','happy'); currentBet=0;
  } else if(rivalState.duel && rivalState.duel.you>=3){
    rivalState.wins++; rivalState.duel=null; saveRival();
    showBubble(RIVAL_TAUNTS.win[Math.floor(Math.random()*RIVAL_TAUNTS.win.length)],'sleepy');
    if(typeof checkAch==='function'){ if(!state.ach.includes('rival')){ state.ach.push('rival'); } }
  } else if(rivalState.duel){
    showBubble('Pomodoro done! +20 XP. Duel score: YOU '+rivalState.duel.you+' - '+rivalState.duel.sora+' SORA','happy');
  } else {
    showBubble('Pomodoro done! +20 XP. You actually focused?!','happy');
  }
  updateRivalBar();
}
function onCardWrong(){
  rivalGain(10);
  showBubble(RIVAL_TAUNTS.streak[Math.floor(Math.random()*RIVAL_TAUNTS.streak.length)],'angry');
  updateRivalBar();
}
function onAppOpen(){
  const today=new Date().toDateString();
  if(rivalState.lastSeen && rivalState.lastSeen!==today){
    const diff=Math.floor((new Date()-new Date(rivalState.lastSeen))/86400000);
    if(diff>=2) showBubble(RIVAL_TAUNTS.comeback[0],'sleepy');
  }
  rivalState.lastSeen=today; saveRival(); updateRivalBar();
}