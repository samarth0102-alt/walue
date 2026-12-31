/* Walue: folders of notes, one sport per folder. */
const SB_URL='https://wdndkcajtaahqiywbxva.supabase.co', SB_KEY='sb_publishable_H2f7abhoQpX8J_Ky_MWdVg_2xObnQ7X';
/* with no internet at all, fail at once instead of retrying for seconds, so the copy on this device shows straight away */
const sb=window.supabase?window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true},global:{fetch:(u,o)=>navigator.onLine||!/\/(rest|storage)\/v1\//.test(String(u))?fetch(u,o):Promise.reject(Object.assign(new Error('Failed to fetch (offline)'),{name:'AbortError'}))}}):null;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const S={user:null,folders:[],tabs:[],pages:[],open:null,tab:null,page:null,editHead:false,editTab:null,sheet:null};
const DEFAULTS=[['Journal','tennis',['Daily','Thoughts']],['Ideas','basketball',['Reel ideas','Projects']],['Reels','tabletennis',['Scripts','Edit notes','Hooks']],
  ['Work','football',['Walue','Dashboard']],['Lists','track',['Watch','Listen','Buy']],['Music','badminton',['Notes']],['Travel','golf',['Plans']]];
let saveT=null,toastT=null;
function toast(m){let t=$('.toast');if(!t){t=document.createElement('div');t.className='toast';document.body.appendChild(t)}t.textContent=m;clearTimeout(toastT);toastT=setTimeout(()=>t.remove(),2200)}
const today=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const fmtD=iso=>{if(!iso)return'';const d=new Date(iso+'T00:00:00');return d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})};
const snip=s=>String(s||'').replace(/\s+/g,' ').trim();
const isDesk=()=>innerWidth>=900;

/* ---------- data ---------- */
async function load(){
  const [f,t,p]=await Promise.all([
    sb.from('walue_folders').select('*').order('position'),
    sb.from('walue_tabs').select('*').order('position'),
    sb.from('walue_pages').select('*').eq('user_id',S.user.id).order('updated_at',{ascending:false})]);
  if(f.error||t.error||p.error)throw (f.error||t.error||p.error);
  S.folders=f.data;S.tabs=t.data;S.pages=p.data;
  if(!S.folders.length)await seed();
}
async function seed(){
  const {data:fs,error}=await sb.from('walue_folders').insert(DEFAULTS.map(([name,sport],i)=>({name,sport,position:i}))).select();
  if(error)throw error;
  const tabRows=[];fs.forEach(f=>{const d=DEFAULTS.find(x=>x[0]===f.name);d[2].forEach((n,i)=>tabRows.push({folder_id:f.id,name:n,position:i}))});
  const {data:ts,error:e2}=await sb.from('walue_tabs').insert(tabRows).select();if(e2)throw e2;
  const j=fs.find(f=>f.name==='Journal'),jt=ts.find(t=>t.folder_id===j.id&&t.position===0);
  const {data:pg}=await sb.from('walue_pages').insert({folder_id:j.id,tab_id:jt.id,title:'Welcome to Walue',body:"Every folder is a different sport. Tap one to open it, add tabs with +, and start a page with New page.\n\nTap the pencil to rename a folder, and tap a tab you're on to rename it.",entry_date:today()}).select();
  S.folders=fs;S.tabs=ts;S.pages=pg||[];
}
const fTabs=id=>S.tabs.filter(t=>t.folder_id===id).sort((a,b)=>a.position-b.position);
const fPages=id=>S.pages.filter(p=>p.folder_id===id);
const folder=id=>S.folders.find(f=>f.id===id);
function recentFolder(){const p=[...S.pages].sort((a,b)=>b.updated_at.localeCompare(a.updated_at))[0];return (p&&folder(p.folder_id))||S.folders[0]}
async function run(q,msg){const r=await q;if(r.error){toast(msg||"Couldn't save. Check your connection.");throw r.error}return r.data}

