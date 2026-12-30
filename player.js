/* Walue music player: plays songs from a page through YouTube's own embedded player */
(function(){
const VRE=/(?:music\.youtube\.com\/watch\?v=|www\.youtube\.com\/watch\?v=|youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{11})/;
const unlink=s=>String(s).replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g,'$1');
/* songs on a page: every line with a YouTube video link */
function songsOf(p){const out=[];String(p&&p.body||'').split('\n').forEach(ln=>{const m=ln.match(VRE);if(!m)return;
  const t=ln.match(/\[([^\]\n]+)\]\(/);let title=t?t[1]:ln.replace(/https?:\/\/\S+/g,'').replace(/^\s*[-*•]\s+/,'').trim();
  out.push({id:m[1],title:title||'Song'})});return out}
window.walueSongsOf=songsOf;

/* ▶ buttons in the page view, and Play all / Shuffle on top */
/* [name](link) shows as just the name */
const mdLinks=h=>h.replace(/\[([^\]\n<]+)\]\(<a href="(https?:\/\/[^"]+?)\)" target="_blank" rel="noopener">[^<]*<\/a>/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
const _ed=editor;editor=function(){let h=_ed();if(h.indexOf('class="mdv"')>=0){const a=h.indexOf('class="mdv"');h=h.slice(0,a)+mdLinks(h.slice(a))}const p=S.pages.find(x=>x.id===S.page);if(!p||h.indexOf('class="mdv"')<0)return h;
  const songs=songsOf(p);if(!songs.length)return h;let n=0;
  h=h.replace(/<a href="(https?:\/\/(?:music\.|www\.)?youtu(?:\.be|be\.com)\/[^"]*)"/g,(m,u)=>{const v=u.replace(/&amp;/g,'&').match(VRE);if(!v)return m;
    return `<button class="ytp${Q.page===p.id&&Q.list[Q.i]&&Q.list[Q.i].id===v[1]?' on':''}" data-ytp="${n++}" aria-label="Play this song">▶</button>${m}`});
  return h.replace('<div class="mdv"',`<div class="ytbar"><button class="btn sm" data-ytall="0">▶ Play all</button><button class="btn ghost sm" data-ytall="1">⤮ Shuffle</button><span>${songs.length} song${songs.length===1?'':'s'} · tap a name to open it in YouTube Music</span></div><div class="mdv"`)};
