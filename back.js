/* Walue back button: on a phone (and in the Play Store app) the back button closes the sheet or pop-up that's open,
   instead of leaving the folder or quitting the app. Every sheet (.scrim) and the music pop-up gets its own history step.
   A sheet that can't be dismissed (picking your first username) stays put. */
(function(){
const open=new Map();let ign=0,seq=0;
const isOv=n=>n.nodeType===1&&(n.classList.contains('scrim')||n.id==='mpop');
const locked=n=>n.id==='frname'&&!n.querySelector('[data-x]');
new MutationObserver(ms=>{
  const gone=[],added=[];
  ms.forEach(m=>{m.removedNodes.forEach(n=>{if(open.has(n))gone.push(n)});m.addedNodes.forEach(n=>{if(isOv(n)&&!open.has(n)&&n.isConnected)added.push(n)})});
  gone.forEach(n=>{const t=open.get(n);open.delete(n);
    /* swapped for another sheet in the same moment (one sheet opening the next): hand over its history step */
    const next=added.shift();if(next){open.set(next,t);return}
    if(history.state&&history.state.walueSheet===t){ign++;history.back()}});
  added.forEach(n=>{const t=++seq;open.set(n,t);history.pushState(Object.assign({},history.state,{walueSheet:t}),'')});
}).observe(document.body,{childList:true,subtree:true});
addEventListener('popstate',()=>{
  if(ign){ign--;return}
  const els=[...open.keys()].filter(n=>n.isConnected);const top=els[els.length-1];if(!top)return;
  if(locked(top)){history.pushState(Object.assign({},history.state,{walueSheet:open.get(top)}),'');return}
  open.delete(top);top.remove();
  if(top.id==='mpop'){const b=document.getElementById('hbmus');if(b)b.classList.remove('on')}
});
})();
