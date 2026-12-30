/* Lock folders and pages behind a PIN. Locked pages are encrypted on this device with a key only your PIN can open,
   so the server, Claude and ChatGPT only ever hold scrambled text. */
(function(){
const LOCK='<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
const OPEN='<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 6.6-1.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
let unlocked=false,lastActive=0,hiddenAt=0,hasPin=null;const stash=new Map();
const isLk=p=>!!(p&&(p.locked||(folder(p.folder_id)||{}).locked));
const own=p=>!p.user_id||!S.user||p.user_id===S.user.id;
/* made-up words for blurred previews, so no real text is ever on the page */
const FW='the and notes today about with from some little thing more what just still into over then plan class idea list later about never write maybe'.split(' ');
function fake(seed,n){let h=0;for(const c of String(seed))h=(h*31+c.charCodeAt(0))>>>0;const o=[];for(let i=0;i<n;i++){h=(h*1103515245+12345)>>>0;o.push(FW[h%FW.length])}const t=o.join(' ');return t[0].toUpperCase()+t.slice(1)}
const anyLocked=()=>S.folders.some(f=>f.locked)||S.pages.some(p=>p.locked||p._lk||p.enc);

/* ---------- the key: made from your PIN on this device, never sent anywhere ---------- */
const te=new TextEncoder(),td=new TextDecoder();
const b64=u=>{u=new Uint8Array(u);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)};
const ub64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rand=n=>crypto.getRandomValues(new Uint8Array(n));
const ITER=310000;
let KEY=null,RAW=null,KID='';
async function kek(pin,salt,iter){const base=await crypto.subtle.importKey('raw',te.encode(pin),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:ub64(salt),iterations:iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function wrapRaw(pin,raw){const salt=b64(rand(16)),K=await kek(pin,salt,ITER),iv=rand(12);
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},K,raw));const all=new Uint8Array(12+ct.length);all.set(iv);all.set(ct,12);return {wrap:b64(all),salt,iter:ITER}}
async function useRaw(raw,id){RAW=new Uint8Array(raw);KID=id;KEY=await crypto.subtle.importKey('raw',RAW,'AES-GCM',false,['encrypt','decrypt'])}
async function unwrap(pin,k){const K=await kek(pin,k.salt,k.iter),all=ub64(k.wrap);const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:all.slice(0,12)},K,all.slice(12));await useRaw(raw,k.id)}
function forget(){KEY=null;RAW=null;KID=''}
async function seal(p){if(!KEY)throw new Error('locked');const iv=rand(12);
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},KEY,te.encode(JSON.stringify({t:p.title||'',b:p.body||''})));
  return {title:'',body:'',enc:{v:1,k:KID,iv:b64(iv),ct:b64(ct)}}}
async function openRow(row){const e=row.enc;if(!e)return row;
  if(!KEY||e.k!==KID){row._lost=!!KEY&&e.k!==KID;row.title=row._lost?'Locked with an old PIN':'';row.body='';return row}
  try{const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(e.iv)},KEY,ub64(e.ct));const o=JSON.parse(td.decode(pt));row.title=o.t||'';row.body=o.b||'';delete row._lost}
  catch(err){row._lost=true;row.title='Can\u2019t be opened';row.body='';(window.walueReport||(()=>{}))('decrypt',err)}
  return row}
/* the right PIN gives back the wrapped key; the first time, make one */
async function unlockWith(pin){
  const r=await sb.rpc('walue_check_pin',{p_pin:pin});if(r.error)return {err:r.error};const j=r.data||{};if(!j.ok)return j;
  try{if(j.key)await unwrap(pin,j.key);
    else{const raw=rand(32),id=b64(rand(9)).replace(/[^A-Za-z0-9]/g,'').slice(0,10)||'k1',w=await wrapRaw(pin,raw);
      const s=await sb.rpc('walue_set_key',{p_pin:pin,p_wrap:w.wrap,p_salt:w.salt,p_id:id,p_iter:w.iter});if(s.error)return {err:s.error};
      if(s.data&&s.data.exists)await unwrap(pin,s.data.key);else await useRaw(raw,id)}}
  catch(e){(window.walueReport||(()=>{}))('unwrap',e);return {err:e}}
  return {ok:true}}