/* ---------- shell ---------- */
function shell(){
  $('#app').innerHTML=`<div class="logo" id="logo">WALUE</div><div id="stk"></div>
  <div class="stack" id="stack"><div class="tilt" id="tilt"></div></div>
  <button class="fab" data-act="newFolder" aria-label="New folder">+</button>
  <div class="view" id="view"></div>`;
  $('#app').className='is-home';
}
function geo(){
  const W=innerWidth,H=innerHeight,D=isDesk(),pad=D?40:16;
  const logoSize=D?Math.min(W*0.17,230):Math.min(W*0.19,84);
  const logoTop=D?18:Math.max(58,W*0.15);
  const tabH=D?46:40,tabW=D?184:Math.min(130,W*0.33);
  const stW=D?Math.min(780,W*0.58):W-20,stL=(W-stW)/2;
  const stTop=logoTop+logoSize*0.8+tabH;
  return {W,H,D,pad,logoSize,logoTop,tabH,tabW,stW,stL,stTop,barH:D?80:64};
}
function place(){
  const g=geo(),app=$('#app'),open=!!S.open;
  app.style.setProperty('--pad',g.pad+'px');app.style.setProperty('--barH',g.barH+'px');app.style.setProperty('--tabH',g.tabH+'px');
  const lg=$('#logo');
  const small=g.D?30:24;
  lg.style.fontSize=(open?small:g.logoSize)+'px';
  lg.style.top=(open?(g.barH-small)/2:g.logoTop)+'px';
  const st=$('#stack');st.style.left=g.stL+'px';st.style.width=g.stW+'px';st.style.top=g.stTop+'px';
  stickers(g);
  return g;
}
function stickers(g){
  const lw=g.logoSize*4.9,lx=(g.W-lw)/2;let list;
  if(g.D)list=[['cheer',lx-70,10,118,-12],['specs',g.W/2-48,-8,96,6],['smug',lx+lw-56,14,120,10],['curly',g.stL-150,g.stTop+70,112,-8],['cat',g.stL+g.stW+30,g.stTop+40,110,9]];
  else{const s=Math.min(70,g.W*0.17);list=[['cheer',4,Math.max(2,g.logoTop-s+6),s,-12],['specs',g.W/2-s*0.42,Math.max(0,g.logoTop-s*0.85),s*0.84,6],['smug',g.W-s-4,Math.max(2,g.logoTop-s+4),s,11]]}
  $('#stk').innerHTML=list.map(([k,x,y,s,r])=>`<div class="stk" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;rotate:${r}deg">${sticker(k)}</div>`).join('');
}

