/* Walue recycle bin: deleted folders and pages wait 30 days before they're gone */
(function(){
const B='walue-files';
const ago=t=>{const d=Math.floor((Date.now()-new Date(t))/864e5);return d<=0?'today':d===1?'yesterday':d+' days ago'};
const left=t=>Math.max(0,30-Math.floor((Date.now()-new Date(t))/864e5));

function undoToast(msg,onUndo){
  document.querySelectorAll('.utoast').forEach(x=>x.remove());
  const t=document.createElement('div');t.className='utoast';t.setAttribute('role','status');
  t.innerHTML=`<span>${esc(msg)}</span><button>Undo</button>`;document.body.appendChild(t);
  const kill=setTimeout(()=>t.remove(),7000);
  t.querySelector('button').onclick=async()=>{clearTimeout(kill);t.remove();await onUndo()};
}
async function reload(){await load();if(S.open&&!folder(S.open)){closeFolder();return}if(S.open)renderView();else renderHome()}

async function trashFolder(fid){
  const f=folder(fid);const r=await sb.rpc('walue_trash_folder',{p_id:fid});
  if(r.error){toast("Couldn't delete the folder");return}
  S.folders=S.folders.filter(x=>x.id!==fid);S.tabs=S.tabs.filter(t=>t.folder_id!==fid);S.pages=S.pages.filter(p=>p.folder_id!==fid);
  S.sheet=null;document.querySelectorAll('.scrim').forEach(x=>x.remove());if(typeof renderSheet==='function')renderSheet();
  if(S.open===fid)closeFolder();else renderHome();
  undoToast(`“${f?f.name:'Folder'}” moved to the Recycle bin`,async()=>{await sb.rpc('walue_restore',{p_kind:'folder',p_id:fid});await reload();toast('Folder restored')});
}
async function trashPage(pid){
  const p=S.pages.find(x=>x.id===pid);if(S.dirty===pid)await flush();
  const r=await sb.rpc('walue_trash_page',{p_id:pid});if(r.error){toast("Couldn't delete the page");return}
  S.pages=S.pages.filter(x=>x.id!==pid);S.page=null;S.delArm=null;S.dirty=null;renderView();
  undoToast(`“${p&&p.title?p.title:'Page'}” moved to the Recycle bin`,async()=>{await sb.rpc('walue_restore',{p_kind:'page',p_id:pid});await reload();toast('Page restored')});
}

/* take over the app's delete buttons (window capture runs before everything else) */
window.addEventListener('click',e=>{
  const df=e.target.closest('[data-act="delFolder"]');
  if(df&&S.sheet&&S.sheet.delArm){e.stopImmediatePropagation();e.preventDefault();trashFolder(S.open);return}
  const dp=e.target.closest('[data-act="delPage"]');
  if(dp&&S.page&&S.delArm===S.page){e.stopImmediatePropagation();e.preventDefault();trashPage(S.page);return}
  const tb=e.target.closest('[data-act2="trashFolder"]');
  if(tb){e.preventDefault();confirmTrash(S.open);return}
},true);
/* friendlier wording on the confirm buttons */
const LBL='Tap again to move it to the Recycle bin';
const relabel=()=>{document.querySelectorAll('[data-act="delFolder"],[data-act="delPage"]').forEach(b=>{if(/Tap again/.test(b.textContent)&&b.textContent!==LBL)b.textContent=LBL})};
new MutationObserver(relabel).observe(document.documentElement,{childList:true,subtree:true});

/* a bin button in every open folder's header */
const _rv=renderView;renderView=function(){_rv();const h=document.querySelector('.head');if(h&&!h.querySelector('[data-act2="trashFolder"]')){
  const b=document.createElement('button');b.className='ib';b.dataset.act2='trashFolder';b.title='Delete folder';b.setAttribute('aria-label','Delete this folder');
  b.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6" fill="none" stroke="#3B1219" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';h.appendChild(b)}};
function confirmTrash(fid){
  const f=folder(fid);if(!f)return;const n=S.pages.filter(p=>p.folder_id===fid).length;
  const d=document.createElement('div');d.className='scrim';d.innerHTML=`<div class="sheet" role="dialog" aria-label="Delete folder"><h2>Delete “${esc(f.name)}”?</h2>
  <p class="cl-p">The folder and its ${n} page${n===1?'':'s'} go to the <b>Recycle bin</b>. You can restore them for 30 days from the Me menu.</p>
  <div class="acts"><button class="btn ghost" id="tbx">Cancel</button><button class="btn" id="tbgo" style="background:#A3332A">Move to Recycle bin</button></div></div>`;
  $('#app').appendChild(d);d.addEventListener('click',e=>{if(e.target===d||e.target.id==='tbx')d.remove()});
  $('#tbgo').onclick=()=>{d.remove();trashFolder(fid)};
}

/* Recycle bin sheet, opened from the Me menu */
async function openBin(){
  const d=document.createElement('div');d.className='scrim';d.innerHTML=`<div class="sheet bin" role="dialog" aria-label="Recycle bin"><h2>Recycle bin</h2>
  <p class="cl-p">Deleted folders and pages stay here for 30 days, then they're gone for good.</p><div id="binl"><p class="cl-p">Loading…</p></div>
  <div class="acts"><span></span><button class="btn" id="bindone">Done</button></div></div>`;
  $('#app').appendChild(d);d.addEventListener('click',e=>{if(e.target===d||e.target.id==='bindone')d.remove()});
  const L=$('#binl');let arm=null,data=null;
  const draw=()=>{const fo=data.folders,pa=data.pages;
    if(!fo.length&&!pa.length){L.innerHTML='<div class="bin-empty">Nothing here. Deleted folders and pages will show up here.</div>';return}
    const row=(k,x,title,sub)=>`<div class="bin-row"><div class="bin-i ${k}">${k==='folder'?'<svg width="18" height="18" viewBox="0 0 24 24"><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2h8.5A1.5 1.5 0 0 1 21 9.5V18a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18z" fill="none" stroke="currentColor" stroke-width="2"/></svg>':'<svg width="18" height="18" viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6zM14 3v5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'}</div>
      <div class="bin-t"><b>${esc(title)}</b><span>${sub}</span></div>
      <button class="btn ghost sm" data-restore="${k}:${x.id}">Restore</button><button class="bin-x ${arm===k+':'+x.id?'arm':''}" data-purge="${k}:${x.id}" aria-label="Delete forever">${arm===k+':'+x.id?'Delete forever?':'✕'}</button></div>`;
    L.innerHTML=(fo.length?`<div class="srch-h">Folders</div>`+fo.map(x=>row('folder',x,x.name,`${x.pages} page${x.pages==1?'':'s'} · deleted ${ago(x.deleted_at)} · ${left(x.deleted_at)} days left`)).join(''):'')
      +(pa.length?`<div class="srch-h">Pages</div>`+pa.map(x=>row('page',x,x.title,`${esc(x.folder)} · deleted ${ago(x.deleted_at)} · ${left(x.deleted_at)} days left`)).join(''):'')};
  const fetchBin=async()=>{const r=await sb.rpc('walue_bin');if(r.error){L.innerHTML='<p class="cl-p">Couldn’t load the Recycle bin.</p>';return}data=r.data;
    if(data.purged_paths&&data.purged_paths.length)sb.storage.from(B).remove(data.purged_paths);draw()};
  await fetchBin();
  L.addEventListener('click',async e=>{
    const rs=e.target.closest('[data-restore]');
    if(rs){const [k,id]=rs.dataset.restore.split(':');rs.disabled=true;rs.textContent='Restoring…';await sb.rpc('walue_restore',{p_kind:k,p_id:id});await load();renderHome();await fetchBin();toast(k==='folder'?'Folder restored':'Page restored');return}
    const pg=e.target.closest('[data-purge]');
    if(pg){const key=pg.dataset.purge;if(arm!==key){arm=key;draw();return}arm=null;const [k,id]=key.split(':');
      const r=await sb.rpc('walue_purge',{p_kind:k,p_id:id});if(!r.error&&r.data&&r.data.length)sb.storage.from(B).remove(r.data);
      if(typeof S.files!=='undefined')await load();await fetchBin();toast('Deleted forever')}
  });
}
/* add the Recycle bin button to the Me sheet whenever it opens */
new MutationObserver(()=>{const row=document.querySelector('#meexp');if(row&&!document.querySelector('#mebin')){
  const b=document.createElement('button');b.className='btn ghost';b.id='mebin';b.textContent='Recycle bin';b.onclick=()=>{const s=b.closest('.scrim');if(s)s.querySelector('#medone')?.click();setTimeout(openBin,50)};row.parentNode.insertBefore(b,row.nextSibling)}})
  .observe(document.documentElement,{childList:true,subtree:true});

/* delete straight from a tab's page list: tap the bin, then "Delete?" */
let rowArm=null,rowT;
const _ls=list;list=function(f){return _ls(f).replace(/(<button class="row" data-act="page" data-id="([^"]+)"[\s\S]*?<\/button>)/g,(m,row,id)=>`<div class="rw">${row}<button class="rdel${rowArm===id?' arm':''}" data-act2="rowdel" data-id="${id}" aria-label="${rowArm===id?'Tap again to delete this page':'Delete this page'}">${rowArm===id?'Delete?':'<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'}</button></div>`)};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act2="rowdel"]');
  if(!b){if(rowArm&&!e.target.closest('.rdel')){rowArm=null;document.querySelectorAll('.rdel.arm').forEach(x=>{x.classList.remove('arm');x.innerHTML=x.dataset.ic||''})}return}
  e.preventDefault();e.stopPropagation();const id=b.dataset.id;clearTimeout(rowT);
  if(rowArm===id){rowArm=null;trashPage(id);return}
  document.querySelectorAll('.rdel.arm').forEach(x=>{x.classList.remove('arm');x.innerHTML=x.dataset.ic||''});
  rowArm=id;b.dataset.ic=b.innerHTML;b.classList.add('arm');b.textContent='Delete?';b.setAttribute('aria-label','Tap again to delete this page');
  rowT=setTimeout(()=>{if(rowArm===id){rowArm=null;b.classList.remove('arm');b.innerHTML=b.dataset.ic;b.setAttribute('aria-label','Delete this page')}},3500)},true);
window.walueOpenBin=openBin;
})();