/* keep locked text out of the app (lists, search, previews) until the PIN is entered */
function hide(){if(unlocked)return;S.pages.forEach(p=>{if(!own(p))return;
  if(p.enc){p.title='';p.body='';p._lk=1;return}
  if(isLk(p)&&!p._lk){stash.set(p.id,{title:p.title,body:p.body});p.title='';p.body='';p._lk=1}})}
async function reveal(){for(const p of S.pages){if(!own(p))continue;
  if(p.enc){await openRow(p);delete p._lk;continue}
  if(p._lk){const s=stash.get(p.id);if(s){p.title=s.title;p.body=s.body}delete p._lk}}stash.clear()}
/* pages locked before encryption existed get encrypted the first time you unlock */
async function migrate(){if(!KEY)return;let n=0;
  for(const p of S.pages){if(!own(p)||p._new||!isLk(p))continue;
    if(p.enc&&p.enc.k===KID&&!p.claude_ok)continue;if(p._lost)continue;
    const f=Object.assign({entry_date:p.entry_date,tab_id:p.tab_id,updated_at:p.updated_at,claude_ok:false},await seal(p));
    const r=await walueSendRow(p,f);if(r==='ok'){p.enc=f.enc;p.claude_ok=false;n++}}
  return n}
async function unseal(pages){for(const p of pages){if(!p.enc||p._lost)continue;
  const r=await walueSendRow(p,{title:p.title,body:p.body,enc:null,entry_date:p.entry_date,tab_id:p.tab_id,updated_at:p.updated_at});if(r==='ok')p.enc=null}}
async function relock(){if(!unlocked)return;try{if(S.dirty)await flush()}catch(e){}
  unlocked=false;forget();hide();const p=S.pages.find(x=>x.id===S.page);
  if(S.open&&folder(S.open)?.locked){closeFolder();return}
  if(p&&p._lk){S.page=null}
  if(S.open)renderView();else renderHome()}
async function pinStatus(){if(hasPin===null){const r=await sb.rpc('walue_pin_status');hasPin=!!(r.data&&r.data.has_pin)}return hasPin}

const _load=load;load=async function(){const r=await _load.apply(this,arguments);hide();return r};
const _rh=renderHome;renderHome=function(){hide();_rh.apply(this,arguments);decorateHome()};
const _rv=renderView;renderView=function(){hide();_rv.apply(this,arguments);decorateFolder()};
/* auto-lock: 1 minute in the background, or 10 minutes after unlocking */
document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else if(unlocked&&hiddenAt&&Date.now()-hiddenAt>60000)relock()});
setInterval(()=>{if(unlocked&&Date.now()-lastActive>600000)relock()},30000);
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>{if(unlocked)lastActive=Date.now()},{passive:true}));

/* locked folder / page screens */
const lockScreen=(what,name)=>`<div class="lockscr"><div class="lk-ic">${LOCK}</div><b>${esc(name)} is locked</b><span>Enter your PIN to open this ${what}.</span><button class="btn" data-act2="unlockNow">Unlock</button></div>`;
const lostScreen=()=>`<div class="lockscr"><div class="lk-ic">${LOCK}</div><b>This page can\u2019t be opened</b><span>It was locked with a PIN that was reset, so its words stay scrambled. Walue can\u2019t recover them.</span><button class="btn ghost" data-act="delPage">${S.delArm===S.page?'Tap again to delete':'Delete it'}</button></div>`;
const _list=list;list=function(f){if(f.locked&&!unlocked)return lockScreen('folder',f.name);
  return _list(f).replace(/<button class="row" data-act="page" data-id="([^"]+)"([^>]*)>([\s\S]*?)<\/button>/g,(m,id,rest,inner)=>{const p=S.pages.find(x=>x.id===id);if(!p||!p._lk)return m;
    const dt=(inner.match(/<span class="d">[\s\S]*?<\/span>/)||[''])[0];
    return `<button class="row lkrow" data-act="page" data-id="${id}"${rest} aria-label="Locked page. Enter your PIN to read it"><span class="t"><i class="lkic">${LOCK}</i><span class="lkb" aria-hidden="true">${fake(id,3)}</span></span><span class="s lkb" aria-hidden="true">${fake(id+'s',9)}</span>${dt}</button>`})};