/* ---------- home: the folder stack ---------- */
function renderHome(){
  const g=place(),rec=recentFolder(),backs=S.folders.filter(f=>f!==rec).sort((a,b)=>a.position-b.position);
  const n=backs.length+1,avail=g.H-g.stTop;
  let front=Math.max(g.D?300:290,avail*0.46),sp=n>1?(avail-front)/(n-1):0;
  sp=Math.max(g.D?40:34,Math.min(g.D?70:62,sp));front=avail-sp*(n-1);
  const xs=i=>Math.round(((i*0.381966)%1)*(g.stW-g.tabW));
  let html=backs.map((f,i)=>{const cnt=fPages(f.id).length;return `<div class="folder back" style="top:${i*sp}px;animation-delay:${i*55}ms">
    <button class="ftab" data-act="open" data-id="${f.id}" style="left:${xs(i)}px;width:${g.tabW}px;background:${SPORT_TINT[f.sport]};color:${inkOn(f.sport)}">${esc(f.name)}</button>
    <button class="fbody" data-act="open" data-id="${f.id}" aria-label="Open ${esc(f.name)}" style="background:${SPORT_TINT[f.sport]}"><span class="cov">${court(f.sport)}</span></button></div>`}).join('');
  if(rec){
    const p=fPages(rec.id).sort((a,b)=>b.updated_at.localeCompare(a.updated_at))[0];
    const paperH=Math.min(g.D?124:142,front*0.38),flapTop=16+paperH-8;
    html+=`<div class="folder front" style="top:${(n-1)*sp}px;animation-delay:${(n-1)*55}ms">
    <button class="ftab" data-act="open" data-id="${rec.id}" style="left:${xs(n-1)}px;width:${g.tabW}px;background:${SPORT_TINT[rec.sport]};color:${inkOn(rec.sport)}">${esc(rec.name)}</button>
    <button class="fbody" data-act="open" data-id="${rec.id}" ${p?`data-page="${p.id}"`:''} aria-label="Open ${esc(rec.name)}" style="background:${SPORT_TINT[rec.sport]}">
      <span class="paper" style="height:${paperH}px">${p?`<span class="d">Last edited · ${fmtD(p.entry_date)}</span><span class="t">${esc(p.title||'Untitled')}</span><span class="b">${esc(snip(p.body))}</span>`:`<span class="d">Nothing here yet</span><span class="t">Start writing</span>`}</span>
      <span class="flap" style="top:${flapTop}px;background:${SPORT_TINT[rec.sport]}"><span class="cov" style="position:absolute;left:0;right:0;top:7px;bottom:0">${court(rec.sport)}</span></span>
    </button></div>`;
  }
  $('#tilt').innerHTML=html;
}

/* ---------- opened folder ---------- */
function openFolder(id,pageId){
  const f=folder(id);if(!f)return;
  const el=document.querySelector(`.folder [data-id="${id}"]`);
  if(el){el.closest('.folder').classList.add('pull')}
  setTimeout(()=>{
    S.open=id;S.enter=true;const ts=fTabs(id);
    const pg=pageId&&S.pages.find(p=>p.id===pageId);
    S.tab=pg?pg.tab_id||ts[0]?.id:ts[0]?.id;S.page=pg?pg.id:null;S.editHead=false;S.editTab=null;
    if(history.state?.walue!==id)history.pushState({walue:id},'');
    $('#app').className='is-open';place();renderView();
  },el?170:0);
}
function closeFolder(fromPop){
  flush();
  if(!fromPop&&history.state?.walue)history.back();
  S.open=null;S.page=null;S.editTab=null;S.editHead=false;
  $('#app').className='is-home';renderHome();
  setTimeout(()=>{if(!S.open)$('#view').innerHTML=''},800);
}
addEventListener('popstate',()=>{if(S.open&&!(history.state&&history.state.walue===S.open))closeFolder(true)});

