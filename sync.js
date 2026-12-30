/* Walue sync: saving that never silently overwrites, edits that wait on the phone when you're offline,
   fetching only what changed, and honest error messages. Loaded right after app.js. */
(function(){
const LOG=window.walueReport||function(){};
const isNet=e=>!navigator.onLine||/Failed to fetch|NetworkError|Load failed|network|fetch failed|timed? ?out|ERR_INTERNET/i.test(String((e&&(e.message||e.details))||e||''));
window.walueIsNet=isNet;
const nowIso=()=>new Date().toISOString();

/* ---------- a tiny IndexedDB box for the offline copy ---------- */
let dbP=null;
function idb(){if(dbP)return dbP;dbP=new Promise((ok,no)=>{try{const r=indexedDB.open('walue',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}catch(e){no(e)}});return dbP}
async function kvGet(k){try{const d=await idb();return await new Promise((ok,no)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})}catch(e){return null}}
async function kvSet(k,v){try{const d=await idb();await new Promise((ok,no)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=ok;t.onerror=()=>no(t.error)})}catch(e){}}

/* ---------- edits waiting to be sent (kept in localStorage so they survive closing the app) ---------- */
const PK=()=>'walue-pending:'+(S.user&&S.user.id);
let pending={};
const readPending=()=>{try{pending=JSON.parse(localStorage.getItem(PK())||'{}')||{}}catch(e){pending={}}};
const writePending=()=>{try{localStorage.setItem(PK(),JSON.stringify(pending))}catch(e){toast('Your phone is out of space for offline edits')}};
const hasPending=()=>Object.keys(pending).length>0;

/* ---------- what the server last had, to tell real clashes from harmless ones ---------- */
const encKey=e=>e?String((typeof e==='string'?JSON.parse(e):e).ct||''):'';
function setBase(p,row){row=row||p;p._base={title:row.title||'',body:row.body||'',entry_date:row.entry_date,tab_id:row.tab_id,enc:encKey(row.enc)};if(row.synced_at)p.synced_at=row.synced_at}
const same=(row,b)=>b&&(row.title||'')===b.title&&(row.body||'')===b.body&&row.entry_date===b.entry_date&&row.tab_id===b.tab_id&&encKey(row.enc)===b.enc;
const samePayload=(row,f)=>(row.title||'')===(f.title||'')&&(row.body||'')===(f.body||'')&&row.entry_date===f.entry_date&&row.tab_id===f.tab_id&&encKey(row.enc)===encKey(f.enc);
let lastSync='';const bump=t=>{if(t&&t>lastSync)lastSync=t};
const LK=()=>window.walueLock;

/* ---------- honest messages ---------- */
const OFF="You're offline. That didn't go through, try again once you're back online.";
const SERVER="Walue couldn't do that just now. It's been reported, try again in a bit.";
window.run=run=async function(q,msg){const r=await q;
  if(r.error){if(isNet(r.error))toast(OFF);else{LOG('run',r.error,msg);toast(msg&&!/connection/i.test(msg)?msg:SERVER)}throw r.error}
  return r.data};

/* ---------- loading: only your own pages (shared ones come in separately), with an offline copy ---------- */
async function cacheNow(){if(!S.user)return;const L=LK();
  const pages=S.pages.filter(p=>!p._new).map(p=>{const o=Object.assign({},p);delete o._base;delete o._lk;
    if(L&&L.isLocked(o)||o._enc_plain){o.title='';o.body=''}return o});
  kvSet('cache:'+S.user.id,{at:Date.now(),folders:S.folders,tabs:S.tabs,pages,lastSync});
  kvSet('lastUser',{id:S.user.id,email:S.user.email||''})}
let cacheT=0;const cacheSoon=()=>{clearTimeout(cacheT);cacheT=setTimeout(cacheNow,1500)};
window.walueCacheSoon=cacheSoon;
load=async function(){
  readPending();
  try{
    const uid=S.user.id;
    if(!navigator.onLine)throw new Error('Failed to fetch (offline)');
    const net=Promise.all([
      sb.from('walue_folders').select('*').order('position'),
      sb.from('walue_tabs').select('*').order('position'),
      sb.from('walue_pages').select('*').eq('user_id',uid).order('updated_at',{ascending:false})]);
    /* slow wifi: after 5 seconds show the copy on this device, and catch up when the server answers */
    const got=await Promise.race([net,new Promise(r=>setTimeout(()=>r('slow'),5000))]);
    if(got==='slow'){const c=await kvGet('cache:'+uid);if(c){net.then(([a,b,d])=>{if(a.error||b.error||d.error)return;S.offline=false;if(!hasPending())offlineBar(false);sync(true)}).catch(()=>{});throw new Error('Failed to fetch (slow)')}}
    const [f,t,p]=got==='slow'?await net:got;
    if(f.error||t.error||p.error)throw (f.error||t.error||p.error);
    S.folders=f.data;S.tabs=t.data;S.pages=p.data;S.offline=false;lastSync='';
    S.pages.forEach(x=>{setBase(x);bump(x.synced_at)});
    if(!S.folders.length)await seed();
    cacheSoon();
  }catch(e){
    if(!isNet(e))throw e;
    const c=await kvGet('cache:'+S.user.id);if(!c)throw e;
    S.folders=c.folders;S.tabs=c.tabs;S.pages=c.pages;lastSync=c.lastSync||'';S.offline=true;
    S.pages.forEach(x=>setBase(x));offlineBar(true);
  }
  /* edits made offline last time show straight away */
  Object.entries(pending).forEach(([id,e])=>{if(e.op==='insert'&&!S.pages.some(x=>x.id===id)){const r=Object.assign({},e.row,e.f,{_new:true});S.pages.unshift(r)}
    else{const x=S.pages.find(y=>y.id===id);if(x&&!e.f.enc)Object.assign(x,{title:e.f.title,body:e.f.body,entry_date:e.f.entry_date,tab_id:e.f.tab_id,updated_at:e.f.updated_at})}});
  if(!S.offline&&hasPending())setTimeout(sendPending,400);
};

/* ---------- saving ---------- */
function status(t){const s=$('#status');if(s)s.textContent=t}
async function payloadOf(p){const f={title:p.title||'',body:p.body||'',entry_date:p.entry_date,tab_id:p.tab_id,updated_at:p.updated_at||nowIso()};
  const L=LK();
  if(L&&L.isLocked(p)){if(!L.hasKey())throw new Error('locked');Object.assign(f,await L.seal(p))}
  else if(p.enc)f.enc=null;
  return f}
/* send one page's words; returns 'ok' | 'offline' | 'gone' | 'error' | {conflict:row} */
async function sendRow(p,f,tries){
  let r;
  if(p._new){const row=Object.assign({id:p.id,folder_id:p.folder_id,tab_id:p.tab_id,entry_date:p.entry_date},f);
    r=await sb.from('walue_pages').insert(row).select('*');
    if(r.error&&/duplicate key/i.test(r.error.message||'')){delete p._new;return sendRow(p,f,tries)}}
  else r=await sb.from('walue_pages').update(f).eq('id',p.id).eq('synced_at',p.synced_at).select('*');
  if(r.error){if(isNet(r.error))return 'offline';LOG('save',r.error);return 'error'}
  if(r.data&&r.data.length){const row=r.data[0];delete p._new;setBase(p,row);bump(row.synced_at);cacheSoon();return 'ok'}
  /* nothing matched: someone else saved in between, or it was deleted */
  const q=await sb.from('walue_pages').select('*').eq('id',p.id).maybeSingle();
  if(q.error)return isNet(q.error)?'offline':'error';
  if(!q.data)return 'gone';
  if(samePayload(q.data,f)){setBase(p,q.data);bump(q.data.synced_at);return 'ok'}
  if(same(q.data,p._base)&&(tries||0)<2){p.synced_at=q.data.synced_at;return sendRow(p,f,(tries||0)+1)}
  return {conflict:q.data};
}
window.walueSendRow=sendRow;window.walueSetBase=setBase;window.walueClash=(p,f,row)=>clash(p,f,row);
queueSave=function(){status('Saving…');clearTimeout(saveT);saveT=setTimeout(flush,700)};
window.flush=flush=async function(){
  clearTimeout(saveT);saveT=null;const p=S.pages.find(x=>x.id===S.dirty);if(!p)return;S.dirty=null;
  let f;try{f=await payloadOf(p)}catch(e){status('Locked');return}
  if(!navigator.onLine||S.offline){park(p,f);return}
  const res=await sendRow(p,f);
  if(res==='ok'){delete pending[p.id];writePending();status('Saved')}
  else if(res==='offline')park(p,f);
  else if(res==='gone')gone(p,f);
  else if(res&&res.conflict)clash(p,f,res.conflict);
  else{status('Not saved, retrying…');S.dirty=S.dirty||p.id;saveT=setTimeout(flush,5000)}
};
function park(p,f){pending[p.id]={op:p._new?'insert':'update',f,base:p.synced_at||null,row:p._new?{id:p.id,user_id:p.user_id,folder_id:p.folder_id,tab_id:p.tab_id,entry_date:p.entry_date,created_at:p.created_at||nowIso(),locked:false,claude_ok:false}:null};
  writePending();status('Saved on this device');offlineBar(true)}
async function sendPending(){
  if(!navigator.onLine||!hasPending()||sendPending.busy)return;sendPending.busy=true;
  try{for(const [id,e] of Object.entries(pending)){
    let p=S.pages.find(x=>x.id===id);
    if(!p){if(e.op!=='insert'){delete pending[id];continue}p=Object.assign({},e.row,e.f,{_new:true});S.pages.unshift(p)}
    if(e.op==='insert')p._new=true;if(e.base&&!p._new&&!p.synced_at)p.synced_at=e.base;
    const res=await sendRow(p,e.f);
    if(res==='offline')break;
    delete pending[id];writePending();
    if(res==='gone')gone(p,e.f);else if(res&&res.conflict){clash(p,e.f,res.conflict);break}
  }}finally{sendPending.busy=false}
  if(!hasPending()){offlineBar(false);if(!$('#cfx'))toast('Your offline edits are saved')}
}
addEventListener('online',()=>{S.offline=false;sendPending();setTimeout(()=>sync(true),800)});
addEventListener('offline',()=>offlineBar(true));
setInterval(()=>{if(hasPending())sendPending()},30000);
/* last chance when the app closes: keep the unsaved words on the phone */
addEventListener('pagehide',()=>{const p=S.pages&&S.pages.find(x=>x.id===S.dirty);const L=LK();if(p&&!(L&&L.isLocked(p))){pending[p.id]={op:p._new?'insert':'update',f:{title:p.title||'',body:p.body||'',entry_date:p.entry_date,tab_id:p.tab_id,updated_at:p.updated_at||nowIso()},base:p.synced_at||null,row:null};writePending()}});

/* ---------- a page that changed somewhere else ---------- */
const snipOf=s=>esc(String(s||'').replace(/\s+/g,' ').trim().slice(0,140))||'<i>Empty</i>';
async function clash(p,mine,theirs){
  const L=LK();let th=Object.assign({},theirs);if(th.enc&&L&&L.hasKey()){try{await L.openRow(th)}catch(e){}}
  const old=$('#cfx');if(old)old.remove();
  const d=document.createElement('div');d.className='scrim';d.id='cfx';
  d.innerHTML=`<div class="sheet" role="dialog" aria-label="This page changed somewhere else"><h2>This page changed somewhere else</h2>
  <p class="cl-p">${esc(p.title||'Untitled')} was saved on another device${p.user_id&&S.user&&p.user_id!==S.user.id?' or by the person who shared it':''} while you were editing. Which one should Walue keep?</p>
  <div class="cfx-v"><b>Yours</b><span>${snipOf(p.body)}</span></div><div class="cfx-v"><b>The other one</b><span>${snipOf(th.body)}</span></div>
  <div class="cfx-acts"><button class="btn" data-k="mine">Keep mine</button><button class="btn ghost" data-k="theirs">Use the other one</button><button class="btn ghost" data-k="both">Keep both</button></div></div>`;
  $('#app').appendChild(d);
  d.addEventListener('click',async e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;d.querySelectorAll('button').forEach(x=>x.disabled=true);
    try{
      if(k==='mine'){p.synced_at=theirs.synced_at;setBase(p,theirs);const r=await sendRow(p,mine);if(r!=='ok')throw new Error('x');toast('Kept yours')}
      else{
        if(k==='both'){const copy={folder_id:p.folder_id,tab_id:p.tab_id,title:((p.title||'Untitled')+' (my copy)').slice(0,200),body:p.body||'',entry_date:p.entry_date};
          if(p.user_id&&S.user&&p.user_id!==S.user.id){const fo=S.folders[0],t=fo&&fTabs(fo.id)[0];copy.folder_id=fo.id;copy.tab_id=t&&t.id}
          const ins=await sb.from('walue_pages').insert(copy).select('*');if(ins.error)throw ins.error;if(!p.user_id||p.user_id===S.user.id){S.pages.unshift(ins.data[0]);setBase(ins.data[0])}}
        Object.assign(p,{title:th.title,body:th.body,entry_date:th.entry_date,tab_id:th.tab_id,updated_at:th.updated_at,enc:theirs.enc});setBase(p,theirs);
        toast(k==='both'?'Kept both. Yours is saved as a copy':'Using the other version')}
      d.remove();status('Saved');if(window.walueAfterClash)walueAfterClash(p);else if(S.open)renderView()}
    catch(err){d.querySelectorAll('button').forEach(x=>x.disabled=false);toast(isNet(err)?OFF:SERVER)}});
}
function gone(p,f){
  const d=document.createElement('div');d.className='scrim';d.id='cfx';
  d.innerHTML=`<div class="sheet" role="dialog"><h2>This page was deleted</h2><p class="cl-p">${esc(p.title||'Untitled')} was deleted on another device while you were editing it.</p>
  <div class="acts"><button class="btn ghost" data-k="drop">Let it go</button><button class="btn" data-k="keep">Keep my version</button></div></div>`;
  $('#app').appendChild(d);
  d.addEventListener('click',async e=>{const b=e.target.closest('[data-k]');if(!b)return;
    if(b.dataset.k==='keep'){const row={folder_id:p.folder_id,tab_id:p.tab_id,entry_date:p.entry_date,title:f.title,body:f.body,enc:f.enc||null};
      const r=await sb.from('walue_pages').insert(row).select('*');if(r.error){toast(isNet(r.error)?OFF:SERVER);return}
      const i=S.pages.indexOf(p);S.pages[i]=Object.assign(r.data[0],{title:p.title,body:p.body});setBase(S.pages[i],r.data[0]);if(S.page===p.id)S.page=r.data[0].id;toast('Saved as a new page')}
    else{S.pages=S.pages.filter(x=>x!==p);if(S.page===p.id)S.page=null;toast('Page removed')}
    d.remove();if(S.open)renderView();else renderHome()});
}