const _tbar=tabsBar;tabsBar=function(f){return f.locked&&!unlocked?'':_tbar(f)};
const _ed=editor;editor=function(){const p=S.pages.find(x=>x.id===S.page);
  if(p&&p._lk)return `<div class="editor"><div class="edtop"><button class="lnk" data-act="list">\u2039 All pages</button></div>${lockScreen('page','This page')}</div>`;
  if(p&&p._lost)return `<div class="editor"><div class="edtop"><button class="lnk" data-act="list">\u2039 All pages</button></div>${lostScreen()}</div>`;
  const h=_ed();if(!p)return h;
  const b=`<button class="btn ghost sm lk-btn${p.locked?' on':''}" data-act2="lockpage" title="${p.locked?'Locked':'Lock this page'}" aria-label="${p.locked?'Page is locked. Change lock':'Lock this page'}">${p.locked?LOCK:OPEN}<span>${p.locked?'Locked':'Lock'}</span></button>`;
  return h.replace('<span class="status" id="status">',b+'<span class="status" id="status">')};

/* opening a locked folder asks for the PIN first */
const _open=openFolder;openFolder=function(id,pageId){const f=folder(id);if(f&&f.locked&&!unlocked){ask(()=>_open(id,pageId),f.name);return}return _open(id,pageId)};
window.addEventListener('click',e=>{
  const row=e.target.closest('[data-act="page"]');
  if(row){const p=S.pages.find(x=>x.id===row.dataset.id);if(p&&p._lk){e.preventDefault();e.stopImmediatePropagation();ask(()=>{S.page=p.id;S.mode='view';renderView()},p.locked?'This page':folder(p.folder_id).name)}return}
  const a=e.target.closest('[data-act2]');if(!a)return;const k=a.dataset.act2;
  if(k==='unlockNow'){e.preventDefault();e.stopImmediatePropagation();ask(()=>{S.open?renderView():renderHome()});return}
  if(k==='flock'){e.preventDefault();e.stopImmediatePropagation();lockSheet('folder',folder(a.dataset.id));return}
  if(k==='flockhead'){e.preventDefault();e.stopImmediatePropagation();lockSheet('folder',folder(S.open));return}
  if(k==='lockpage'){e.preventDefault();e.stopImmediatePropagation();lockSheet('page',S.pages.find(x=>x.id===S.page));return}
},true);

/* home: a lock on each folder's name tab (shows on hover on a laptop, always faint on phones) */
function decorateHome(){document.querySelectorAll('#app .folder .ftab').forEach(t=>{const f=folder(t.dataset.id);if(!f)return;const fo=t.closest('.folder');
  fo.classList.toggle('is-locked',!!f.locked);
  if(f.locked&&!t.querySelector('.ftlk'))t.insertAdjacentHTML('afterbegin',`<span class="ftlk" aria-hidden="true">${LOCK}</span>`);
  if(!fo.querySelector('.flock')){const b=document.createElement('button');b.className='flock'+(f.locked?' on':'');b.dataset.act2='flock';b.dataset.id=f.id;
    b.setAttribute('aria-label',f.locked?`${f.name} is locked. Change lock`:`Lock ${f.name}`);b.title=f.locked?'Locked':'Lock folder';b.innerHTML=f.locked?LOCK:OPEN;
    b.style.left=(t.offsetLeft+t.offsetWidth-34)+'px';b.style.top=(t.offsetTop+(t.offsetHeight-26)/2)+'px';fo.appendChild(b)}
  if(f.locked&&!unlocked){const paper=fo.querySelector('.paper');if(paper&&!paper.classList.contains('lkp')){const d=paper.querySelector('.d');paper.classList.add('lkp');
    paper.innerHTML=`${d?d.outerHTML:''}<span class="lkblur" aria-hidden="true"><span class="t">${fake(f.id,3)}</span><span class="b">${fake(f.id+'b',22)}</span></span><span class="lkbadge">${LOCK} Locked</span>`}}})}