/* tidy the link markup out of list snippets */
const clean=t=>unlink(t).replace(/\]\(https?:\/\/\S*\)?/g,'').replace(/\[(?=[^\]]*$)/g,'').replace(/(^|\s)#{1,3}\s+/g,'$1').replace(/(^|\s)[-*•]\s+\[[ xX]\]\s+/g,'$1').replace(/(^|\s)[-*•]\s+(?=\S)/g,'$1').replace(/\*\*(.+?)\*\*/g,'$1');
const _ls=list;list=function(f){return _ls(f).replace(/(<span class="s">)([^<]*)(<\/span>)/g,(m,a,t,b)=>a+clean(t)+b)};
const _rh=renderHome;renderHome=function(){_rh.apply(this,arguments);document.querySelectorAll('#app span.b').forEach(el=>{const c=clean(el.textContent);if(c!==el.textContent)el.textContent=c})};

/* queue + player */
const Q={list:[],i:0,page:null,shuffle:false,order:[]};let P=null,ready=false,pending=null,box=null,state=-1;
function loadApi(){return new Promise(res=>{if(window.YT&&YT.Player)return res();const prev=window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady=()=>{prev&&prev();res()};if(!document.querySelector('script[src*="youtube.com/iframe_api"]')){const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.appendChild(s)}})}
function ui(){
  if(box)return box;box=document.createElement('div');box.className='mp';box.setAttribute('role','region');box.setAttribute('aria-label','Music player');
  box.innerHTML=`<div class="mp-pill" role="button" tabindex="0" aria-label="Open the music player"><span class="mp-eq"><i></i><i></i><i></i></span><b class="mp-pt"></b><span class="mp-go">Resume</span></div>
  <div class="mp-card"><div class="mp-top"><div class="mp-tt"><b class="mp-t">Loading…</b><span class="mp-s"></span></div>
    <button class="mp-ic" data-mp="min" aria-label="Minimise (pauses the music)" title="Minimise">⌄</button><button class="mp-ic" data-mp="close" aria-label="Close the player" title="Close">✕</button></div>
  <div class="mp-v"><div id="mpv"></div></div>
  <div class="mp-c"><button class="mp-ic" data-mp="shuf" aria-label="Shuffle" title="Shuffle">⤮</button><button class="mp-ic" data-mp="prev" aria-label="Previous song">⏮</button>
    <button class="mp-play" data-mp="pp" aria-label="Play or pause">▶</button><button class="mp-ic" data-mp="next" aria-label="Next song">⏭</button>
    <a class="mp-ic mp-yt" target="_blank" rel="noopener" aria-label="Open in YouTube Music" title="Open in YouTube Music">↗</a></div></div>`;
  document.body.appendChild(box);
  box.addEventListener('click',e=>{const b=e.target.closest('[data-mp]');if(e.target.closest('.mp-pill')){expand();return}if(!b)return;
    const a=b.dataset.mp;if(a==='pp')toggle();else if(a==='next')step(1);else if(a==='prev')step(-1);else if(a==='shuf'){Q.shuffle=!Q.shuffle;makeOrder();paint();toast(Q.shuffle?'Shuffle on':'Shuffle off')}
    else if(a==='min')minimise();else if(a==='close')close()});
  box.querySelector('.mp-pill').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();expand()}});
  /* on a laptop, drag the player by its top bar to anywhere on the screen; it remembers where you left it */
  const bar=box.querySelector('.mp-top');bar.classList.add('mp-grab');bar.title='Drag to move';
  bar.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button,a')||box.classList.contains('min')||!movable())return;
    const r=box.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;bar.setPointerCapture(e.pointerId);box.classList.add('drag');e.preventDefault();
    const mv=ev=>place(ev.clientX-dx,ev.clientY-dy),up=()=>{bar.removeEventListener('pointermove',mv);bar.removeEventListener('pointerup',up);bar.removeEventListener('pointercancel',up);box.classList.remove('drag');
      try{localStorage.setItem(POS,JSON.stringify({x:parseFloat(box.style.left),y:parseFloat(box.style.top)}))}catch(er){}};
    bar.addEventListener('pointermove',mv);bar.addEventListener('pointerup',up);bar.addEventListener('pointercancel',up)});
  return box}
const POS='walue-mp-pos',movable=()=>matchMedia('(min-width: 900px) and (pointer: fine)').matches;
function corner(){if(!box)return;['left','top','right','bottom'].forEach(k=>box.style[k]='')}
function place(x,y){const w=box.offsetWidth,h=box.offsetHeight;x=Math.max(8,Math.min(innerWidth-w-8,x));y=Math.max(8,Math.min(innerHeight-h-8,y));
  Object.assign(box.style,{left:x+'px',top:y+'px',right:'auto',bottom:'auto'})}
/* put the player back where it was last left (or the corner) */
function restore(){if(!box||box.classList.contains('min'))return;if(!movable())return corner();let p=null;try{p=JSON.parse(localStorage.getItem(POS)||'null')}catch(e){}
  if(p&&isFinite(p.x)&&isFinite(p.y))requestAnimationFrame(()=>place(p.x,p.y));else corner()}
addEventListener('resize',()=>{if(box&&box.style.left&&!box.classList.contains('min'))place(parseFloat(box.style.left),parseFloat(box.style.top))});
function makeOrder(){const n=Q.list.length,cur=Q.i;Q.order=[...Array(n).keys()];if(Q.shuffle){Q.order=Q.order.filter(x=>x!==cur);for(let i=Q.order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[Q.order[i],Q.order[j]]=[Q.order[j],Q.order[i]]}Q.order.unshift(cur)}}
function paint(){if(!box)return;const s=Q.list[Q.i]||{};const [t,a]=splitTitle(s.title||'');
  box.querySelector('.mp-t').textContent=t;box.querySelector('.mp-s').textContent=(a?a+' · ':'')+`${Q.order.indexOf(Q.i)+1} of ${Q.list.length}`;
  box.querySelector('.mp-pt').textContent=t;box.querySelector('.mp-yt').href=`https://music.youtube.com/watch?v=${s.id}`;
  box.querySelector('[data-mp="shuf"]').classList.toggle('on',Q.shuffle);box.querySelector('.mp-play').textContent=state===1?'❚❚':'▶';
  box.classList.toggle('playing',state===1);
  document.querySelectorAll('.ytp').forEach(b=>b.classList.toggle('on',Q.page===S.page&&+b.dataset.ytp===Q.i));
  try{window.walueMusic&&walueMusic.onChange&&walueMusic.onChange()}catch(e){}}
