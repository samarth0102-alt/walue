/* Share to Walue: pick up whatever the phone's share sheet sent and save it to a folder */
(function(){
let busy=false;
const domain=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return ''}};
const URLRE=/https?:\/\/[^\s]+/;
async function pending(){
  if(!('caches' in window))return null;
  const c=await caches.open('walue-share');const r=await c.match('/__share/meta');if(!r)return null;
  const meta=await r.json();const files=[];
  for(const f of meta.files||[]){const fr=await c.match(f.key);if(fr){const b=await fr.blob();files.push(new File([b],f.name,{type:f.type||b.type}))}}
  return {meta,files,clear:async()=>{for(const f of meta.files||[])await c.delete(f.key);await c.delete('/__share/meta')}};
}
async function check(){
  if(busy||!S.user||!S.folders||!S.folders.length)return;
  const p=await pending();
  if(!p){if(/[?&]shared=0/.test(location.search)){history.replaceState(null,'','/');toast("That share didn't come through, try again")}return}
  busy=true;history.replaceState(null,'','/');sheet(p);
}
function sheet(p){
  const m=p.meta;let url=m.url||((m.text||'').match(URLRE)||[])[0]||'';
  let text=(m.text||'').trim();if(url&&text.includes(url))text=text.replace(url,'').trim();
  const title=(m.title||'').trim()||(text&&text.split('\n')[0].length<=80?text.split('\n')[0]:'')||(url?domain(url):'')||(p.files[0]?p.files[0].name.replace(/\.[^.]+$/,''):'Shared');
  if(text===title)text='';
  const last=(()=>{try{return localStorage.getItem('walue-share-folder')}catch{return null}})();
  const folders=[...S.folders].sort((a,b)=>a.position-b.position);const fsel=folders.find(f=>f.id===last)||folders[0];
  const d=document.createElement('div');d.className='scrim';d.innerHTML=`<div class="sheet" role="dialog" aria-label="Save to Walue"><h2>Save to Walue</h2>
    <label>Title</label><input class="txt" id="shT" value="${esc(title)}" maxlength="200">
    <label>Folder</label><div class="sh-f" id="shF">${folders.map(f=>`<button class="sh-c ${f.id===fsel.id?'on':''}" data-f="${f.id}">${esc(f.name)}</button>`).join('')}</div>
    <label>Tab</label><div class="sh-f" id="shTab"></div>
    <div class="sh-prev">${url?`<div class="sh-u">🔗 <span>${esc(url)}</span></div>`:''}${text?`<div class="sh-x">${esc(text.slice(0,400))}${text.length>400?'…':''}</div>`:''}${p.files.length?`<div class="sh-u">📎 <span>${p.files.map(f=>esc(f.name)).join(', ')}</span></div>`:''}</div>
    <div class="acts"><button class="btn ghost" id="shX">Discard</button><button class="btn" id="shGo">Save</button></div></div>`;
  $('#app').appendChild(d);let fid=fsel.id,tid=null;
  const tabs=()=>{const ts=fTabs(fid);tid=ts[0]?ts[0].id:null;$('#shTab').innerHTML=ts.map(t=>`<button class="sh-c ${t.id===tid?'on':''}" data-t="${t.id}">${esc(t.name)}</button>`).join('')||'<span class="me-st">A tab will be made for it</span>'};tabs();
  d.addEventListener('click',async e=>{
    const fb=e.target.closest('[data-f]');if(fb){fid=fb.dataset.f;d.querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('on',x===fb));tabs();return}
    const tb=e.target.closest('[data-t]');if(tb){tid=tb.dataset.t;d.querySelectorAll('[data-t]').forEach(x=>x.classList.toggle('on',x===tb));return}
    if(e.target.id==='shX'){await p.clear();d.remove();busy=false;toast('Discarded');return}
    if(e.target.id==='shGo'){const b=e.target;b.disabled=true;b.textContent='Saving…';
      try{
        if(!tid){const [t]=await run(sb.from('walue_tabs').insert({folder_id:fid,name:'Notes',position:0}).select());S.tabs.push(t);tid=t.id}
        const body=[url,text].filter(Boolean).join('\n\n');
        const [pg]=await run(sb.from('walue_pages').insert({folder_id:fid,tab_id:tid,title:$('#shT').value.trim().slice(0,200),body,entry_date:today()}).select());
        S.pages.unshift(pg);try{localStorage.setItem('walue-share-folder',fid)}catch{}
        const files=p.files;await p.clear();d.remove();busy=false;
        openFolder(fid,pg.id);
        if(files.length)setTimeout(()=>{const inp=document.getElementById('attin');if(!inp)return;const dt=new DataTransfer();files.forEach(f=>dt.items.add(f));inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}))},900);
        toast('Saved to '+(folder(fid)||{}).name);
      }catch(err){b.disabled=false;b.textContent='Save'}
    }
  });
}
/* run once the app has loaded the user's folders */
const _home=renderHome;renderHome=function(){_home();setTimeout(check,300)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(check,300)});
window.walueCheckShare=check;
})();