/* folder header: lock button next to the bin */
function decorateFolder(){const h=document.querySelector('#view .head');const f=folder(S.open);if(!h||!f||h.querySelector('[data-act2="flockhead"]'))return;
  const b=document.createElement('button');b.className='ib'+(f.locked?' lk-on':'');b.dataset.act2='flockhead';b.title=f.locked?'Folder is locked':'Lock folder';
  b.setAttribute('aria-label',f.locked?'Folder is locked. Change lock':'Lock this folder');b.innerHTML=f.locked?LOCK:OPEN;h.appendChild(b)}

/* ---------- sheets ---------- */
function sheet(html){document.querySelectorAll('#lksheet').forEach(x=>x.remove());const d=document.createElement('div');d.className='scrim';d.id='lksheet';
  d.innerHTML=`<div class="sheet" role="dialog">${html}</div>`;$('#app').appendChild(d);d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-x]'))d.remove()});
  setTimeout(()=>{const i=d.querySelector('input');if(i)i.focus()},60);return d}
const field=(id,label,ph)=>`<label for="${id}">${label}</label><input class="txt" id="${id}" type="password" autocomplete="off" inputmode="text" maxlength="64" placeholder="${ph||''}">`;
const errBox='<div class="err" id="lkE" style="color:#A3332A;font-size:13px;min-height:18px;margin-top:8px"></div>';
const fmtWait=s=>s<90?`${s} seconds`:`${Math.ceil(s/60)} minutes`;
const why=j=>j.err?(walueIsNet(j.err)?'You\u2019re offline. Unlocking needs the internet.':'Couldn\u2019t check the PIN. Try again.'):j.wait?`Too many wrong tries. Try again in ${fmtWait(j.wait)}.`:`Wrong PIN.${j.left!=null&&j.left<=3?` ${j.left} tr${j.left===1?'y':'ies'} left before a short wait.`:''}`;
async function opened(cb){unlocked=true;lastActive=Date.now();await reveal();const n=await migrate();if(n)toast(`Encrypted ${n} locked page${n>1?'s':''}`);if(cb)cb()}

/* ask for the PIN, then run cb */
async function ask(cb,name){
  if(unlocked){cb();return}
  if(!(await pinStatus())){unlocked=true;await reveal();cb();return}
  const d=sheet(`<h2>${LOCK} Enter your PIN</h2><p class="cl-p">${name?`<b>${esc(name)}</b> is locked.`:'This is locked.'} Your PIN unlocks everything locked for the next 10 minutes.</p>
    ${field('lkP','PIN')}${errBox}<button class="lnk" id="lkF" style="margin-top:4px">Forgot PIN?</button>
    <div class="acts"><button class="btn ghost" data-x>Cancel</button><button class="btn" id="lkGo">Unlock</button></div>`);
  const go=async()=>{const pin=$('#lkP').value,E=$('#lkE'),b=$('#lkGo');if(!pin){E.textContent='Type your PIN';return}b.disabled=true;b.textContent='Unlocking\u2026';
    const j=await unlockWith(pin);b.disabled=false;b.textContent='Unlock';
    if(j.ok){d.remove();await opened(cb);return}
    $('#lkP').value='';E.textContent=why(j)};
  $('#lkGo').onclick=go;$('#lkP').addEventListener('keydown',e=>{if(e.key==='Enter')go()});
  $('#lkF').onclick=()=>forgot(cb);
}

