/* Walue friends and sharing: profiles (photo, name, @username, one line), friends in groups (College, Friends, Work and your own),
   share a page or a whole tab with people or whole groups, and a striped "Shared with me" folder for what friends share with you. */
(function(){
if(typeof renderHome!=='function')return;
const V='__shared';
const AVC=['#F2B8C6','#BFD8F2','#C9E6C0','#F6D9A6','#D9C8F0','#F5C2A4'];
const hue=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return AVC[h%AVC.length]};
/* group colours: soft fill, dark ink (both readable on white) */
const GC=[['#DCE7F6','#2E5E8C'],['#F8DDE4','#8C2E45'],['#F3E6CC','#6B4A12'],['#E3EFE0','#2E6B3A'],['#ECE3F6','#5B3E8C'],['#F6E3D9','#8C4A2E']];
const IC={share:'<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 3v12M7 8l5-5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  people:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.8a3.3 3.3 0 0 1 0 6.4M18 14.8c1.8.7 3 2.4 3.5 5.2"/></svg>',
  copy:'<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8h11v11H8zM5 16V5h11" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  x:'<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  back:'<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
  chev:'<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  plus:'<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  cam:'<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  pen:'<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'};
const OFF="You're offline. Try again once you're back online.";
const fail=e=>toast(walueIsNet(e)?OFF:(e&&e.message&&!/JWT|permission|violates|function|relation|column/i.test(e.message)?e.message:'Walue couldn\u2019t do that just now. Try again in a bit.'));
async function rpc(name,args){const r=await sb.rpc(name,args||{});if(r.error)throw r.error;return r.data}
const report=(k,e)=>{if(!walueIsNet(e))(window.walueReport||(()=>{}))(k,e)};

/* ---------- profile photos: private, so this phone keeps short-lived links to the ones it may see ---------- */
const AB='walue-avatars',UK='walue-avurls';let URLS={};
try{const c=JSON.parse(localStorage.getItem(UK)||'{}');const t=Date.now();Object.entries(c).forEach(([k,v])=>{if(v&&v.exp>t)URLS[k]=v})}catch(e){}
const urlOf=p=>{const v=p&&URLS[p];return v&&v.exp>Date.now()?v.url:''};
const keepUrls=()=>{try{const o={};Object.entries(URLS).forEach(([k,v])=>{if(v.exp&&!/^blob:/.test(v.url))o[k]=v});localStorage.setItem(UK,JSON.stringify(o))}catch(e){}};
async function sign(paths){const need=[...new Set(paths.filter(x=>x&&!urlOf(x)))];if(!need.length||!navigator.onLine)return false;
  const r=await sb.storage.from(AB).createSignedUrls(need,86400);if(r.error){report('avatars',r.error);return false}
  (r.data||[]).forEach((d,i)=>{if(d&&d.signedUrl)URLS[need[i]]={url:d.signedUrl,exp:Date.now()+82800e3}});keepUrls();return true}
const nm=p=>p?(p.name||'@'+(p.username||'')):'';
/* a round face: their photo, else their colour with the first letter */
function pav(p,s){s=s||34;const u=p&&urlOf(p.avatar);
  if(u)return `<span class="fav fimg" style="width:${s}px;height:${s}px" aria-hidden="true"><img src="${esc(u)}" alt="" draggable="false"></span>`;
  const bg=(p&&/^#[0-9A-Fa-f]{6}$/.test(p.color||'')&&p.color)||hue(p&&p.username);
  return `<span class="fav" style="width:${s}px;height:${s}px;background:${bg};font-size:${Math.round(s*.42)}px" aria-hidden="true">${esc(String((p&&(p.name||p.username))||'?')[0].toUpperCase())}</span>`}
const ownerOf=s=>({username:s.owner,name:s.owner_name,avatar:s.owner_avatar,color:s.owner_color});

/* ---------- what's shared with me, my friends, my groups, my profile ---------- */
const F={me:null,profile:null,people:[],groups:[],shared:[],loaded:false};
const MK=()=>'walue-me:'+(S.user&&S.user.id);
/* your face shows on the home button straight away, from the copy on this phone */
function cachedMe(){F.profile=null;F.me=null;try{const c=JSON.parse(localStorage.getItem(MK())||'null');if(c){F.profile=c;F.me=c.username}}catch(e){}}
const unseen=()=>F.shared.filter(s=>!s.seen_at).length;
const requests=()=>F.people.filter(p=>p.status==='request').length;
const friends=()=>F.people.filter(p=>p.status==='friend');
const groupOf=id=>F.groups.find(g=>g.id===id);
const gcol=g=>GC[Math.max(0,F.groups.indexOf(g))%GC.length];
async function refresh(){if(!S.user||!navigator.onLine)return;
  try{const [fl,sh]=await Promise.all([rpc('walue_friends_list'),rpc('walue_shared_with_me')]);
    const sig=()=>JSON.stringify([F.shared.map(s=>s.share_id+s.seen_at+s.pages.length),F.people.map(p=>p.id+p.status+p.avatar+p.group_id),F.profile]);
    const before=sig();
    F.me=fl.me;F.profile=fl.profile||null;F.people=fl.people||[];F.groups=fl.groups||[];F.shared=sh||[];F.loaded=true;
    try{if(F.profile)localStorage.setItem(MK(),JSON.stringify(F.profile));else localStorage.removeItem(MK())}catch(e){}
    const signed=await sign([F.profile&&F.profile.avatar,...F.people.map(p=>p.avatar),...F.shared.map(s=>s.owner_avatar)]).catch(()=>false);
    if(!F.me&&!$('#frname'))pickName(null,true);
    dots();if(before!==sig()||signed){if(!S.open&&!$('#shv')&&!$('.scrim'))renderHome();else homeLater=true}if($('#shv'))drawList();redrawOpen()}
  catch(e){report('friends',e)}}
window.walueFriends={refresh,F};
const _l=window.load;window.load=load=async function(){const r=await _l.apply(this,arguments);F.loaded=false;if(!F.profile||F.profile.uid!==S.user.id)cachedMe();setTimeout(refresh,300);return r};
setInterval(()=>{if(!document.hidden)refresh()},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
/* the home button becomes your photo (or your colour), with a pink dot for friend requests */
function dots(){const m=$('#hbm');if(!m)return;const n=requests(),p=F.profile;
  if(p&&p.username&&(urlOf(p.avatar)||p.color)){const key=(urlOf(p.avatar)||p.color)+(p.name||p.username);
    if(m.dataset.face!==key){m.dataset.face=key;m.classList.add('hbme');m.innerHTML=pav(p,44)}}
  let d=m.querySelector('.frdot');if(n&&!d){d=document.createElement('i');d.className='frdot';m.appendChild(d)}if(!n&&d)d.remove();
  m.setAttribute('aria-label','Your profile, friends and settings'+(n?`, ${n} friend request${n>1?'s':''}`:''))}
/* if new things came in while a sheet was open, show them on the folders once it closes */
let homeLater=false;
new MutationObserver(()=>{const m=$('#hbm');if(m&&!m.dataset.face&&F.profile)dots();
  if(homeLater&&!S.open&&!$('#shv')&&!$('.scrim')){homeLater=false;renderHome()}}).observe(document.documentElement,{childList:true,subtree:true});

/* ---------- the striped "Shared with me" folder in the stack ---------- */
SPORT_TINT.shared='#F1E5CF';SPORT_ACCENT.shared='#3B1219';
const _ink=inkOn;inkOn=function(s){return s==='shared'?'#FFFDF8':_ink(s)};
const _court=court;court=function(s,o){return s==='shared'?'<span class="shcov" aria-hidden="true"></span>':_court(s,o)};
const _rh=renderHome;renderHome=function(){
  const show=F.shared.length>0;if(show&&!S.folders.some(f=>f.id===V))S.folders.push({id:V,name:'Shared with me',sport:'shared',position:-1});
  try{_rh.apply(this,arguments)}finally{S.folders=S.folders.filter(f=>f.id!==V)}
  if(!show)return;
  document.querySelectorAll(`.flock[data-id="${V}"]`).forEach(x=>x.remove());
  const t=document.querySelector(`.ftab[data-id="${V}"]`);if(t){t.classList.add('shtab');const n=unseen();t.innerHTML=`Shared with me${n?`<span class="shbadge" aria-label="${n} new">${n}</span>`:''}`;t.setAttribute('aria-label',`Shared with me${n?`, ${n} new`:''}`)}
  const b=document.querySelector(`.fbody[data-id="${V}"]`);if(b){b.classList.add('shbody');b.setAttribute('aria-label','Open Shared with me')}};
document.addEventListener('click',e=>{const b=e.target.closest(`[data-act="open"][data-id="${V}"]`);if(!b)return;e.preventDefault();e.stopImmediatePropagation();openShared()},true);

/* ---------- inside Shared with me ---------- */
let filt='all',cur=null,edT=0,poll=0;
function openShared(){if($('#shv'))return;filt='all';cur=null;
  const d=document.createElement('div');d.id='shv';d.className='shv';d.setAttribute('role','dialog');d.setAttribute('aria-label','Shared with me');
  d.innerHTML=`<div class="shv-bar"><span class="shv-logo">WALUE</span><button class="back shv-back" data-sh="close">${IC.back}Folders</button></div><div class="shv-scroll"><div class="shv-card" id="shvCard"></div></div>`;
  document.body.appendChild(d);document.body.classList.add('shv-open');drawList();
  const ids=F.shared.filter(s=>!s.seen_at).map(s=>s.share_id);if(ids.length)rpc('walue_shares_seen',{p_ids:ids}).then(()=>F.shared.forEach(s=>{if(!s.seen_at)s.seen_at=new Date().toISOString()})).catch(()=>{});
  history.pushState({walueShared:1},'');}
function closeShared(fromPop){const d=$('#shv');if(!d)return;saveNow();clearInterval(poll);d.remove();document.body.classList.remove('shv-open');if(!fromPop&&history.state&&history.state.walueShared)history.back();renderHome()}
addEventListener('popstate',()=>{if(history.state&&history.state.walueShared)return;if($('#shv')){if(cur){cur=null;drawList();history.pushState({walueShared:1},'')}else closeShared(true)}});
/* one row per page: a page shared on its own and through its tab shows once, with the most access */
function rows(){const by=new Map();F.shared.forEach(s=>s.pages.forEach(p=>{const o=by.get(p.id);if(!o||(s.can_edit&&!o.s.can_edit)||(o.s.seen_at&&!s.seen_at))by.set(p.id,{s,p})}));
  return [...by.values()].sort((a,b)=>String(b.p.updated_at).localeCompare(String(a.p.updated_at))).filter(r=>filt==='all'||r.s.owner===filt)}
const plainSnip=t=>String(t||'').replace(/(^|\s)[-*\u2022]\s+\[[ xX]\]\s?/g,'$1').replace(/(^|\s)([-*\u2022]|\d+[.)]|#{1,3})\s+/g,'$1').replace(/\*\*(.+?)\*\*/g,'$1').trim();
function drawList(){const c=$('#shvCard');if(!c||cur)return;
  const owners=[...new Map(F.shared.map(s=>[s.owner,ownerOf(s)])).values()];
  const rs=rows();
  c.innerHTML=`<h1 class="shv-h">Shared with me</h1>
  <div class="shv-chips" role="group" aria-label="Show">${[{username:'all'},...owners].map(o=>`<button class="chip${filt===o.username?' on':''}" data-sh="filt" data-o="${esc(o.username)}" aria-pressed="${filt===o.username}">${o.username==='all'?'All':esc(nm(o))}</button>`).join('')}</div>
  ${rs.length?rs.map(({s,p})=>`<button class="shrow" data-sh="open" data-id="${p.id}" data-share="${s.share_id}">${pav(ownerOf(s),30)}<span class="t"><b>${!s.seen_at?'<i class="newdot" aria-label="New"></i>':''}${esc(p.title||'Untitled')}</b><small>${esc(nm(ownerOf(s)))}${s.kind==='tab'?' \u00b7 '+esc(s.tab_name||'tab'):''} \u00b7 ${fmtD(p.entry_date)} \u00b7 ${s.can_edit?'can edit':'can view'}</small><span class="sn">${esc(plainSnip(p.snippet))}</span></span></button>`).join('')
    :'<p class="shv-empty">Nothing shared with you yet. When a friend shares a page or a tab, it shows up here.</p>'}`}

/* one shared page: read it, save a copy, and edit it if you're allowed */
async function openPage(id,shareId){
  const s=F.shared.find(x=>x.share_id===shareId);if(!s)return;
  const r=await sb.from('walue_pages').select('*').eq('id',id).maybeSingle();
  if(r.error){fail(r.error);return}if(!r.data){toast('That page isn\u2019t shared with you any more');refresh();return}
  cur={p:r.data,s,edit:false};walueSetBase(cur.p);drawPage();
  clearInterval(poll);poll=setInterval(checkNewer,20000)}
function drawPage(){const c=$('#shvCard');if(!c||!cur)return;const {p,s}=cur;
  c.innerHTML=`<button class="lnk shv-up" data-sh="list">\u2039 Shared with me</button>
  <div class="shban${s.can_edit?' ed':''}">${pav(ownerOf(s),28)}<span class="t"><b>${esc(nm(ownerOf(s)))}</b> shared this \u00b7 <span>${s.can_edit?'you can both edit it':'view only'}</span></span>
    <button class="btn ghost sm" data-sh="copy">${IC.copy} Save a copy</button></div>
  ${cur.edit?`<input class="ttl" id="shT" value="${esc(p.title)}" placeholder="Title" aria-label="Page title"><textarea class="bodyta" id="shB" aria-label="Page text" placeholder="Start writing\u2026">${esc(p.body)}</textarea>
    <p class="shv-note"><span id="shSt">Saved</span> \u00b7 Changes save for both of you. If you both change it at once, Walue asks which version to keep.</p><div class="shv-done"><button class="btn" data-sh="done">Done</button></div>`
  :`<h2 class="shv-t">${esc(p.title||'Untitled')}</h2><p class="shv-d">${fmtD(p.entry_date)} \u00b7 updated ${new Date(p.updated_at).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}</p>
    <div class="mdv shv-body"${s.can_edit?' data-sh="edit" tabindex="0" aria-label="Page text, tap to edit"':''}>${window.walueMd?walueMd(p.body):esc(p.body)}</div>${s.can_edit?'<p class="tapedit">Tap the text to edit</p>':''}`}`;
  if(cur.edit){const b=$('#shB');const grow=()=>{b.style.height='auto';b.style.height=Math.max(b.scrollHeight,innerHeight*0.4)+'px'};grow();b.addEventListener('input',grow)}}
window.walueAfterClash=p=>{if(cur&&cur.p===p)drawPage();else if(S.open)renderView()};
async function checkNewer(){if(!cur||cur.dirty||!navigator.onLine)return;
  const r=await sb.from('walue_pages').select('*').eq('id',cur.p.id).maybeSingle();if(r.error||!cur)return;
  if(!r.data){toast('That page isn\u2019t shared with you any more');cur=null;clearInterval(poll);refresh().then(drawList);return}
  if(r.data.synced_at!==cur.p.synced_at&&!cur.dirty){const ed=cur.edit,ae=document.activeElement;cur.p=r.data;walueSetBase(cur.p);if(!ed||!(ae&&/^(INPUT|TEXTAREA)$/.test(ae.tagName)))drawPage()}}
function dirty(){if(!cur)return;cur.dirty=true;const st=$('#shSt');if(st)st.textContent='Saving\u2026';clearTimeout(edT);edT=setTimeout(saveNow,800)}
async function saveNow(){clearTimeout(edT);if(!cur||!cur.dirty)return;const p=cur.p;cur.dirty=false;
  const f={title:p.title||'',body:p.body||'',updated_at:new Date().toISOString()};
  const res=await walueSendRow(p,f);const st=$('#shSt');
  if(res==='ok'){if(st)st.textContent='Saved'}
  else if(res&&res.conflict)walueClash(p,f,res.conflict);
  else if(res==='gone'){toast('That page isn\u2019t shared with you any more');cur=null;refresh().then(drawList)}
  else{cur.dirty=true;if(st)st.textContent=res==='offline'?'Offline, not saved yet':'Not saved, retrying\u2026';edT=setTimeout(saveNow,5000)}}
document.addEventListener('input',e=>{if(!cur||!cur.edit)return;if(e.target.id==='shT'){cur.p.title=e.target.value;dirty()}if(e.target.id==='shB'){cur.p.body=e.target.value;dirty()}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-sh]');if(!b)return;const k=b.dataset.sh;
  if(k==='close')closeShared();
  else if(k==='filt'){filt=b.dataset.o;drawList()}
  else if(k==='open')openPage(b.dataset.id,b.dataset.share);
  else if(k==='list'){await saveNow();cur=null;clearInterval(poll);drawList()}
  else if(k==='edit'&&cur&&cur.s.can_edit&&!e.target.closest('a')){cur.edit=true;drawPage();const t=$('#shB');if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length)}}
  else if(k==='done'){await saveNow();cur.edit=false;drawPage()}
  else if(k==='copy')copySheet()});

/* save your own copy, into one of your folders */
function copySheet(){if(!cur)return;const p=cur.p;
  const fs=[...S.folders].filter(f=>!f.locked).sort((a,b)=>a.position-b.position);if(!fs.length){toast('Make a folder first');return}
  const d=sheet('cpsheet',`<h2>Save a copy</h2><p class="cl-p">Your copy is yours to change. It won\u2019t update when ${esc(nm(ownerOf(cur.s)))} changes theirs.</p>
  <label for="cpF">Folder</label><select class="txt" id="cpF">${fs.map(f=>`<option value="${f.id}">${esc(f.name)}</option>`).join('')}</select>
  <label for="cpT">Tab</label><select class="txt" id="cpT"></select>
  <div class="acts"><button class="btn ghost" data-x>Cancel</button><button class="btn" id="cpGo">Save copy</button></div>`,'Save a copy');
  const tabs=()=>{$('#cpT').innerHTML=fTabs($('#cpF').value).map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')};tabs();
  $('#cpF').onchange=tabs;
  $('#cpGo').onclick=async()=>{const go=$('#cpGo');go.disabled=true;
    try{const row={folder_id:$('#cpF').value,tab_id:$('#cpT').value||null,title:(p.title||'Untitled').slice(0,200),body:p.body||'',entry_date:p.entry_date};
      const r=await sb.from('walue_pages').insert(row).select('*');if(r.error)throw r.error;S.pages.unshift(r.data[0]);walueSetBase(r.data[0]);d.remove();
      toast('Saved to '+(folder(row.folder_id)||{}).name)}catch(err){go.disabled=false;fail(err)}}}

/* ---------- sheets ---------- */
function sheet(id,html,label,locked){document.querySelectorAll('#'+id).forEach(x=>x.remove());const d=document.createElement('div');d.className='scrim fr-scrim';d.id=id;
  d.innerHTML=`<div class="sheet" role="dialog"${label?` aria-label="${esc(label)}"`:''}>${html}</div>`;$('#app').appendChild(d);
  if(locked)return d;
  d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-x]'))d.remove()});
  d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();d.remove()}});return d}