function renderView(){
  const f=folder(S.open);if(!f)return;const g=geo();
  const v=$('#view'),acc=SPORT_ACCENT[f.sport];
  v.style.setProperty('--acc',acc);v.style.setProperty('--gap',(g.D?70:120)+'px');
  v.style.setProperty('--nameSize',(g.D?30:22)+'px');
  v.style.setProperty('--rowCols',g.D?'220px minmax(0,1fr) 110px':'minmax(0,1fr)');
  v.style.setProperty('--snip',g.D?'nowrap':'normal');v.style.setProperty('--dAlign',g.D?'right':'left');
  const keepScroll=v.querySelector('.scroll')?.scrollTop||0;
  const enter=S.enter;S.enter=false;
  v.innerHTML=`<div class="bg">${court(f.sport,innerWidth<innerHeight?'portrait':'')}</div><div class="bar"></div>
  <button class="back" data-act="close"><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>Folders</button>
  <div class="scroll"><div class="card ${enter?'enter':''}">${head(f)}${tabsBar(f)}${S.page?editor():list(f)}</div></div>`;
  v.querySelector('.scroll').scrollTop=keepScroll;
  if(S.editHead){const i=v.querySelector('.head input');i.focus();i.select()}
  if(S.editTab){const i=v.querySelector('.tabedit input');if(i){i.focus();i.select()}}
  if(S.page)autosize();
}
function head(f){
  return `<div class="head">${S.editHead?`<input value="${esc(f.name)}" data-in="fname" aria-label="Folder name" maxlength="40">`:`<h1>${esc(f.name)}</h1>`}
  <button class="ib" data-act="rename" aria-label="${S.editHead?'Done':'Rename folder'}">${S.editHead?'<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10" fill="none" stroke="#3B1219" stroke-width="2.4" stroke-linecap="round"/></svg>':'<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4" fill="none" stroke="#3B1219" stroke-width="2" stroke-linejoin="round"/></svg>'}</button>
  <button class="ib" data-act="court" aria-label="Change court"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="1.5" fill="none" stroke="#3B1219" stroke-width="2"/><path d="M12 5v14M3 12h4M17 12h4" stroke="#3B1219" stroke-width="2"/></svg></button></div>`;
}
function tabsBar(f){
  const ts=fTabs(f.id),pc=id=>S.pages.filter(p=>p.tab_id===id).length;
  return `<div class="tabs" role="tablist">${ts.map(t=>S.editTab===t.id?`<span class="tabedit"><input value="${esc(t.name)}" data-in="tname" data-id="${t.id}" aria-label="Tab name" maxlength="30"><button data-act="delTab" data-id="${t.id}" aria-label="Delete tab" title="Delete tab">×</button></span>`:
    `<button class="tb ${t.id===S.tab?'on':''}" role="tab" aria-selected="${t.id===S.tab}" data-act="tab" data-id="${t.id}"><span class="dot"></span>${esc(t.name)}<span class="n">${pc(t.id)}</span></button>`).join('')}
  <button class="addtab" data-act="addTab" aria-label="New tab">+</button></div>`;
}
function list(f){
  const rows=S.pages.filter(p=>p.folder_id===f.id&&(p.tab_id===S.tab||(!p.tab_id&&S.tab===fTabs(f.id)[0]?.id))).sort((a,b)=>(b.entry_date+b.updated_at).localeCompare(a.entry_date+a.updated_at));
  return `<div class="tools"><span class="hint">${fTabs(f.id).length>0?'Tap the tab you are on to rename it':''}</span><button class="btn" data-act="newPage">+ New page</button></div>
  <div class="rows">${rows.length?rows.map((p,i)=>`<button class="row" data-act="page" data-id="${p.id}" style="animation-delay:${i*35}ms"><span class="t">${esc(p.title||'Untitled')}</span><span class="s">${esc(snip(p.body).slice(0,180))||'Empty page'}</span><span class="d">${fmtD(p.entry_date)}</span></button>`).join(''):`<div class="empty">No pages in this tab yet. Tap New page to start one.</div>`}</div>`;
}
function editor(){
  const p=S.pages.find(x=>x.id===S.page);if(!p)return '';const ts=fTabs(S.open);
  return `<div class="editor"><div class="edtop"><button class="lnk" data-act="list">‹ All pages</button><span class="status" id="status">Saved</span></div>
  <input class="ttl" data-in="title" value="${esc(p.title)}" placeholder="Title" aria-label="Page title">
  <div class="meta"><input type="date" data-in="date" value="${esc(p.entry_date)}" aria-label="Date">
  <select data-in="tab" aria-label="Tab">${ts.map(t=>`<option value="${t.id}" ${t.id===p.tab_id?'selected':''}>${esc(t.name)}</option>`).join('')}</select>
  <button class="del" data-act="delPage">${S.delArm===p.id?'Tap again to delete':'Delete page'}</button></div>
  <textarea class="bodyta" data-in="body" placeholder="Start writing…" aria-label="Page text">${esc(p.body)}</textarea></div>`;
}
function autosize(){const t=$('.bodyta');if(t){t.style.height='auto';t.style.height=Math.max(t.scrollHeight,innerHeight*0.46)+'px'}}