/* ---------- fetching only what changed ---------- */
async function sync(force){
  if(!S.user||!navigator.onLine)return;
  if(!force&&(S.dirty||$('.scrim')||$('.srch')))return;
  const ae=document.activeElement;if(!force&&ae&&/^(INPUT|TEXTAREA)$/.test(ae.tagName))return;
  if(sync.busy)return;sync.busy=true;
  try{const uid=S.user.id;
    let pq=sb.from('walue_pages').select('*').eq('user_id',uid);if(lastSync)pq=pq.gt('synced_at',lastSync);
    const [f,t,p,ids]=await Promise.all([sb.from('walue_folders').select('*').order('position'),sb.from('walue_tabs').select('*').order('position'),pq,sb.from('walue_pages').select('id').eq('user_id',uid)]);
    if(f.error||t.error||p.error||ids.error){const e=f.error||t.error||p.error||ids.error;if(!isNet(e))LOG('sync',e);return}
    if(S.offline){S.offline=false;if(!hasPending())offlineBar(false)}
    const sig=()=>JSON.stringify([S.folders.map(a=>a.id+a.name+a.sport+a.position+a.locked),S.tabs.map(a=>a.id+a.name+a.position),S.pages.map(a=>a.id+(a.synced_at||'')+a.tab_id)]);
    const before=sig();
    S.folders=f.data;S.tabs=t.data;
    const keep=new Set(ids.data.map(x=>x.id));const L=LK();
    for(const row of p.data){bump(row.synced_at);const i=S.pages.findIndex(x=>x.id===row.id);
      if(i>=0&&(S.dirty===row.id||pending[row.id]))continue;
      if(row.enc&&L&&L.hasKey()){try{await L.openRow(row)}catch(e){}}
      setBase(row);if(i>=0)S.pages[i]=row;else S.pages.unshift(row)}
    S.pages=S.pages.filter(x=>keep.has(x.id)||x._new||pending[x.id]);
    if(sig()===before)return;
    cacheSoon();
    if(S.open){if(!folder(S.open)){closeFolder();return}if(S.page&&!S.pages.find(x=>x.id===S.page))S.page=null;if(S.mode!=='edit')renderView()}else renderHome();
  }catch(e){if(!isNet(e))LOG('sync',e)}finally{sync.busy=false}
}
window.walueSync=sync;
let lastTry=0;const maybe=()=>{if(Date.now()-lastTry<20000)return;lastTry=Date.now();sync()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden){maybe();sendPending()}});
addEventListener('focus',maybe);setInterval(()=>{if(!document.hidden)sync()},60000);
/* showing the copy on this device: keep trying to reach Walue every 15 seconds */
setInterval(()=>{if(S.offline&&navigator.onLine&&!document.hidden)sync(true)},15000);

