/* SORA local study library and SM-2 spaced repetition. No network access. */
'use strict';
(() => {
  const KEY='sora_learning_v1';
  const $=id=>document.getElementById(id);
  const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
  const load=()=>{try{const x=JSON.parse(localStorage.getItem(KEY)||'{}');return {notes:Array.isArray(x.notes)?x.notes:[],cards:Array.isArray(x.cards)?x.cards:[]};}catch{return {notes:[],cards:[]};}};
  let data=load(),due=[],active=null,answerShown=false;
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(data));return true;}catch{alert('SORA storage is full. Export a backup or remove older material.');return false;}};
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const toast=m=>{if(typeof window.showBubble==='function')window.showBubble(m,'happy');else alert(m);};
  function renderNotes(){
    const list=$('library-notes');if(!list)return;
    list.innerHTML=data.notes.slice().sort((a,b)=>b.updatedAt-a.updatedAt).map(n=>'<article class="library-note"><div><span class="library-subject">'+esc(n.subject)+'</span><h4>'+esc(n.title)+'</h4><p>'+esc(n.body.slice(0,190))+(n.body.length>190?'…':'')+'</p></div><div class="library-note-actions"><button class="secondary small" data-note-edit="'+esc(n.id)+'">Edit</button><button class="secondary small" data-note-delete="'+esc(n.id)+'">Delete</button></div></article>').join('')||'<p class="library-hint">Your saved notes will appear here.</p>';
    list.querySelectorAll('[data-note-edit]').forEach(b=>b.addEventListener('click',()=>editNote(b.dataset.noteEdit)));
    list.querySelectorAll('[data-note-delete]').forEach(b=>b.addEventListener('click',()=>deleteNote(b.dataset.noteDelete)));
  }
  function renderStats(){
    const dueCount=data.cards.filter(c=>!c.due||c.due<=today()).length;
    if($('library-note-count'))$('library-note-count').textContent=data.notes.length;
    if($('library-card-count'))$('library-card-count').textContent=data.cards.length;
    if($('library-due-count'))$('library-due-count').textContent=dueCount;
    if($('library-review-progress'))$('library-review-progress').textContent=dueCount+' due';
  }
  function clearNoteForm(){['library-subject','library-note-title','library-note-body'].forEach(id=>{if($(id))$(id).value='';});}
  function saveNote(){
    const subject=$('library-subject').value.trim()||'General',title=$('library-note-title').value.trim(),body=$('library-note-body').value.trim();
    if(!title||!body){toast('Add a title and some notes first.');return;}
    const existing=$('library-save-note').dataset.edit;
    if(existing){const n=data.notes.find(x=>x.id===existing);if(n)Object.assign(n,{subject,title,body,updatedAt:Date.now()});delete $('library-save-note').dataset.edit;}
    else data.notes.push({id:'n_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),subject,title,body,createdAt:Date.now(),updatedAt:Date.now()});
    if(save()){clearNoteForm();render();toast('Note saved on this device.');}
  }
  function editNote(id){const n=data.notes.find(x=>x.id===id);if(!n)return;$('library-subject').value=n.subject;$('library-note-title').value=n.title;$('library-note-body').value=n.body;$('library-save-note').dataset.edit=id;$('library-save-note').textContent='Update note';$('library-subject').focus();}
  function deleteNote(id){if(!confirm('Delete this saved note? Review cards created from it are not deleted.'))return;data.notes=data.notes.filter(n=>n.id!==id);if(save())render();}
  async function importFile(file){
    if(!file)return;
    if(file.size>300000) {toast('Please import a text file smaller than 300 KB.');return;}
    try{const body=await file.text();if(!body.trim())throw new Error('This file is empty.');$('library-note-title').value=file.name.replace(/\.(txt|md)$/i,'');$('library-subject').value='Imported';$('library-note-body').value=body;toast('File loaded. Review it and save your note.');}
    catch(e){toast(e.message||'Could not read this file.');}
    $('library-import-file').value='';
  }
  function addCard(){
    const subject=$('library-card-subject').value.trim()||'General',q=$('library-card-question').value.trim(),a=$('library-card-answer').value.trim();
    if(!q||!a){toast('Add both a question and an answer.');return;}
    data.cards.push({id:'r_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),subject,q,a,due:today(),interval:0,repetitions:0,ease:2.5,reviews:0,lastReviewed:null});
    if(save()){['library-card-question','library-card-answer'].forEach(id=>$(id).value='');render();toast('Added to your review queue.');}
  }
  function renderReview(){
    due=data.cards.filter(c=>!c.due||c.due<=today()).sort((a,b)=>(a.due||'').localeCompare(b.due||''));
    const el=$('library-review-card'),controls=$('library-review-controls'),grades=$('library-grade-buttons');
    if(!el)return;
    if(!due.length){active=null;el.innerHTML='<p>You are all caught up. Add a card or come back when your next review is due.</p>';controls.hidden=true;return;}
    active=due[0];answerShown=false;el.innerHTML='<span class="library-subject">'+esc(active.subject)+'</span><p class="review-question">'+esc(active.q)+'</p><div id="library-review-answer" class="review-answer" hidden>'+esc(active.a)+'</div>';
    controls.hidden=false;grades.hidden=true;$('library-show-answer').hidden=false;
    $('library-show-answer').onclick=()=>{answerShown=true;$('library-review-answer').hidden=false;$('library-show-answer').hidden=true;grades.hidden=false;};
  }
  function deleteActiveCard(){if(!active)return;if(!confirm('Delete this review card permanently?'))return;data.cards=data.cards.filter(c=>c.id!==active.id);save();render();}\n  function gradeCard(quality){
    if(!active||!answerShown)return;
    const c=data.cards.find(x=>x.id===active.id);if(!c)return;
    const q=Math.max(0,Math.min(5,quality+1));
    if(q<3){c.repetitions=0;c.interval=1;}
    else{if(c.repetitions===0)c.interval=1;else if(c.repetitions===1)c.interval=6;else c.interval=Math.max(1,Math.round(c.interval*c.ease));c.repetitions++;}
    c.ease=Math.max(1.3,c.ease+(0.1-(5-q)*(0.08+(5-q)*0.02)));
    c.reviews=(c.reviews||0)+1;c.lastReviewed=today();
    const next=new Date();next.setDate(next.getDate()+c.interval);c.due=next.getFullYear()+'-'+String(next.getMonth()+1).padStart(2,'0')+'-'+String(next.getDate()).padStart(2,'0');
    save();renderStats();renderReview();
    if(typeof window.addXP==='function'&&quality>=2)window.addXP(quality===4?5:2,true);
  }
  function render(){renderNotes();renderStats();renderReview();}
  function bind(){
    $('library-save-note')?.addEventListener('click',saveNote);
    $('library-import-file')?.addEventListener('change',e=>importFile(e.target.files?.[0]));
    $('library-add-card')?.addEventListener('click',addCard);\n    $('library-delete-review-card')?.addEventListener('click',deleteActiveCard);
    $('library-grade-buttons')?.querySelectorAll('[data-grade]').forEach(b=>b.addEventListener('click',()=>gradeCard(Number(b.dataset.grade))));
  }
  document.addEventListener('DOMContentLoaded',()=>{bind();render();});
  window.SORALibrary={render,addCard,saveNote};
})();