const label=t=>`<p class="fr-lbl">${t}</p>`;
/* whichever friends sheet is open redraws when new data comes in */
let openDraw=null;function redrawOpen(){if(openDraw&&document.contains(openDraw.el))openDraw.fn();else openDraw=null}

/* ---------- your profile ---------- */
const SW=['#F2B8C6','#BFD8F2','#C9E6C0','#F6D9A6','#D9C8F0','#F5C2A4'];
function shrinkPhoto(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{const m=Math.min(im.naturalWidth,im.naturalHeight),S2=Math.min(320,m),c=document.createElement('canvas');c.width=S2;c.height=S2;
    c.getContext('2d').drawImage(im,(im.naturalWidth-m)/2,(im.naturalHeight-m)/2,m,m,0,0,S2,S2);URL.revokeObjectURL(u);
    c.toBlob(b=>{if(b&&b.type==='image/webp')return ok(b);c.toBlob(j=>j?ok(j):no(new Error('bad')),'image/jpeg',.86)},'image/webp',.86)};
  im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('bad'))};im.src=u})}
function untilChange(p){if(!p||!p.username_changed_at)return '';const t=new Date(p.username_changed_at).getTime()+30*864e5;return t>Date.now()?new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'}):''}
async function editProfile(){
  if(!navigator.onLine){toast(OFF);return}
  try{if(!F.loaded)await refresh()}catch(e){}
  if(!F.me){pickName(editProfile);return}
  const p=Object.assign({},F.profile||{username:F.me});let pic=null,picUrl='',noPhoto=false;
  const lock=untilChange(p);
  const d=sheet('prsheet',`<div class="fr-head"><h2>Your profile</h2><span class="fr-me">Friends see this</span></div>
    <div class="pr-av"><button type="button" class="pr-big" id="prPick" aria-label="Change your photo"><span id="prFace"></span><span class="pr-cam">${IC.cam}</span></button><input type="file" id="prFile" accept="image/*" hidden>
    <p class="cl-p">Tap the photo to change it, or pick a colour instead:</p>
    <div class="pr-sw" role="radiogroup" aria-label="Colour">${SW.map((c,i)=>`<button type="button" role="radio" class="sw" data-c="${c}" style="background:${c}" aria-label="Colour ${i+1}"></button>`).join('')}</div></div>
    <label for="prN">Name</label><input class="txt" id="prN" maxlength="40" value="${esc(p.name||'')}" placeholder="Your name" autocomplete="name">
    <label for="prU">Username</label><div class="fr-add"><span class="fr-at">@</span><input class="txt" id="prU" maxlength="20" value="${esc(p.username||'')}" autocapitalize="off" spellcheck="false"${lock?' readonly aria-readonly="true"':''}><span class="un-ok" id="prOk" aria-live="polite"></span></div>
    <p class="cl-p un-hint">${lock?`You can change it again on ${lock}.`:'Friends add you with it. You can change it once a month.'}</p>
    <label for="prB">One line about you</label><input class="txt" id="prB" maxlength="80" value="${esc(p.bio||'')}" placeholder="e.g. BBA, 2nd year \u00b7 Delhi">
    <p class="err" id="prErr" role="alert"></p>
    <div class="acts"><button class="btn ghost" data-x>Cancel</button><button class="btn" id="prGo">Save profile</button></div>`,'Your profile');
  const face=()=>{const x=Object.assign({},p,{name:$('#prN').value.trim()||p.name});
    $('#prFace').innerHTML=picUrl?`<span class="fav fimg" style="width:104px;height:104px" aria-hidden="true"><img src="${picUrl}" alt=""></span>`:pav(noPhoto?Object.assign(x,{avatar:null}):x,104);
    d.querySelectorAll('.sw').forEach(b=>b.setAttribute('aria-checked',String(!picUrl&&(noPhoto||!urlOf(p.avatar))&&b.dataset.c===p.color)))};
  face();$('#prN').addEventListener('input',face);
  $('#prPick').onclick=()=>$('#prFile').click();
  $('#prFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(!/^image\//.test(f.type)){$('#prErr').textContent='Pick a photo';return}
    try{pic=await shrinkPhoto(f);if(picUrl)URL.revokeObjectURL(picUrl);picUrl=URL.createObjectURL(pic);noPhoto=false;$('#prErr').textContent='';face()}catch(err){$('#prErr').textContent='Couldn\u2019t open that photo'}};
  d.querySelector('.pr-sw').addEventListener('click',e=>{const b=e.target.closest('.sw');if(!b)return;p.color=b.dataset.c;pic=null;if(picUrl)URL.revokeObjectURL(picUrl);picUrl='';noPhoto=true;face()});
  let t=0;$('#prU').addEventListener('input',()=>{const i=$('#prU'),v=i.value.toLowerCase().replace(/[^a-z0-9._]/g,'');if(v!==i.value)i.value=v;const ok=$('#prOk');ok.textContent='';ok.className='un-ok';clearTimeout(t);
    if(v.length<3||v===p.username)return;t=setTimeout(async()=>{try{const free=await rpc('walue_username_free',{p_name:v});if(i.value!==v)return;ok.textContent=free?'\u2713 Free':'Taken';ok.className='un-ok '+(free?'yes':'no')}catch(e){}},350)});
  $('#prGo').onclick=async()=>{const go=$('#prGo'),E=$('#prErr');E.textContent='';go.disabled=true;go.textContent='Saving\u2026';let up=null;
    try{const u=$('#prU').value.trim();
      if(u&&u!==p.username){const r=await rpc('walue_set_username',{p_name:u});F.me=r.username;p.username=r.username;p.username_changed_at=new Date().toISOString()}
      let path=noPhoto?null:(p.avatar||null);
      if(pic){up=`${S.user.id}/${Date.now().toString(36)}${Math.random().toString(36).slice(2,7)}.${pic.type==='image/webp'?'webp':'jpg'}`;
        const r=await sb.storage.from(AB).upload(up,pic,{contentType:pic.type,upsert:false});if(r.error)throw r.error;path=up}
      const r=await rpc('walue_profile_set',{p_name:$('#prN').value,p_bio:$('#prB').value,p_color:p.color||null,p_avatar:path});
      if(r&&r.old_avatar)sb.storage.from(AB).remove([r.old_avatar]).catch(()=>{});
      if(up){URLS[up]={url:picUrl,exp:Date.now()+3600e3};picUrl=''}
      F.profile=Object.assign(p,{name:$('#prN').value.trim()||null,bio:$('#prB').value.trim()||null,avatar:path});
      try{localStorage.setItem(MK(),JSON.stringify(F.profile))}catch(e){}
      const m=$('#hbm');if(m)delete m.dataset.face;dots();d.remove();toast('Profile saved');refresh()}
    catch(err){if(up)sb.storage.from(AB).remove([up]).catch(()=>{});go.disabled=false;go.textContent='Save profile';E.textContent=walueIsNet(err)?OFF:(err.message&&!/JWT|permission|violates|function|bucket|mime/i.test(err.message)?err.message:'Couldn\u2019t save your profile. Try again.')}};
}
/* the Me sheet opens with your profile */
function meHead(){const s=document.querySelector('.sheet[aria-label="Me"]');if(!s||s.querySelector('#meprof'))return;
  const d=document.createElement('div');d.id='meprof';d.className='meprof';s.prepend(d);
  const draw=()=>{const p=F.profile;
    d.innerHTML=p&&p.username?`${pav(p,64)}<span class="t"><b>${esc(p.name||'@'+p.username)}</b><small>@${esc(p.username)}</small>${p.bio?`<small class="bio">${esc(p.bio)}</small>`:''}</span><button type="button" class="btn ghost sm" id="meedit">${IC.pen} Edit profile</button>`
      :`${pav({username:(S.user&&S.user.email)||'?'},64)}<span class="t"><b>Make your profile</b><small>A username, a photo and one line, so friends can find you.</small></span><button type="button" class="btn sm" id="meedit">Set up</button>`;
    d.querySelector('#meedit').onclick=()=>{const done=document.querySelector('#medone');if(done)done.click();setTimeout(editProfile,80)}};
  draw();openDraw={el:d,fn:draw};if(!F.loaded)refresh()}
new MutationObserver(meHead).observe(document.documentElement,{childList:true,subtree:true});

/* ---------- friends, in their groups ---------- */
/* must: a new account has no username yet. Everyone picks one before using Walue (it can't be closed, only signed out of) */
function pickName(then,must){
  const d=sheet('frname',`<h2>${must?'One last thing: pick a username':'Pick a username'}</h2><p class="cl-p">${must?'It\u2019s how friends find you and share pages with you. You can change it later.':'Friends add you with it.'}</p>
    <label for="unIn">Username</label><div class="fr-add"><span class="fr-at">@</span><input id="unIn" class="txt" autocapitalize="off" spellcheck="false" maxlength="20" placeholder="yourname"><span class="un-ok" id="unOk" aria-live="polite"></span></div>
    <p class="cl-p un-hint">3 to 20 letters, numbers, dots or underscores.</p><p class="err" id="unErr" role="alert"></p>
    <div class="acts">${must?'<button class="btn ghost" id="unOut">Sign out</button>':'<button class="btn ghost" data-x>Cancel</button>'}<button class="btn" id="unGo">Save username</button></div>`,'Pick a username',must);
  if(must){const o=$('#unOut');if(o)o.onclick=async()=>{try{await sb.auth.signOut()}catch(e){}location.reload()}}
  const i=$('#unIn');setTimeout(()=>i.focus(),60);let t=0;
  i.addEventListener('input',()=>{const v=i.value.toLowerCase().replace(/[^a-z0-9._]/g,'');if(v!==i.value)i.value=v;const ok=$('#unOk');ok.textContent='';ok.className='un-ok';clearTimeout(t);
    if(v.length<3)return;t=setTimeout(async()=>{try{const free=await rpc('walue_username_free',{p_name:v});if(i.value!==v)return;ok.textContent=free?'\u2713 Free':'Taken';ok.className='un-ok '+(free?'yes':'no')}catch(e){}},350)});
  const go=async()=>{const v=i.value.trim(),E=$('#unErr');E.textContent='';
    try{const r=await rpc('walue_set_username',{p_name:v});F.me=r.username;F.profile=Object.assign(F.profile||{},{username:r.username});d.remove();toast('You\u2019re @'+r.username);await refresh();if(then)then()}
    catch(err){E.textContent=walueIsNet(err)?OFF:(err.message||'Couldn\u2019t save it')}};
  $('#unGo').onclick=go;i.addEventListener('keydown',e=>{if(e.key==='Enter')go()});
  /* suggest one from their name or email, so most people just press Save */
  if(must&&S.user){const md=S.user.user_metadata||{},base=String(md.full_name||md.name||(S.user.email||'').split('@')[0]).toLowerCase().replace(/\s+/g,'.').replace(/[^a-z0-9._]/g,'').replace(/^[._]+|[._]+$/g,'').slice(0,20);
    if(base.length>=3){i.value=base;i.dispatchEvent(new Event('input'))}}
}
async function openFriends(then){
  if(!navigator.onLine){toast(OFF);return}
  try{if(!F.loaded)await refresh()}catch(e){}
  if(!F.me){pickName(()=>openFriends(then));return}
  const d=sheet('frsheet',`<div class="fr-head"><h2>Friends</h2><button type="button" class="fr-mebtn" id="frMe" aria-label="Edit your profile"></button></div>
    <form id="frAdd" class="fr-add" autocomplete="off"><label for="frIn" class="sr">Friend's username</label><span class="fr-at">@</span><input id="frIn" class="txt" placeholder="username" autocapitalize="off" spellcheck="false" maxlength="21"><button class="btn" type="submit">Add</button></form>
    <p class="err" id="frErr" role="alert"></p><div id="frList"></div>
    <div class="fr-foot2"><button type="button" class="lnk" id="frGroups">Edit groups</button><span class="cl-p">Only you see which group someone is in.</span></div>
    <div class="acts"><span></span><button class="btn ghost" data-x>Done</button></div>`,'Friends');
  const draw=()=>{const L=$('#frList');if(!L)return;const me=F.profile||{username:F.me};
    $('#frMe').innerHTML=`${pav(me,28)}<b>@${esc(F.me)}</b>`;
    const req=F.people.filter(p=>p.status==='request'),sent=F.people.filter(p=>p.status==='sent'),fr=friends();
    const row=(p,right,tap)=>`<${tap?'button type="button" data-fr="card" data-id="'+p.id+'"':'div'} class="frrow${tap?' frtap':''}">${pav(p)}<span class="t"><b>${esc(nm(p))}</b><small>${esc(p.name?'@'+p.username+(p.bio?' \u00b7 '+p.bio:''):(p.bio||''))}</small></span>${right}</${tap?'button':'div'}>`;
    const info=p=>{const a=[];if(p.they_shared)a.push(`${p.they_shared} from them`);if(p.i_shared)a.push(`${p.i_shared} shared`);return `<small class="fr-info">${a.join(' \u00b7 ')}</small>${IC.chev}`};
    let h='';
    if(req.length)h+=label(`Requests \u00b7 ${req.length}`)+req.map(p=>row(p,`<span class="fr-acts"><button type="button" class="btn sm" data-fr="yes" data-id="${p.id}">Accept</button><button type="button" class="ib" data-fr="no" data-id="${p.id}" aria-label="Decline ${esc(nm(p))}">${IC.x}</button></span>`)).join('');
    F.groups.forEach(g=>{const ms=fr.filter(p=>p.group_id===g.id);if(!ms.length)return;const [,ink]=gcol(g);
      h+=`<p class="fr-lbl fr-g" style="color:${ink}"><i style="background:${ink}"></i>${esc(g.name)} \u00b7 ${ms.length}</p>`+ms.map(p=>row(p,info(p),true)).join('')});
    const loose=fr.filter(p=>!groupOf(p.group_id));
    if(loose.length)h+=label(F.groups.length&&fr.length>loose.length?`Not in a group \u00b7 ${loose.length}`:`Your friends \u00b7 ${loose.length}`)+loose.map(p=>row(p,info(p),true)).join('');
    if(sent.length)h+=label(`Waiting for them \u00b7 ${sent.length}`)+sent.map(p=>row(p,`<button type="button" class="ib fr-rm" data-fr="cancel" data-id="${p.id}" aria-label="Cancel request to @${esc(p.username)}" title="Cancel request">${IC.x}</button>`)).join('');
    if(!fr.length&&!req.length&&!sent.length)h+='<p class="cl-p">No friends yet. Add someone by their username above.</p>';
    else if(fr.length&&loose.length===fr.length&&F.groups.length)h+='<p class="cl-p fr-tip">Tap a friend to put them in College, Friends, Work or a group of your own.</p>';
    L.innerHTML=h};
  draw();openDraw={el:d,fn:draw};
  $('#frMe').onclick=()=>{d.remove();editProfile()};
  $('#frGroups').onclick=()=>groupsSheet(()=>openFriends());
  $('#frAdd').onsubmit=async e=>{e.preventDefault();const v=$('#frIn').value.trim().replace(/^@/,'').toLowerCase(),E=$('#frErr');E.textContent='';if(!v)return;
    try{const r=await rpc('walue_friend_add',{p_name:v});$('#frIn').value='';toast(r.status==='friends'?`You and @${v} are friends`:`Request sent to @${v}`);await refresh();draw();if(then&&r.status==='friends'){d.remove();then()}}
    catch(err){E.textContent=walueIsNet(err)?OFF:(err.message||'Couldn\u2019t add them')}};
  d.addEventListener('click',async e=>{const b=e.target.closest('[data-fr]');if(!b)return;const id=b.dataset.id,k=b.dataset.fr;
    if(k==='card'){d.remove();friendCard(id);return}
    if(k==='cancel'&&b.dataset.sure!=='1'){b.dataset.sure='1';b.classList.add('sure');b.innerHTML='Cancel?';return}
    b.disabled=true;
    try{if(k==='yes')await rpc('walue_friend_answer',{p_from:id,p_accept:true});else if(k==='no')await rpc('walue_friend_answer',{p_from:id,p_accept:false});else await rpc('walue_friend_remove',{p_other:id});
      await refresh();draw();if(k==='yes'){toast('You\u2019re friends now');d.remove();friendCard(id)}}catch(err){b.disabled=false;fail(err)}});
}
/* one friend: their profile, and which of your groups they're in */
function friendCard(id){
  const d=sheet('frcard','<div id="fcBody"></div>','Friend');
  const draw=()=>{const p=F.people.find(x=>x.id===id),B=$('#fcBody');if(!B)return;if(!p||p.status!=='friend'){d.remove();openFriends();return}
    const since=p.created_at?new Date(p.created_at).toLocaleDateString('en-GB',{month:'short',year:'numeric'}):'';
    B.innerHTML=`<button type="button" class="lnk fc-back" data-fc="back">${IC.back} Friends</button>
    <div class="fc-top">${pav(p,88)}<h2>${esc(nm(p))}</h2><p class="fc-sub">${p.name?'@'+esc(p.username)+(since?' \u00b7 ':''):''}${since?(p.name?'friends':'Friends')+' since '+since:''}</p>${p.bio?`<p class="fc-bio">${esc(p.bio)}</p>`:''}</div>
    ${label('Put them in')}<div class="fc-groups" role="group" aria-label="Group">${F.groups.map(g=>{const on=p.group_id===g.id,[bg,ink]=gcol(g);
      return `<button type="button" class="fc-g${on?' on':''}" data-fc="g" data-g="${g.id}" aria-pressed="${on}" style="${on?`background:${bg};border-color:${ink};color:${ink}`:''}">${esc(g.name)}</button>`}).join('')}</div>
    <form class="fc-new" id="fcNew" hidden><label for="fcIn" class="sr">New group name</label><input class="txt" id="fcIn" maxlength="24" placeholder="e.g. Study group"><button class="btn sm" type="submit">Add</button></form>
    <button type="button" class="lnk fc-make" data-fc="new">${IC.plus} Make your own group</button>
    <p class="cl-p fc-note">Only you see this. ${esc(p.name?p.name.split(' ')[0]:'@'+p.username)} won\u2019t know which group they\u2019re in.</p>
    ${label('Between you')}<p class="fc-line">${p.i_shared?`You shared ${p.i_shared} with them`:'You haven\u2019t shared anything with them yet'}</p><p class="fc-line">${p.they_shared?`They shared ${p.they_shared} with you`:'They haven\u2019t shared anything with you yet'}</p>
    <div class="acts"><button type="button" class="lnk fc-rm" data-fc="rm">Remove friend</button><button class="btn ghost" data-x>Done</button></div>`;
    const f=$('#fcNew');f.onsubmit=async e=>{e.preventDefault();const n=$('#fcIn').value.trim();if(!n)return;
      try{const r=await rpc('walue_group_add',{p_name:n});await rpc('walue_friend_group_set',{p_friend:id,p_group:r.id});await refresh();toast(`Added to ${n}`)}catch(err){fail(err)}}};
  draw();openDraw={el:d,fn:draw};
  d.addEventListener('click',async e=>{const b=e.target.closest('[data-fc]');if(!b)return;const k=b.dataset.fc,p=F.people.find(x=>x.id===id);
    if(k==='back'){d.remove();openFriends();return}
    if(k==='new'){const f=$('#fcNew');f.hidden=false;b.hidden=true;$('#fcIn').focus();return}
    if(k==='g'){const g=b.dataset.g,next=p.group_id===g?null:g;const old=p.group_id;p.group_id=next;draw();
      try{await rpc('walue_friend_group_set',{p_friend:id,p_group:next});refresh()}catch(err){p.group_id=old;draw();fail(err)}return}
    if(k==='rm'){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent=`Remove ${nm(p)}? Tap again`;return}
      b.disabled=true;try{await rpc('walue_friend_remove',{p_other:id});await refresh();d.remove();toast('Removed');openFriends()}catch(err){b.disabled=false;fail(err)}}});
}
/* rename, add and delete your groups */
function groupsSheet(back){
  const d=sheet('grsheet','<h2>Your groups</h2><p class="cl-p">Friends never see these names.</p><div id="grList"></div><form id="grAdd" class="fr-add gr-add"><label for="grIn" class="sr">New group</label><input class="txt" id="grIn" maxlength="24" placeholder="New group"><button class="btn" type="submit">Add</button></form><p class="err" id="grErr" role="alert"></p><div class="acts"><span></span><button class="btn ghost" id="grDone">Done</button></div>','Your groups');
  const draw=()=>{const L=$('#grList');if(!L)return;L.innerHTML=F.groups.map(g=>{const n=friends().filter(p=>p.group_id===g.id).length,[,ink]=gcol(g);
    return `<div class="gr-row"><i style="background:${ink}"></i><label class="sr" for="gn-${g.id}">Group name</label><input class="txt gr-name" id="gn-${g.id}" data-g="${g.id}" maxlength="24" value="${esc(g.name)}"><small>${n}</small><button type="button" class="ib" data-gdel="${g.id}" aria-label="Delete ${esc(g.name)}">${IC.x}</button></div>`}).join('')||'<p class="cl-p">No groups. Add one below.</p>'};
  draw();
  const E=m=>{$('#grErr').textContent=m||''};
  d.addEventListener('change',async e=>{const i=e.target.closest('.gr-name');if(!i)return;const g=groupOf(i.dataset.g),v=i.value.trim();if(!g||!v||v===g.name){i.value=g?g.name:'';return}
    try{await rpc('walue_group_rename',{p_id:g.id,p_name:v});g.name=v;E()}catch(err){i.value=g.name;E(walueIsNet(err)?OFF:err.message)}});
  d.addEventListener('click',async e=>{const b=e.target.closest('[data-gdel]');if(!b)return;const g=groupOf(b.dataset.gdel);if(!g)return;
    if(b.dataset.sure!=='1'){b.dataset.sure='1';b.classList.add('sure');b.textContent='Delete?';b.setAttribute('aria-label',`Tap again to delete ${g.name}. Its friends stay your friends, and what you shared with the whole group stops.`);E(`Deleting ${g.name} keeps everyone as friends. Anything you shared with the whole group stops being shared through it.`);return}
    try{await rpc('walue_group_delete',{p_id:g.id});await refresh();draw();E()}catch(err){fail(err)}});
  $('#grAdd').onsubmit=async e=>{e.preventDefault();const v=$('#grIn').value.trim();if(!v)return;try{await rpc('walue_group_add',{p_name:v});$('#grIn').value='';await refresh();draw();E()}catch(err){E(walueIsNet(err)?OFF:err.message)}};
  $('#grDone').onclick=()=>{d.remove();if(back)back()};
}
/* a Friends tile in the Me sheet */
new MutationObserver(()=>{const g=document.querySelector('.me-tiles');if(g&&!document.getElementById('mefr')){
  const b=document.createElement('button');b.type='button';b.className='me-tile';b.id='mefr';const n=requests();
  b.innerHTML=IC.people+`<span>Friends${n?` <i class="frcount">${n}</i>`:''}</span>`;b.setAttribute('aria-label','Friends'+(n?`, ${n} request${n>1?'s':''}`:''));
  b.onclick=()=>{const s=b.closest('.scrim');if(s)s.querySelector('#medone')?.click();setTimeout(()=>openFriends(),60)};g.prepend(b)}}).observe(document.documentElement,{childList:true,subtree:true});