/* ---------- making a page while offline ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="newPage"]');if(!b||(navigator.onLine&&!S.offline))return;
  e.preventDefault();e.stopImmediatePropagation();
  const id=crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g,()=>(Math.random()*16|0).toString(16));
  const p={id,user_id:S.user.id,folder_id:S.open,tab_id:S.tab,title:'',body:'',entry_date:today(),created_at:nowIso(),updated_at:nowIso(),locked:false,claude_ok:false,_new:true};
  S.pages.unshift(p);S.page=id;S.mode='edit';renderView();park(p,{title:'',body:'',entry_date:p.entry_date,tab_id:p.tab_id,updated_at:p.updated_at});setTimeout(()=>{const t=$('.ttl');if(t)t.focus()},50)},true);
/* things that need the internet say so instead of failing quietly */
document.addEventListener('click',e=>{if(navigator.onLine)return;const b=e.target.closest('[data-act="addTab"],[data-act="delTab"],[data-act="delPage"],[data-act="sheetSave"],[data-act="delFolder"]');
  if(b){e.preventDefault();e.stopImmediatePropagation();toast(OFF)}},true);

/* ---------- the offline strip ---------- */
function offlineBar(on){let b=$('#offbar');
  if(on&&(!navigator.onLine||S.offline||hasPending())){if(!b){b=document.createElement('div');b.id='offbar';b.setAttribute('role','status');document.body.appendChild(b)}
    b.textContent=!navigator.onLine||S.offline?'Offline · your edits are saved on this device and sync when you\u2019re back':'Syncing your offline edits\u2026'}
  else if(b)b.remove()}

/* ---------- opening the app with no internet ---------- */
const _auth=renderAuth;renderAuth=function(mode){
  if(!navigator.onLine){kvGet('lastUser').then(u=>{if(u&&u.id)start(u);else _auth(mode)});return}
  _auth(mode)};
})();
