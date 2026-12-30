/* Tabs: delete properly (move pages or bin them), swipe between tabs, scroll the tab bar on any device */
(function(){
const BIN='<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/* edit mode: name box + a real delete button (the old × vanished before the tap landed) */
const _tb=tabsBar;tabsBar=function(f){return _tb(f).replace(/<button data-act="delTab" data-id="([^"]+)" aria-label="Delete tab" title="Delete tab">×<\/button>/,
  (m,id)=>`<button class="tabdel" data-act2="tabdel" data-id="${id}" aria-label="Delete this tab" title="Delete tab">${BIN}</button>`)};
['pointerdown','mousedown'].forEach(ev=>document.addEventListener(ev,e=>{if(e.target.closest('.tabdel'))e.preventDefault()},true));
window.addEventListener('click',e=>{const b=e.target.closest('[data-act2="tabdel"]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();ask(b.dataset.id)},true);

async function ask(id){
  const inp=document.querySelector('[data-in="tname"]');if(inp&&typeof saveTabName==='function'){try{await saveTabName(inp)}catch(e){}}
  S.editTab=null;renderView();
  const t=S.tabs.find(x=>x.id===id);if(!t)return;const ts=fTabs(S.open);
  if(ts.length<2){toast('A folder needs at least one tab');return}
  const pages=S.pages.filter(p=>p.tab_id===id),n=pages.length,other=ts.find(x=>x.id!==id);
  const d=document.createElement('div');d.className='scrim';d.id='tabsheet';
  d.innerHTML=`<div class="sheet" role="dialog" aria-label="Delete tab"><h2>Delete “${esc(t.name)}”?</h2>
    <p class="cl-p">${n?`This tab has <b>${n} page${n===1?'':'s'}</b>. What should happen to ${n===1?'it':'them'}?`:'This tab is empty.'}</p>
    <div class="tab-opts">${n?`<button class="btn ghost" id="tdmove">Move ${n===1?'it':'them'} to “${esc(other.name)}”</button>
      <button class="btn" id="tdbin" style="background:#A3332A">Move ${n===1?'it':'them'} to the Recycle bin</button>`
      :`<button class="btn" id="tdbin" style="background:#A3332A">Delete tab</button>`}</div>
    <div class="acts"><span></span><button class="btn ghost" id="tdx">Cancel</button></div></div>`;
  $('#app').appendChild(d);d.addEventListener('click',e=>{if(e.target===d||e.target.id==='tdx')d.remove()});
  const done=async(binned)=>{
    d.querySelectorAll('button').forEach(b=>b.disabled=true);
    try{
      if(binned){for(const p of pages){const r=await sb.rpc('walue_trash_page',{p_id:p.id});if(r.error)throw r.error}S.pages=S.pages.filter(p=>p.tab_id!==id)}
      else if(n){await run(sb.from('walue_pages').update({tab_id:other.id}).eq('tab_id',id));S.pages.forEach(p=>{if(p.tab_id===id)p.tab_id=other.id})}
      await run(sb.from('walue_tabs').delete().eq('id',id));
      S.tabs=S.tabs.filter(x=>x.id!==id);if(S.tab===id){S.tab=other.id;S.page=null}d.remove();renderView();
      toast(binned?(n?`Tab deleted · ${n} page${n===1?'':'s'} in the Recycle bin`:'Tab deleted'):`Tab deleted · pages moved to “${other.name}”`);
    }catch(err){d.remove();toast("Couldn't delete the tab. Try again.");await load();renderView()}};
  const mv=$('#tdmove');if(mv)mv.onclick=()=>done(false);$('#tdbin').onclick=()=>done(true);
}

/* clearer hint */
const _l=list;list=function(f){return _l(f).replace('Tap the tab you are on to rename it','Tap the open tab to rename or delete · hold any tab to move it')};

/* keep the selected tab in view, and let a mouse scroll the bar */
const _rv=renderView;renderView=function(){_rv.apply(this,arguments);const bar=document.querySelector('.tabs');if(!bar)return;
  const on=bar.querySelector('.tb.on,.tabedit');if(on){const l=on.offsetLeft-bar.clientWidth/2+on.offsetWidth/2;bar.scrollLeft=Math.max(0,l)}
  fade(bar);if(!bar.dataset.wired){bar.dataset.wired=1;bar.addEventListener('scroll',()=>fade(bar),{passive:true})}};
function fade(bar){const max=bar.scrollWidth-bar.clientWidth;bar.classList.toggle('fl',bar.scrollLeft>4);bar.classList.toggle('fr',bar.scrollLeft<max-4)}
document.addEventListener('wheel',e=>{const bar=e.target.closest('.tabs');if(!bar||bar.scrollWidth<=bar.clientWidth||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;bar.scrollLeft+=e.deltaY;e.preventDefault()},{passive:false});
let drag=null;
document.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;const bar=e.target.closest('.tabs');if(!bar||e.target.closest('input,.tabdel'))return;drag={bar,x:e.clientX,sl:bar.scrollLeft,moved:false}});
document.addEventListener('pointermove',e=>{if(!drag||R)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>5)drag.moved=true;if(drag.moved)drag.bar.scrollLeft=drag.sl-dx});
document.addEventListener('pointerup',()=>{if(drag&&drag.moved){const b=drag.bar;b.dataset.nc=1;setTimeout(()=>delete b.dataset.nc,0)}drag=null});
window.addEventListener('click',e=>{const bar=e.target.closest('.tabs');if(bar&&bar.dataset.nc){e.preventDefault();e.stopImmediatePropagation()}},true);

/* hold a tab, then drag it left/right to reorder (touch: hold ~0.4s; mouse: hold ~0.3s) */
let R=null;
function startReorder(btn,x){const bar=btn.closest('.tabs');R={btn,bar,x0:x,lastX:x,ox:0};btn.classList.add('lift');bar.classList.add('reordering');
  if(navigator.vibrate)try{navigator.vibrate(12)}catch(e){};if(drag)drag=null}
function moveReorder(x){if(!R)return;R.lastX=x;const {btn,bar}=R;
  const sibs=[...bar.querySelectorAll('.tb')].filter(b=>b!==btn);
  for(const s of sibs){const r=s.getBoundingClientRect(),mid=r.left+r.width/2,me=btn.getBoundingClientRect();
    if(x>mid&&me.left<r.left){s.after(btn);break}
    if(x<mid&&me.left>r.left){s.before(btn);break}}
  const br=bar.getBoundingClientRect();if(x>br.right-40)bar.scrollLeft+=12;else if(x<br.left+40)bar.scrollLeft-=12}
async function endReorder(){if(!R)return;const {btn,bar}=R;R=null;btn.classList.remove('lift');bar.classList.remove('reordering');
  bar.dataset.nc=1;setTimeout(()=>delete bar.dataset.nc,50);
  const order=[...bar.querySelectorAll('.tb')].map(b=>b.dataset.id);const changed=[];
  order.forEach((id,i)=>{const t=S.tabs.find(x=>x.id===id);if(t&&t.position!==i){t.position=i;changed.push(t)}});
  renderView();if(!changed.length)return;
  try{await Promise.all(changed.map(t=>sb.from('walue_tabs').update({position:t.position}).eq('id',t.id).then(r=>{if(r.error)throw r.error})));toast('Tabs reordered')}
  catch(e){toast("Couldn't save the new order");await load();renderView()}}
let hold=null;
document.addEventListener('pointerdown',e=>{const btn=e.target.closest('.tabs .tb');if(!btn||e.button>0)return;const x=e.clientX,y=e.clientY;
  clearTimeout(hold&&hold.t);hold={x,y,t:setTimeout(()=>{hold=null;startReorder(btn,x)},e.pointerType==='mouse'?300:420)}});
document.addEventListener('pointermove',e=>{if(R){moveReorder(e.clientX);return}if(hold&&(Math.abs(e.clientX-hold.x)>8||Math.abs(e.clientY-hold.y)>8)){clearTimeout(hold.t);hold=null}});
['pointerup','pointercancel'].forEach(ev=>document.addEventListener(ev,()=>{if(hold){clearTimeout(hold.t);hold=null}if(R)endReorder()}));
document.addEventListener('touchmove',e=>{if(R){e.preventDefault();moveReorder(e.touches[0].clientX)}},{passive:false});
document.addEventListener('touchend',()=>{if(R)endReorder()});
document.addEventListener('contextmenu',e=>{if(e.target.closest('.tabs .tb'))e.preventDefault()});

/* swipe left/right on a tab's page list to move to the next/previous tab */
let sw=null;
document.addEventListener('touchstart',e=>{if(!S.open||S.page||e.touches.length!==1)return;const area=e.target.closest('.rows,.tools');if(!area)return;
  const t=e.touches[0];sw={x:t.clientX,y:t.clientY,t:Date.now()}},{passive:true});
document.addEventListener('touchend',e=>{if(!sw)return;const t=e.changedTouches[0],dx=t.clientX-sw.x,dy=t.clientY-sw.y,dt=Date.now()-sw.t;sw=null;
  if(Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.8||dt>700)return;
  const ts=fTabs(S.open),i=ts.findIndex(x=>x.id===S.tab),j=i+(dx<0?1:-1);if(j<0||j>=ts.length)return;
  S.tab=ts[j].id;S.page=null;S.editTab=null;renderView();
  const rows=document.querySelector('.rows');if(rows){rows.classList.remove('sl','sr');void rows.offsetWidth;rows.classList.add(dx<0?'sl':'sr')}},{passive:true});
})();