function splitTitle(t){const m=t.match(/^(.*) by (.+)$/);return m?[m[1],m[2]]:[t,'']}
async function play(i){Q.i=i;const s=Q.list[i];if(!s)return;ui();box.classList.add('show');box.classList.remove('min');document.body.classList.add('mp-open');paint();restore();
  await loadApi();
  if(!P){pending=s.id;P=new YT.Player('mpv',{width:'100%',height:'100%',videoId:s.id,playerVars:{autoplay:1,playsinline:1,rel:0,origin:location.origin},
    events:{onReady:()=>{ready=true;if(pending&&pending!==s.id)P.loadVideoById(pending);pending=null;try{P.playVideo()}catch(e){}},
      onStateChange:e=>{state=e.data;if(e.data===0)step(1,true);paint()},
      onError:()=>{const bad=Q.list[Q.i];toast(`“${splitTitle(bad?bad.title:'')[0]}” can't play here. Skipping.`);setTimeout(()=>step(1,true),700)}}});return}
  if(!ready){pending=s.id;return}P.loadVideoById(s.id)}
function step(d,auto){if(!Q.list.length)return;const k=Q.order.indexOf(Q.i)+d;
  if(k>=Q.order.length){if(auto){state=2;paint();toast('That was the last song');return}return play(Q.order[0])}
  if(k<0)return play(Q.order[Q.order.length-1]);play(Q.order[k])}
function toggle(){if(!P||!ready)return;state===1?P.pauseVideo():P.playVideo()}
function minimise(){if(P&&ready)P.pauseVideo();box.classList.add('min');corner();document.body.classList.remove('mp-open')}
function expand(){box.classList.remove('min');restore();document.body.classList.add('mp-open');if(P&&ready)P.playVideo()}
function close(){if(P){try{P.destroy()}catch(e){}}P=null;ready=false;state=-1;box.remove();box=null;Q.list=[];Q.page=null;document.body.classList.remove('mp-open');
  document.querySelectorAll('.ytp.on').forEach(b=>b.classList.remove('on'))}
function startFrom(p,i,shuffle){Q.list=songsOf(p);Q.page=p.id;Q.shuffle=!!shuffle;Q.i=shuffle?Math.floor(Math.random()*Q.list.length):i;makeOrder();play(Q.i)}

/* taps inside the page view (capture, so tapping ▶ doesn't open the editor) */
window.addEventListener('click',e=>{const b=e.target.closest('[data-ytp],[data-ytall]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();
  const p=S.pages.find(x=>x.id===S.page);if(!p)return;
  if(b.dataset.ytall!==undefined)return startFrom(p,0,b.dataset.ytall==='1');
  const i=+b.dataset.ytp;if(Q.page===p.id&&Q.i===i&&box&&!box.classList.contains('min')){toggle();return}startFrom(p,i,false)},true);
window.walueCloseMusic=()=>{if(box)close()};
/* for the home-screen music pop-up (music.js) */
window.walueMusic={playPage(id,shuffle){const p=S.pages.find(x=>x.id===id);if(p&&songsOf(p).length)startFrom(p,0,!!shuffle)},
  state:()=>{const s=Q.list[Q.i];const [t,a]=s?splitTitle(s.title||''):['',''];return {page:Q.page,id:s&&s.id,title:t,artist:a,playing:state===1,on:!!box}},
  toggle:()=>toggle(),next:()=>step(1),prev:()=>step(-1),onChange:null};
})();