/* forgot PIN: confirm the account password, then pick a new PIN. Pages encrypted with the old one stay scrambled. */
function forgot(cb){
  const d=sheet(`<h2>Reset your PIN</h2><p class="cl-p">Confirm your Walue account password for <b>${esc(S.user?.email||'')}</b>, then choose a new PIN.</p>
    <p class="cl-p lk-warn">Locked pages are encrypted with your old PIN. A new PIN can\u2019t open them, so they\u2019ll stay locked for good. Only reset if you can\u2019t remember it.</p>
    <label for="lkA">Account password</label><input class="txt" id="lkA" type="password" autocomplete="current-password">
    ${field('lkN','New PIN','At least 4 characters')}${field('lkN2','Type the new PIN again')}${errBox}
    <div class="acts"><button class="btn ghost" data-x>Cancel</button><button class="btn" id="lkGo">Reset PIN</button></div>`);
  $('#lkGo').onclick=async()=>{const pw=$('#lkA').value,a=$('#lkN').value,b2=$('#lkN2').value,E=$('#lkE'),b=$('#lkGo');
    if(a.length<4){E.textContent='Use at least 4 characters';return}if(a!==b2){E.textContent="The two PINs don't match";return}
    b.disabled=true;const s=await sb.auth.signInWithPassword({email:S.user.email,password:pw});
    if(s.error){b.disabled=false;E.textContent='That password is wrong';return}
    const r=await sb.rpc('walue_reset_pin',{p_new:a});if(r.error){b.disabled=false;E.textContent=r.error.message;return}
    const j=await unlockWith(a);b.disabled=false;if(!j.ok){E.textContent=why(j);return}
    hasPin=true;d.remove();toast('PIN reset');await opened(cb)};
}

/* lock / unlock settings for one folder or page */
async function lockSheet(kind,item){if(!item)return;const name=kind==='folder'?item.name:(item.title||'This page');const pinSet=await pinStatus();
  const needPin=!pinSet?'new':(!unlocked||!KEY?'enter':null);
  const pinFields=needPin==='new'?`<p class="cl-p lk-note">First, choose a PIN. You'll use it to open anything you lock. A longer PIN keeps it safer.</p>${field('lkN','New PIN','At least 4 characters')}${field('lkN2','Type it again')}`
    :needPin==='enter'?field('lkP','Your PIN'):'';
  const note=`<p class="cl-p lk-enc">${LOCK} Locked pages are encrypted on your device with your PIN. Claude, ChatGPT and Walue\u2019s server only ever see scrambled text. If you forget the PIN, they can\u2019t be recovered.</p>`;
  const d=sheet(item.locked
    ?`<h2>${LOCK} \u201c${esc(name)}\u201d is locked</h2><p class="cl-p">Opening it needs your PIN.</p>${note}${pinFields}${errBox}
      <div class="lk-acts"><button class="btn ghost" id="lkOff">Remove lock</button></div><div class="acts"><span></span><button class="btn ghost" data-x>Close</button></div>`
    :`<h2>Lock \u201c${esc(name)}\u201d?</h2><p class="cl-p">${kind==='folder'?'Every page in this folder':'This page'} will need your PIN to open, and won't show in previews, search or sharing until you unlock.</p>${note}${pinFields}${errBox}
      <div class="acts"><button class="btn ghost" data-x>Cancel</button><button class="btn" id="lkSave">${LOCK} Lock</button></div>`);
  const E=()=>$('#lkE');
  const auth=async()=>{if(needPin==='new'){const a=$('#lkN').value,b=$('#lkN2').value;if(a.length<4){E().textContent='Use at least 4 characters';return false}if(a!==b){E().textContent="The two PINs don't match";return false}
      const r=await sb.rpc('walue_set_pin',{p_new:a});if(r.error){E().textContent=r.error.message;return false}hasPin=true;
      const j=await unlockWith(a);if(!j.ok){E().textContent=why(j);return false}unlocked=true;lastActive=Date.now();return true}
    if(needPin==='enter'){const j=await unlockWith($('#lkP').value);if(!j.ok){E().textContent=why(j);return false}unlocked=true;lastActive=Date.now();await reveal();return true}
    return true};
  const affected=()=>kind==='folder'?S.pages.filter(p=>own(p)&&p.folder_id===item.id):[item];
  const save=async(patch,msg)=>{const btns=d.querySelectorAll('button');btns.forEach(b=>b.disabled=true);
    try{if(!navigator.onLine){E().textContent='You\u2019re offline. Locking needs the internet.';btns.forEach(b=>b.disabled=false);return}
      if(!(await auth())){btns.forEach(b=>b.disabled=false);return}
      if(S.dirty)await flush();
      await run(sb.from(kind==='folder'?'walue_folders':'walue_pages').update(patch).eq('id',item.id));Object.assign(item,patch);
      if(patch.locked)await migrate();else await unseal(affected().filter(p=>!isLk(p)));
      d.remove();toast(msg);S.open?renderView():renderHome()}
    catch(err){btns.forEach(b=>b.disabled=false);E().textContent=walueIsNet(err)?'You\u2019re offline. Try again when you\u2019re back.':'Couldn\u2019t save. Try again.'}};
  const go=$('#lkSave');if(go)go.onclick=()=>save({locked:true,claude_ok:false},'Locked and encrypted');
  const off=$('#lkOff');if(off)off.onclick=()=>save({locked:false,claude_ok:false},'Lock removed');
}