/* ---------- sheet: new folder / change court ---------- */
function renderSheet(){
  const old=$('.scrim');if(old)old.remove();if(!S.sheet)return;
  const sh=S.sheet,isNew=sh.mode==='new';
  const d=document.createElement('div');d.className='scrim';d.dataset.act='scrim';
  d.innerHTML=`<div class="sheet" role="dialog" aria-label="${isNew?'New folder':'Change court'}"><h2>${isNew?'New folder':'Pick a court'}</h2>
  ${isNew?`<label for="nf">Name</label><input id="nf" class="txt" data-in="sname" value="${esc(sh.name)}" placeholder="e.g. Gym, Uni, Recipes" maxlength="40">`:''}
  <label>Court</label><div class="picks">${SPORTS.map(s=>`<button class="pick ${s===sh.sport?'on':''}" data-act="pickSport" data-s="${s}" aria-label="${SPORT_LABEL[s]}">${court(s)}<span>${SPORT_LABEL[s]}</span></button>`).join('')}</div>
  <div class="acts">${isNew?'<span></span>':`<button class="del" data-act="delFolder">${sh.delArm?'Tap again: deletes the folder and its pages':'Delete folder'}</button>`}
  <span style="display:flex;gap:8px"><button class="btn ghost" data-act="sheetClose">Cancel</button><button class="btn" data-act="sheetSave">${isNew?'Create':'Done'}</button></span></div></div>`;
  $('#app').appendChild(d);
  if(isNew)setTimeout(()=>$('#nf')?.focus(),60);
}

/* ---------- saving ---------- */
function queueSave(){const s=$('#status');if(s)s.textContent='Saving…';clearTimeout(saveT);saveT=setTimeout(flush,700)}
async function flush(){
  clearTimeout(saveT);saveT=null;const p=S.pages.find(x=>x.id===S.dirty);if(!p)return;S.dirty=null;
  const r=await sb.from('walue_pages').update({title:p.title,body:p.body,entry_date:p.entry_date,tab_id:p.tab_id,updated_at:p.updated_at}).eq('id',p.id);
  const s=$('#status');if(s)s.textContent=r.error?'Not saved, retrying…':'Saved';
  if(r.error){S.dirty=p.id;saveT=setTimeout(flush,3000)}
}
addEventListener('beforeunload',()=>{if(S.dirty)flush()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.dirty)flush()});

