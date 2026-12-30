/* Walue account menu: Export backup, Recycle bin, Change password and Lock PIN become picture tiles in the Me sheet,
   with Sign out and Delete account as plain text underneath. Delete account removes the account and everything in it
   (server side: the walue-delete-account function). walue.in/#delete-account opens it directly, for app store listings. */
(function(){
const q=s=>document.querySelector(s);
const ic=(d,extra='')=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d?`<path d="${d}"/>`:''}${extra}</svg>`;
const ICONS={
  meexp:ic('M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14'),
  mebin:ic('M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3'),
  mepw:ic('M11.2 12.8 19 5M16 8l3 3M14.5 5.5l2 2','<circle cx="7.5" cy="16.5" r="4"/>'),
  melock:ic('M8 11V8a4 4 0 0 1 8 0v3','<rect x="5" y="11" width="14" height="9.5" rx="2.2"/><circle cx="12" cy="15.7" r="1.2" fill="currentColor" stroke="none"/>'),
};

const css=document.createElement('style');css.textContent=`
.me-tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:6px}
@media (max-width:460px){.me-tiles{grid-template-columns:repeat(2,1fr)}}
.me-tile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:88px;padding:12px 6px;border:1.5px solid var(--line);border-radius:16px;background:var(--bg);color:var(--wine);font:700 12px/1.25 'Figtree',sans-serif;text-align:center;cursor:pointer;transition:border-color .15s,transform .15s}
.me-tile:hover,.me-tile:focus-visible{border-color:var(--wine);outline:none}
.me-tile:active{transform:scale(.97)}
.me-tile svg{width:24px;height:24px;flex:none}
.me-row.me-end{justify-content:space-between;margin-top:14px}
.me-del{border:0;background:none;color:#A3332A;font:700 13px 'Figtree',sans-serif;padding:8px 0;cursor:pointer}
.me-del:hover{text-decoration:underline}
.dl-list{margin:0 0 12px;padding-left:18px;color:#5A4A44;font-size:14px;line-height:1.6}
.dl-go{background:#A3332A!important}
.dl-go:disabled{opacity:.45;cursor:not-allowed}
.sheet label.me-keep{display:flex;align-items:flex-start;gap:10px;margin:14px 0 0;font:600 14px/1.35 'Figtree',sans-serif;letter-spacing:0;text-transform:none;color:var(--ink);cursor:pointer}
.me-keep input{width:18px;height:18px;margin:1px 0 0;accent-color:var(--wine);flex:none}
.me-keep small{display:block;margin-top:2px;font-weight:400;font-size:12.5px;color:var(--muted)}
/* delete screen: one plain serif for the words and the boxes */
#dlsheet .cl-p,#dlsheet .dl-list,#dlsheet label,#dlsheet .txt{font-family:'Times New Roman',Times,Georgia,serif}
#dlsheet .cl-p,#dlsheet .dl-list{font-size:16px;color:var(--ink)}
#dlsheet label{font-size:16px;font-weight:400;letter-spacing:0;text-transform:none;color:var(--ink);margin:14px 0 6px}
#dlsheet .txt{font-size:18px}
#dlsheet .txt::placeholder{font-family:'Times New Roman',Times,Georgia,serif}
#dlsheet .cl-p b,#dlsheet .cl-p .lnk{font:700 16px/1.5 'Times New Roman',Times,Georgia,serif}
#dlsheet .cl-p .lnk{padding:0;margin-left:4px;vertical-align:baseline;text-decoration:underline;text-underline-offset:3px}
`;document.head.append(css);

/* ---------- the Me sheet: tiles + text actions ---------- */
function tidy(){
  const out=q('#meout');if(!out)return;
  const row=out.parentNode;let grid=q('.me-tiles');
  if(!grid){grid=document.createElement('div');grid.className='me-tiles';row.before(grid);row.classList.add('me-end')}
  ['meexp','mebin','mepw','melock'].forEach(id=>{const b=document.getElementById(id);if(!b||b.parentNode===grid)return;
    const label=b.textContent.trim();b.className='me-tile';b.innerHTML=ICONS[id]+`<span>${label}</span>`;b.setAttribute('aria-label',label);grid.append(b)});
  /* keep the tiles in the same order every time */
  ['meexp','mebin','mepw','melock'].forEach(id=>{const b=document.getElementById(id);if(b&&b.parentNode===grid)grid.append(b)});
  if(!q('#mekeep')){const k=document.createElement('label');k.className='me-keep';
    let on=false;try{on=localStorage.getItem('walue-keep-original')==='1'}catch(e){}
    k.innerHTML=`<input type="checkbox" id="mekeep"${on?' checked':''}><span>Keep photos at full quality<small>When this is off, new photos are shrunk to save space. They look the same on screen.</small></span>`;
    grid.after(k);k.querySelector('input').onchange=e=>{try{e.target.checked?localStorage.setItem('walue-keep-original','1'):localStorage.removeItem('walue-keep-original')}catch(err){}
      toast(e.target.checked?'New photos will be kept at full quality':'New photos will be shrunk to save space')}}
  if(!q('#medel')){const del=document.createElement('button');del.type='button';del.className='me-del';del.id='medel';del.textContent='Delete account';
    del.onclick=openDelete;row.append(del)}
}
/* the other parts of Walue add their buttons as the sheet opens; tidy once they're all in */
new MutationObserver(()=>{const out=q('#meout');if(!out)return;if(!q('.me-tiles')||!q('#medel')||!q('#mekeep')||['meexp','mebin','mepw','melock'].some(id=>{const b=document.getElementById(id);return b&&!b.classList.contains('me-tile')}))setTimeout(tidy,0)}).observe(document.documentElement,{childList:true,subtree:true});

/* ---------- delete account ---------- */
function openDelete(){
  if(q('#dlsheet'))return;
  const email=(typeof S!=='undefined'&&S.user&&S.user.email)||'';
  const d=document.createElement('div');d.className='scrim';d.id='dlsheet';
  d.innerHTML=`<div class="sheet" role="dialog" aria-label="Delete your account"><h2>Delete your account</h2>
  <p class="cl-p">This permanently deletes the Walue account for <b>${esc(email)}</b> and everything in it:</p>
  <ul class="dl-list"><li>every folder, tab and page, including the Recycle bin</li><li>all photos and files you attached</li><li>your About me, your Lock PIN and any Claude connection</li></ul>
  <p class="cl-p"><b>This can't be undone.</b> <button type="button" class="lnk" id="dlexp">Export a backup first</button></p>
  <label for="dlpw">Your password</label><input class="txt" id="dlpw" type="password" autocomplete="current-password" placeholder="Password">
  <div class="err" id="dlerr" role="alert"></div>
  <div class="acts"><button type="button" class="btn ghost" id="dlx">Cancel</button><button type="button" class="btn dl-go" id="dlgo" disabled>Delete forever</button></div></div>`;
  (q('#app')||document.body).appendChild(d);
  const pw=q('#dlpw'),go=q('#dlgo'),err=q('#dlerr');
  const ready=()=>{go.disabled=!pw.value};
  pw.addEventListener('input',ready);pw.addEventListener('keydown',e=>{if(e.key==='Enter'&&!go.disabled)go.click()});
  const close=()=>d.remove();
  d.addEventListener('click',e=>{if(e.target===d||e.target.id==='dlx')close()});
  d.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  q('#dlexp').onclick=()=>{const ex=q('#meexp');if(ex){close();ex.click()}else toast('Open Me to export a backup')};
  go.onclick=async()=>{
    go.disabled=true;go.textContent='Deleting…';err.textContent='';
    const fail=m=>{err.textContent=m;go.textContent='Delete forever';ready()};
    try{
      const chk=await sb.auth.signInWithPassword({email,password:pw.value});
      if(chk.error)return fail("That password isn't right.");
      const {data,error}=await sb.functions.invoke('walue-delete-account',{body:{confirm:'DELETE'}});
      if(error){let j={};try{j=await error.context.json()}catch(e){}
        return fail(j.error==='owner_account'?"This account also runs your personal dashboard, so it can't be deleted from Walue.":"Couldn't delete the account. Check your connection and try again.")}
      if(!data||!data.ok)return fail("Couldn't delete the account. Try again.");
      try{await sb.auth.signOut({scope:'local'})}catch(e){}
      try{Object.keys(localStorage).filter(k=>/^sb-|^walue/.test(k)).forEach(k=>localStorage.removeItem(k))}catch(e){}
      try{sessionStorage.setItem('walue-deleted','1')}catch(e){}
      location.replace('/');
    }catch(e){fail("Couldn't delete the account. Check your connection and try again.")}
  };
  setTimeout(()=>{pw.focus({preventScroll:true});const a=q('#app');if(a&&a.scrollTop)a.scrollTop=0},450);
}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

/* after deleting: say so on the sign-in screen */
try{if(sessionStorage.getItem('walue-deleted')){sessionStorage.removeItem('walue-deleted');setTimeout(()=>{if(typeof toast==='function')toast('Your account and everything in it has been deleted')},900)}}catch(e){}

/* walue.in/#delete-account: open Me, then the delete sheet, once signed in */
let want=false;try{want=location.hash==='#delete-account'||sessionStorage.getItem('walue-want-delete')==='1';if(want)sessionStorage.setItem('walue-want-delete','1')}catch(e){}
if(want){const iv=setInterval(()=>{
  if(typeof S==='undefined'||!S.user)return;
  const me=q('#hbm');
  if(!q('#meout')){if(me)me.click();return}
  clearInterval(iv);try{sessionStorage.removeItem('walue-want-delete')}catch(e){}
  if(location.hash==='#delete-account')history.replaceState(null,'',location.pathname+location.search);
  setTimeout(openDelete,250)},400);setTimeout(()=>clearInterval(iv),60000)}
})();