/* ---------- sharing a page or a tab, with people or whole groups ---------- */
const _ed=editor;editor=function(){const h=_ed();const p=S.pages.find(x=>x.id===S.page);
  if(!p||p._lk||p._lost||!h.includes('<span class="status" id="status">'))return h;
  return h.replace('<span class="status" id="status">',`<button class="btn ghost sm fr-share" data-frs="page" aria-label="Share this page">${IC.share}<span>Share</span></button><span class="status" id="status">`)};
const _rv=renderView;renderView=function(){_rv.apply(this,arguments);const h=document.querySelector('#view .head');const f=folder(S.open);
  if(h&&f&&!S.page&&!h.querySelector('[data-frs]')&&!f.locked){const b=document.createElement('button');b.className='ib';b.dataset.frs='tab';b.title='Share this tab';b.setAttribute('aria-label','Share this tab with friends');b.innerHTML=IC.share;h.appendChild(b)}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-frs]');if(!b)return;e.preventDefault();shareSheet(b.dataset.frs)});
async function shareSheet(mode){
  const p=S.pages.find(x=>x.id===S.page),f=folder(S.open),tab=S.tabs.find(t=>t.id===(p?p.tab_id:S.tab));
  if(!navigator.onLine){toast(OFF);return}
  if(f&&f.locked||p&&(p.locked||p.enc)){toast('Locked pages can\u2019t be shared');return}
  if(p&&S.dirty)await flush();
  try{if(!F.loaded)await refresh()}catch(e){}
  if(!F.me){pickName(()=>shareSheet(mode));return}
  const fr=friends();
  if(!fr.length){toast('Add a friend first, then share with them');openFriends(()=>shareSheet(mode));return}
  let kind=mode==='page'&&p?'page':'tab';const st={page:null,tab:null};
  const load=async k=>{if(st[k])return st[k];const a=k==='page'?{p_page:p.id,p_tab:null}:{p_page:null,p_tab:tab.id};
    const [ps,gs]=await Promise.all([rpc('walue_shares_of',a),rpc('walue_group_shares_of',a)]);
    st[k]={people:{},groups:{}};(ps||[]).forEach(x=>{if(!x.via)st[k].people[x.id]=x.edit?'edit':'view'});(gs||[]).forEach(x=>st[k].groups[x.id]=x.edit?'edit':'view');return st[k]};
  try{await load(kind)}catch(err){fail(err);return}
  const d=sheet('shsheet',`<p class="fr-kick">Share</p><h2 class="fr-title" id="shTitle"></h2>
    ${p?`<div class="seg" role="radiogroup" aria-label="What to share"><button type="button" role="radio" data-k="page">This page</button><button type="button" role="radio" data-k="tab">Whole tab \u00b7 ${esc(tab?tab.name:'')}</button></div>`:''}
    <p class="cl-p fr-sub" id="shSub"></p><div id="shGroups"></div><p class="fr-lbl">People</p><div id="shPeople"></div>
    <div class="fr-shfoot"><small>Anyone you share with can save their own copy</small><button class="btn" id="shGo">Share</button></div>`,'Share');
  const permSel=(id,v,who,attr)=>`<label class="sr" for="${id}">Access for ${esc(who)}</label><select class="perm" id="${id}" ${attr}><option value="view"${v==='view'?' selected':''}>Can view</option><option value="edit"${v==='edit'?' selected':''}>Can edit</option><option value="">Remove</option></select>`;
  const reach=sel=>{const s=new Set(Object.keys(sel.people));fr.forEach(x=>{if(x.group_id&&sel.groups[x.group_id])s.add(x.id)});return s};
  const draw=()=>{const sel=st[kind];$('#shTitle').textContent=kind==='page'?(p.title||'Untitled'):(tab?tab.name:'This tab');
    $('#shSub').textContent=kind==='page'?'Friends see this page as it changes.':'A whole tab keeps updating as you add pages to it.';
    d.querySelectorAll('.seg [data-k]').forEach(b=>{b.setAttribute('aria-checked',String(b.dataset.k===kind));b.classList.toggle('on',b.dataset.k===kind)});
    const gs=F.groups.map(g=>({g,ms:fr.filter(x=>x.group_id===g.id)})).filter(x=>x.ms.length||sel.groups[x.g.id]);
    $('#shGroups').innerHTML=gs.length?`<p class="fr-lbl">Groups</p>`+gs.map(({g,ms})=>{const v=sel.groups[g.id],[bg,ink]=gcol(g);
      return `<div class="gpick${v?' on':''}" style="${v?`background:${bg};border-color:${ink}`:''}"><button type="button" class="gp-main" data-gp="${g.id}" aria-pressed="${!!v}"><span class="gp-avs">${ms.slice(0,3).map(x=>pav(x,24)).join('')}</span>
        <span class="t"><b style="color:${ink}">Everyone in ${esc(g.name)}</b><small>${esc(ms.map(x=>x.name?x.name.split(' ')[0]:'@'+x.username).join(', ')||'Nobody yet')}</small></span>${v?'':'<span class="gp-box" aria-hidden="true"></span>'}</button>
        ${v?permSel('gpm-'+g.id,v,'everyone in '+g.name,`data-gpm="${g.id}"`):''}</div>`}).join('')+
      (Object.keys(sel.groups).length?'<p class="cl-p gp-note">Anyone you add to these groups later gets this too.</p>':''):'';
    $('#shPeople').innerHTML=fr.map(x=>{const v=sel.people[x.id],via=!v&&x.group_id&&sel.groups[x.group_id]?groupOf(x.group_id):null;
      return `<div class="frrow">${pav(x)}<span class="t"><b>${esc(nm(x))}</b>${via?`<small>via ${esc(via.name)}</small>`:x.name?`<small>@${esc(x.username)}</small>`:''}</span>
      ${v?permSel('pm-'+x.id,v,nm(x),`data-pid="${x.id}"`):via?`<small class="via">${sel.groups[x.group_id]==='edit'?'can edit':'can view'}</small>`:`<button type="button" class="pick-on" data-pid="${x.id}" aria-label="Share with ${esc(nm(x))}"></button>`}</div>`}).join('');
    const n=reach(sel).size;$('#shGo').textContent=n?`Share with ${n}`:'Stop sharing'};
  draw();
  d.addEventListener('click',async e=>{const s=e.target.closest('.seg [data-k]');if(s&&s.dataset.k!==kind){kind=s.dataset.k;try{await load(kind)}catch(err){fail(err);return}draw();return}
    const pk=e.target.closest('.pick-on');if(pk){st[kind].people[pk.dataset.pid]='view';draw();return}
    const gp=e.target.closest('[data-gp]');if(gp){const g=gp.dataset.gp;if(st[kind].groups[g])delete st[kind].groups[g];else st[kind].groups[g]='view';draw()}});
  d.addEventListener('change',e=>{const s=e.target.closest('.perm');if(!s)return;const sel=st[kind];
    if(s.dataset.gpm){if(s.value)sel.groups[s.dataset.gpm]=s.value;else delete sel.groups[s.dataset.gpm]}
    else{if(s.value)sel.people[s.dataset.pid]=s.value;else delete sel.people[s.dataset.pid]}draw()});
  $('#shGo').onclick=async()=>{const go=$('#shGo');go.disabled=true;
    try{const sel=st[kind],people=Object.entries(sel.people).map(([id,v])=>({id,edit:v==='edit'})),groups=Object.entries(sel.groups).map(([id,v])=>({id,edit:v==='edit'}));
      await rpc('walue_share_set',kind==='page'?{p_page:p.id,p_tab:null,p_people:people,p_groups:groups}:{p_page:null,p_tab:tab.id,p_people:people,p_groups:groups});
      const names=[...groups.map(g=>(groupOf(g.id)||{}).name),...people.map(x=>nm(fr.find(f=>f.id===x.id)))].filter(Boolean);
      d.remove();toast(names.length?`Shared with ${names.join(', ')}`:'Not shared any more');refresh()}
    catch(err){go.disabled=false;fail(err)}};
}
window.walueOpenFriends=openFriends;window.walueEditProfile=editProfile;
})();