/* ---------- events ---------- */
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,id=b.dataset.id;
  if(a==='scrim'&&e.target!==b)return;
  try{
  if(a==='open')openFolder(id,b.dataset.page);
  else if(a==='close')closeFolder();
  else if(a==='tab'){if(id===S.tab){S.editTab=id}else{S.tab=id;S.page=null;S.editTab=null}renderView()}
  else if(a==='addTab'){const ts=fTabs(S.open);const [t]=await run(sb.from('walue_tabs').insert({folder_id:S.open,name:'New tab',position:ts.length}).select());S.tabs.push(t);S.tab=t.id;S.page=null;S.editTab=t.id;renderView()}
  else if(a==='delTab'){const ts=fTabs(S.open);if(ts.length<2){toast('A folder needs at least one tab');return}
    const first=ts.find(t=>t.id!==id);await run(sb.from('walue_pages').update({tab_id:first.id}).eq('tab_id',id));await run(sb.from('walue_tabs').delete().eq('id',id));
    S.pages.forEach(p=>{if(p.tab_id===id)p.tab_id=first.id});S.tabs=S.tabs.filter(t=>t.id!==id);S.tab=first.id;S.editTab=null;renderView();toast('Tab deleted, its pages moved to '+first.name)}
  else if(a==='rename'){if(S.editHead){await saveFolderName()}else{S.editHead=true;renderView()}}
  else if(a==='court'){const f=folder(S.open);S.sheet={mode:'court',sport:f.sport};renderSheet()}
  else if(a==='newFolder'){S.sheet={mode:'new',name:'',sport:SPORTS[S.folders.length%SPORTS.length]};renderSheet()}
  else if(a==='pickSport'){S.sheet.sport=b.dataset.s;const nm=$('#nf')?.value;if(nm!=null)S.sheet.name=nm;renderSheet()}
  else if(a==='sheetClose'||(a==='scrim'&&e.target===b)){S.sheet=null;renderSheet()}
  else if(a==='sheetSave'){await sheetSave()}
  else if(a==='delFolder'){if(!S.sheet.delArm){S.sheet.delArm=true;renderSheet();return}
    const fid=S.open;await run(sb.from('walue_folders').delete().eq('id',fid));S.folders=S.folders.filter(f=>f.id!==fid);S.tabs=S.tabs.filter(t=>t.folder_id!==fid);S.pages=S.pages.filter(p=>p.folder_id!==fid);S.sheet=null;renderSheet();closeFolder();toast('Folder deleted')}
  else if(a==='newPage'){const [p]=await run(sb.from('walue_pages').insert({folder_id:S.open,tab_id:S.tab,title:'',body:'',entry_date:today()}).select());S.pages.unshift(p);S.page=p.id;renderView();setTimeout(()=>$('.ttl')?.focus(),50)}
  else if(a==='page'){S.page=id;S.delArm=null;renderView()}
  else if(a==='list'){await flush();S.page=null;S.delArm=null;renderView()}
  else if(a==='delPage'){const p=S.pages.find(x=>x.id===S.page);if(S.delArm!==p.id){S.delArm=p.id;renderView();return}
    S.dirty=null;await run(sb.from('walue_pages').delete().eq('id',p.id));S.pages=S.pages.filter(x=>x.id!==p.id);S.page=null;S.delArm=null;renderView();toast('Page deleted')}
  }catch(err){console.error(err)}
});
async function saveFolderName(){
  const i=$('.head input'),f=folder(S.open);const v=(i?.value||'').trim();S.editHead=false;
  if(v&&v!==f.name){f.name=v;await run(sb.from('walue_folders').update({name:v,updated_at:new Date().toISOString()}).eq('id',f.id))}
  renderView();
}
async function saveTabName(inp){
  const t=S.tabs.find(x=>x.id===inp.dataset.id);const v=inp.value.trim();S.editTab=null;
  if(t&&v&&v!==t.name){t.name=v;await run(sb.from('walue_tabs').update({name:v}).eq('id',t.id))}
  renderView();
}
async function sheetSave(){
  const sh=S.sheet;
  if(sh.mode==='new'){const name=($('#nf')?.value||'').trim()||'Untitled';
    const [f]=await run(sb.from('walue_folders').insert({name,sport:sh.sport,position:S.folders.length}).select());
    const [t]=await run(sb.from('walue_tabs').insert({folder_id:f.id,name:'Notes',position:0}).select());
    S.folders.push(f);S.tabs.push(t);S.sheet=null;renderSheet();renderHome();setTimeout(()=>openFolder(f.id),350)}
  else{const f=folder(S.open);if(sh.sport!==f.sport){f.sport=sh.sport;await run(sb.from('walue_folders').update({sport:sh.sport}).eq('id',f.id))}S.sheet=null;renderSheet();renderView()}
}
document.addEventListener('keydown',e=>{
  const i=e.target.closest?.('[data-in]');if(!i)return;
  if(e.key==='Enter'&&i.dataset.in==='fname'){e.preventDefault();saveFolderName()}
  if(e.key==='Enter'&&i.dataset.in==='tname'){e.preventDefault();i.blur()}
  if(e.key==='Enter'&&i.dataset.in==='sname'){e.preventDefault();sheetSave()}
  if(e.key==='Enter'&&i.dataset.in==='title'){e.preventDefault();$('.bodyta')?.focus()}
  if(e.key==='Escape'&&S.sheet){S.sheet=null;renderSheet()}
});
document.addEventListener('focusout',e=>{const i=e.target;if(i.dataset?.in==='tname'&&S.editTab)saveTabName(i);if(i.dataset?.in==='fname'&&S.editHead)setTimeout(()=>{if(S.editHead&&document.activeElement?.dataset?.act!=='rename')saveFolderName()},120)});
document.addEventListener('input',e=>{
  const i=e.target,k=i.dataset?.in;if(!k)return;const p=S.pages.find(x=>x.id===S.page);
  if(['title','body','date','tab'].includes(k)&&p){
    if(k==='title')p.title=i.value;if(k==='body'){p.body=i.value;autosize()}if(k==='date'&&i.value)p.entry_date=i.value;if(k==='tab')p.tab_id=i.value;
    p.updated_at=new Date().toISOString();S.dirty=p.id;queueSave();
  }
});
document.addEventListener('change',e=>{if(e.target.dataset?.in==='tab'){flush().then(()=>{S.tab=e.target.value;renderView()})}});
let rT;addEventListener('resize',()=>{clearTimeout(rT);rT=setTimeout(()=>{if(!S.user)return;place();if(S.open)renderView();else renderHome()},150)});