/* Me menu: change PIN, lock now; export asks for the PIN so locked pages are included */
new MutationObserver(()=>{const out=document.querySelector('#meout');if(out&&!document.querySelector('#melock')){
  const b=document.createElement('button');b.className='btn ghost';b.id='melock';b.textContent=unlocked&&anyLocked()?'Lock now':'Lock PIN';
  b.onclick=async()=>{const s=b.closest('.scrim');if(s)s.querySelector('#medone')?.click();
    if(unlocked&&anyLocked()){relock();toast('Locked');return}setTimeout(pinSheet,50)};
  out.parentNode.insertBefore(b,out)}}).observe(document.documentElement,{childList:true,subtree:true});
async function pinSheet(){const has=await pinStatus();
  const d=sheet(`<h2>${LOCK} Lock PIN</h2><p class="cl-p">${has?'Change the PIN you use to open locked folders and pages. Your locked pages stay readable with the new one.':'Choose a PIN to lock folders and pages. You can lock a folder from the lock on its name on the home screen.'}</p>
    ${has?field('lkO','Current PIN'):''}${field('lkN','New PIN','At least 4 characters')}${field('lkN2','Type it again')}${errBox}
    ${has?'<button class="lnk" id="lkF">Forgot PIN?</button>':''}
    <div class="acts"><button class="btn ghost" data-x>Cancel</button><button class="btn" id="lkGo">Save PIN</button></div>`);
  if(has)$('#lkF').onclick=()=>forgot(null);
  $('#lkGo').onclick=async()=>{const a=$('#lkN').value,b2=$('#lkN2').value,E=$('#lkE'),btn=$('#lkGo');
    if(a.length<4){E.textContent='Use at least 4 characters';return}if(a!==b2){E.textContent="The two PINs don't match";return}
    btn.disabled=true;
    try{let args={p_new:a};
      if(has){const old=$('#lkO').value;const j=await unlockWith(old);if(!j.ok){E.textContent=why(j);return}
        args.p_old=old;if(RAW){const w=await wrapRaw(a,RAW);Object.assign(args,{p_wrap:w.wrap,p_salt:w.salt,p_iter:w.iter})}
        if(!unlocked)forget()}
      const r=await sb.rpc('walue_set_pin',args);if(r.error){E.textContent=r.error.message;return}
      hasPin=true;d.remove();toast(has?'PIN changed':'PIN saved')}
    finally{btn.disabled=false}}}
window.addEventListener('click',e=>{const ex=e.target.closest('#meexp');if(!ex||unlocked||!anyLocked())return;e.preventDefault();e.stopImmediatePropagation();
  ask(()=>{toast('Unlocked. Tap Export backup again.')},'Your backup')},true);

window.walueLock={relock,get unlocked(){return unlocked},isLocked:p=>isLk(p)||!!(p&&p.enc&&own(p)),hasKey:()=>!!KEY,seal,openRow};
hide();
})();