/* ---------- auth + boot ---------- */
function renderAuth(mode){
  $('#app').className='';
  $('#app').innerHTML=`<div class="auth"><div class="box"><div class="big">WALUE</div><p>Your notes, one sport per folder.</p>
  <form id="af"><input class="txt" style="height:48px;border:1.5px solid var(--line);border-radius:12px;padding:0 14px;font-size:16px" name="email" type="email" autocomplete="email" placeholder="Email" required aria-label="Email">
  <input class="txt" style="height:48px;border:1.5px solid var(--line);border-radius:12px;padding:0 14px;font-size:16px" name="password" type="password" autocomplete="${mode==='up'?'new-password':'current-password'}" placeholder="Password" required minlength="6" aria-label="Password">
  <div class="err" id="aerr"></div><button class="btn" type="submit" style="height:48px">${mode==='up'?'Create account':'Sign in'}</button>
  <button class="lnk" type="button" data-auth="${mode==='up'?'in':'up'}" style="text-align:center">${mode==='up'?'Have an account? Sign in':'New here? Create an account'}</button></form>
  <p style="font-size:12px">Same account as your reels dashboard works here too.</p></div></div>`;
  $('[data-auth]').onclick=ev=>renderAuth(ev.target.dataset.auth);
  $('#af').onsubmit=async ev=>{ev.preventDefault();const fd=new FormData(ev.target),err=$('#aerr');err.textContent='';
    const cred={email:fd.get('email'),password:fd.get('password')};
    const r=mode==='up'?await sb.auth.signUp(cred):await sb.auth.signInWithPassword(cred);
    if(r.error){err.textContent=r.error.message;return}
    if(mode==='up'&&!r.data.session){err.textContent='Check your email to confirm, then sign in.';return}
    start(r.data.session.user)};
}
async function start(user){
  S.user=user;$('#app').innerHTML='<div class="splash">WALUE</div>';
  try{await load()}catch(e){console.error(e);$('#app').innerHTML='<div class="splash" style="font:500 15px Space Grotesk;padding:20px;text-align:center">Couldn’t load your folders. Check your connection and reopen.</div>';return}
  shell();renderHome();
  if(document.fonts)document.fonts.ready.then(()=>{if(!S.open)place()});
}
async function boot(){
  if(!sb){$('#app').innerHTML='<div class="splash">Offline</div>';return}
  const {data}=await sb.auth.getSession();
  if(data.session)start(data.session.user);else renderAuth('in');
}
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
/* start once every part of Walue has loaded, so each one can hook in first */
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
