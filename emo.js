/* Walue emotes: type :pog: in a page and it shows as the face. A built-in set, plus your own pictures (only you see them). */
(function(){
if(typeof editor!=='function')return;
const SET={"pog": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\"><circle cx=\"16\" cy=\"16\" r=\"12.5\" fill=\"#FFFDF8\" stroke=\"#3B1219\" stroke-width=\"2\"/><circle cx=\"11.5\" cy=\"13\" r=\"2.2\" fill=\"#3B1219\"/><circle cx=\"20.5\" cy=\"13\" r=\"2.2\" fill=\"#3B1219\"/><ellipse cx=\"16\" cy=\"21\" rx=\"3.2\" ry=\"4\" fill=\"#3B1219\"/><path d=\"M8.5 8.5l3 1.5M23.5 8.5l-3 1.5\" stroke=\"#3B1219\" stroke-width=\"1.8\" stroke-linecap=\"round\"/></svg>", "lol": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\"><circle cx=\"16\" cy=\"16\" r=\"12.5\" fill=\"#FFFDF8\" stroke=\"#3B1219\" stroke-width=\"2\"/><path d=\"M9 13l2.5-2 2.5 2M18 13l2.5-2 2.5 2\" fill=\"none\" stroke=\"#3B1219\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9.5 17.5h13a6.5 6.5 0 0 1-13 0z\" fill=\"#3B1219\"/><path d=\"M6.5 14.5c-1 2-1 3 0 4M25.5 14.5c1 2 1 3 0 4\" stroke=\"#7FB8E0\" stroke-width=\"2\" stroke-linecap=\"round\" fill=\"none\"/></svg>", "cry": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\"><circle cx=\"16\" cy=\"16\" r=\"12.5\" fill=\"#FFFDF8\" stroke=\"#3B1219\" stroke-width=\"2\"/><path d=\"M9.5 12.5h4M18.5 12.5h4\" stroke=\"#3B1219\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><path d=\"M11.5 13.5v9M20.5 13.5v9\" stroke=\"#7FB8E0\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M13 22.5c1.5-1.5 4.5-1.5 6 0\" fill=\"none\" stroke=\"#3B1219\" stroke-width=\"1.8\" stroke-linecap=\"round\"/></svg>", "hmm": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\"><circle cx=\"16\" cy=\"16\" r=\"12.5\" fill=\"#FFFDF8\" stroke=\"#3B1219\" stroke-width=\"2\"/><path d=\"M9 10.5l4 -1.5M19 9.5l4 1\" stroke=\"#3B1219\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><circle cx=\"11.5\" cy=\"13.5\" r=\"1.8\" fill=\"#3B1219\"/><circle cx=\"20.5\" cy=\"13.5\" r=\"1.8\" fill=\"#3B1219\"/><path d=\"M12.5 20.5h6\" stroke=\"#3B1219\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><path d=\"M19 22.5c2.5 0 4.5 1 5 3\" fill=\"none\" stroke=\"#3B1219\" stroke-width=\"1.8\" stroke-linecap=\"round\"/></svg>", "sus": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\"><circle cx=\"16\" cy=\"16\" r=\"12.5\" fill=\"#FFFDF8\" stroke=\"#3B1219\" stroke-width=\"2\"/><path d=\"M9 13h5M18 13h5\" stroke=\"#3B1219\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><circle cx=\"13\" cy=\"14.2\" r=\"1.4\" fill=\"#3B1219\"/><circle cx=\"22\" cy=\"14.2\" r=\"1.4\" fill=\"#3B1219\"/><path d=\"M13 21h6\" stroke=\"#3B1219\" stroke-width=\"1.8\" stroke-linecap=\"round\"/></svg>", "sleep": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\"><circle cx=\"16\" cy=\"16\" r=\"12.5\" fill=\"#FFFDF8\" stroke=\"#3B1219\" stroke-width=\"2\"/><path d=\"M9.5 14c1 1 3 1 4 0M18.5 14c1 1 3 1 4 0\" fill=\"none\" stroke=\"#3B1219\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><ellipse cx=\"16\" cy=\"21\" rx=\"1.8\" ry=\"1.4\" fill=\"#3B1219\"/><path d=\"M22 4h4l-4 4h4\" fill=\"none\" stroke=\"#3B1219\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", "yay": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\"><circle cx=\"16\" cy=\"16\" r=\"12.5\" fill=\"#FFFDF8\" stroke=\"#3B1219\" stroke-width=\"2\"/><path d=\"M9.5 13.5c1-1.5 3-1.5 4 0M18.5 13.5c1-1.5 3-1.5 4 0\" fill=\"none\" stroke=\"#3B1219\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><path d=\"M11 18.5c2.5 3 7.5 3 10 0\" fill=\"none\" stroke=\"#3B1219\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><circle cx=\"9.5\" cy=\"19\" r=\"2\" fill=\"#F0A3B4\" opacity=\".7\"/><circle cx=\"22.5\" cy=\"19\" r=\"2\" fill=\"#F0A3B4\" opacity=\".7\"/></svg>", "dead": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\"><circle cx=\"16\" cy=\"16\" r=\"12.5\" fill=\"#FFFDF8\" stroke=\"#3B1219\" stroke-width=\"2\"/><path d=\"M9.5 11l3.5 3.5M13 11l-3.5 3.5M19 11l3.5 3.5M22.5 11L19 14.5\" stroke=\"#3B1219\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><path d=\"M12.5 21h7\" stroke=\"#3B1219\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><path d=\"M17.5 21v2.5a1.5 1.5 0 0 0 3 0V21\" fill=\"#F0A3B4\" stroke=\"#3B1219\" stroke-width=\"1.4\"/></svg>", "skull": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\"><path d=\"M16 3.5c-6.5 0-11 4.5-11 10.5 0 3.5 1.6 5.6 3.5 6.8V25a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4.2c1.9-1.2 3.5-3.3 3.5-6.8 0-6-4.5-10.5-11-10.5z\" fill=\"#FFFDF8\" stroke=\"#3B1219\" stroke-width=\"2\"/><circle cx=\"11.5\" cy=\"14.5\" r=\"2.8\" fill=\"#3B1219\"/><circle cx=\"20.5\" cy=\"14.5\" r=\"2.8\" fill=\"#3B1219\"/><path d=\"M16 18.5l-1.5 2.5h3z\" fill=\"#3B1219\"/><path d=\"M13 27v-3M16 27v-3M19 27v-3\" stroke=\"#3B1219\" stroke-width=\"1.5\"/></svg>", "fire": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\"><path d=\"M16 3c1 4.5 7.5 7.5 7.5 14.5a7.5 7.5 0 0 1-15 0c0-3.5 2-5.5 3.5-7 0 2.5 1 4 2.5 4.5C14 11 14.5 6.5 16 3z\" fill=\"#FFFDF8\" stroke=\"#3B1219\" stroke-width=\"2\" stroke-linejoin=\"round\"/><path d=\"M16 15c.5 2.5 3.5 3.5 3.5 7a3.5 3.5 0 0 1-7 0c0-2 1.5-3 2-4 .5 1 1 1.5 1.5 1.5 0-1.5-.5-3 0-4.5z\" fill=\"#F0A3B4\"/></svg>", "heart": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\"><path d=\"M16 27s-11-6.5-11-15a6 6 0 0 1 11-3.5A6 6 0 0 1 27 12c0 8.5-11 15-11 15z\" fill=\"#F0A3B4\" stroke=\"#3B1219\" stroke-width=\"2\" stroke-linejoin=\"round\"/><path d=\"M9.5 11.5a2.8 2.8 0 0 1 2.5-2.5\" stroke=\"#FFFFFF\" stroke-width=\"1.8\" stroke-linecap=\"round\" fill=\"none\"/></svg>", "wave": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"32\" height=\"32\" viewBox=\"0 0 32 32\"><circle cx=\"16\" cy=\"16\" r=\"12.5\" fill=\"#FFFDF8\" stroke=\"#3B1219\" stroke-width=\"2\"/><circle cx=\"11.5\" cy=\"13\" r=\"1.8\" fill=\"#3B1219\"/><circle cx=\"20.5\" cy=\"13\" r=\"1.8\" fill=\"#3B1219\"/><path d=\"M12 19c2 2 6 2 8 0\" fill=\"none\" stroke=\"#3B1219\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><path d=\"M26 5.5c1.5 1 2 2.5 1.5 4M3 22c.5 1.5 1.5 2.5 3 3\" fill=\"none\" stroke=\"#3B1219\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><circle cx=\"9.5\" cy=\"19\" r=\"2\" fill=\"#F0A3B4\" opacity=\".7\"/><circle cx=\"22.5\" cy=\"19\" r=\"2\" fill=\"#F0A3B4\" opacity=\".7\"/></svg>"};
const svgUrl=s=>'data:image/svg+xml,'+encodeURIComponent(s);
const BUILT={};Object.keys(SET).forEach(k=>BUILT[k]=svgUrl(SET[k]));
const CODE=/^[a-z0-9_]{2,16}$/;
/* your own emotes live in Walue's file storage; this phone keeps short-lived links to them */
const CK='walue-emotes2';let MINE={},PATHS={};
try{const c=JSON.parse(localStorage.getItem(CK)||'null');if(c&&c.exp>Date.now()){MINE=c.urls||{};PATHS=c.paths||{}}}catch(e){}
try{localStorage.removeItem('walue-emotes')}catch(e){}
let EXP=0;const keep=()=>{try{localStorage.setItem(CK,JSON.stringify({urls:MINE,paths:PATHS,exp:EXP||Date.now()+6*864e5}))}catch(e){}};
const BK='walue-files',TTL=7*86400;
const toBlob=d=>{const [h,b]=d.split(',');const m=(h.match(/data:([^;]+)/)||[])[1]||'image/png';const bin=atob(b);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Blob([u],{type:m})};
const extOf=t=>({'image/webp':'webp','image/png':'png','image/gif':'gif','image/jpeg':'jpg'})[t]||'png';
async function put(code,dataUrl){const blob=toBlob(dataUrl),path=`${S.user.id}/emotes/${code}-${Math.random().toString(36).slice(2,8)}.${extOf(blob.type)}`;
  const r=await sb.storage.from(BK).upload(path,blob,{contentType:blob.type,upsert:false});if(r.error)throw r.error;return path}
const src=c=>MINE[c]||BUILT[c]||'';
/* turn :code: into the picture wherever pages are shown formatted */
window.walueEmo=html=>html.replace(/:([a-z0-9_]{2,16}):/g,(m,c)=>{const u=src(c);return u?`<img class="emo" src="${u}" alt=":${c}:" title=":${c}:" draggable="false">`:m});
const rerender=()=>{if(S.page&&S.mode!=='edit'&&typeof renderView==='function')renderView()};
/* your own emotes come from your account, so they follow you to every device */
let loadedFor='';const moving=new Set();
async function loadMine(force){if(!S.user||!sb||(loadedFor===S.user.id&&!force))return;loadedFor=S.user.id;
  const r=await sb.from('walue_emotes').select('code,img,path').order('created_at');if(r.error){loadedFor='';return}
  const rows=r.data||[];const old=rows.filter(e=>!e.path&&e.img);
  const paths=rows.filter(e=>e.path).map(e=>e.path);const urls={};
  if(paths.length){const s=await sb.storage.from(BK).createSignedUrls(paths,TTL);(s.data||[]).forEach((d,i)=>{if(d&&d.signedUrl)urls[paths[i]]=d.signedUrl})}
  MINE={};PATHS={};rows.forEach(e=>{if(e.path&&urls[e.path]){MINE[e.code]=urls[e.path];PATHS[e.code]=e.path}else if(e.img)MINE[e.code]=e.img});
  EXP=Date.now()+(TTL-3600)*1000;keep();rerender();
  /* emotes saved the old way move into storage, once */
  for(const e of old){if(moving.has(e.code))continue;moving.add(e.code);try{const path=await put(e.code,e.img);const u=await sb.from('walue_emotes').update({path,img:null}).eq('code',e.code);if(u.error)await sb.storage.from(BK).remove([path]);else PATHS[e.code]=path}catch(err){}}
  if(old.length)keep()}
/* once when Walue opens (and again after signing in), not on a timer */
if(typeof window.load==='function'||typeof load==='function'){const _l=window.load;window.load=load=async function(){const r=await _l.apply(this,arguments);loadedFor='';loadMine();return r}}


/* an emote button in the editing toolbar */
const _ed=editor;
editor=function(){const h=_ed();return h.replace('<span style="flex:1"></span><button data-fmt="done"','<button type="button" data-emo aria-label="Emotes" aria-haspopup="dialog" title="Emotes">'+`<img class="emo" src="${BUILT.yay}" alt="">`+'</button><span style="flex:1"></span><button data-fmt="done"')};

const pop=document.createElement('div');pop.className='emo-pop';pop.hidden=true;pop.setAttribute('role','dialog');pop.setAttribute('aria-label','Emotes');document.body.appendChild(pop);
const cell=(c,u)=>`<button type="button" class="emo-c" data-code="${c}" title=":${c}:" aria-label=":${c}:"><img src="${u}" alt=""></button>`;
function drawPop(){const mine=Object.keys(MINE);
  pop.innerHTML=`<p class="emo-h">Emotes <small>type :name: or tap one</small></p><div class="emo-g">${Object.keys(BUILT).map(c=>cell(c,BUILT[c])).join('')}</div>`+
   (mine.length?`<p class="emo-h">Yours</p><div class="emo-g">${mine.map(c=>cell(c,MINE[c])).join('')}</div>`:'')+
   `<button type="button" class="emo-manage" data-emo-manage>${mine.length?'Manage my emotes':'+ Add your own emotes'}</button>`}
function openPop(btn){drawPop();pop.hidden=false;const r=btn.getBoundingClientRect(),w=pop.offsetWidth;pop.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left))+'px';
  const below=r.bottom+8,h=pop.offsetHeight;pop.style.top=(below+h>innerHeight-8?Math.max(8,r.top-h-8):below)+'px';const f=pop.querySelector('button');if(f)f.focus()}
const closePop=()=>{pop.hidden=true};
function insert(code){const t=$('.bodyta');if(!t)return;const v=t.value,a=t.selectionStart??v.length,b=t.selectionEnd??a;
  const pre=a>0&&!/\s/.test(v[a-1])?' ':'',ins=pre+':'+code+': ';t.value=v.slice(0,a)+ins+v.slice(b);const p=a+ins.length;t.setSelectionRange(p,p);
  t.dispatchEvent(new Event('input',{bubbles:true}));t.focus()}
document.addEventListener('mousedown',e=>{if(e.target.closest('[data-emo]'))e.preventDefault()},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-emo]');if(b){e.preventDefault();e.stopPropagation();if(pop.hidden)openPop(b);else closePop();return}
  if(!pop.hidden&&!pop.contains(e.target))closePop()},true);
pop.addEventListener('click',e=>{const c=e.target.closest('[data-code]');if(c){insert(c.dataset.code);closePop();return}
  if(e.target.closest('[data-emo-manage]')){closePop();manage()}});
pop.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();closePop();const t=$('.bodyta');if(t)t.focus()}});

/* My emotes: add a picture, give it a name, delete ones you don't want */
function shrink(file){return new Promise((ok,no)=>{
  const raw=()=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=no;fr.readAsDataURL(file)};
  /* small gifs and webps keep their animation */
  if(/^image\/(gif|webp)$/.test(file.type)&&file.size<=280000)return raw();
  const u=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{const m=128,s=Math.min(1,m/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*s)),h=Math.max(1,Math.round(im.naturalHeight*s));
    const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h);URL.revokeObjectURL(u);
    let d=c.toDataURL('image/webp',.9);if(!/^data:image\/webp/.test(d))d=c.toDataURL('image/png');ok(d)};
  im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('bad'))};im.src=u})}
function manage(){
  const d=document.createElement('div');d.className='scrim emo-scrim';let pic='';
  const list=()=>{const ks=Object.keys(MINE);return ks.length?ks.map(c=>`<span class="emo-mine"><img src="${MINE[c]}" alt=""><b>:${c}:</b><button type="button" data-del="${c}" aria-label="Delete :${c}:" title="Delete">\u2715</button></span>`).join(''):'<p class="cl-p">None yet. Add a WhatsApp sticker, a meme, anything small.</p>'};
  d.innerHTML=`<div class="sheet emo-sheet" role="dialog" aria-label="My emotes"><h2>My emotes</h2>
    <p class="cl-p">Add a picture, give it a name, and type <b>:name:</b> in any page. Only you can see your emotes.</p>
    <div class="emo-add"><button type="button" class="emo-drop" id="emoPick">Drop a picture<br>or tap to pick</button><input type="file" id="emoFile" accept="image/*" hidden>
      <div class="emo-f"><label for="emoCode">Name</label><div class="emo-in">:<input id="emoCode" maxlength="16" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="pogwave">:</div>
      <p class="emo-err" id="emoErr" role="alert"></p><button type="button" class="btn" id="emoAdd">Add emote</button></div></div>
    <p class="emo-h">Yours</p><div class="emo-list" id="emoList">${list()}</div>
    <div class="acts"><span></span><button class="btn ghost" id="emoClose">Done</button></div></div>`;
  $('#app').appendChild(d);
  const err=m=>{$('#emoErr').textContent=m||''};
  const take=async f=>{if(!f)return;if(!/^image\//.test(f.type)){err('Pick a picture file');return}
    try{pic=await shrink(f)}catch(e){err('Couldn\u2019t open that picture');return}
    if(pic.length>390000){pic='';err('That one\u2019s too big. Try a smaller sticker or GIF.');return}
    $('#emoPick').innerHTML=`<img src="${pic}" alt="Your picture">`;err('');
    const c=$('#emoCode');if(!c.value)c.value=String(f.name||'').toLowerCase().replace(/\.[a-z0-9]+$/,'').replace(/[^a-z0-9_]+/g,'').slice(0,16);c.focus()};
  $('#emoPick').onclick=()=>$('#emoFile').click();
  $('#emoFile').onchange=e=>{take(e.target.files[0]);e.target.value=''};
  const dz=$('#emoPick');dz.addEventListener('dragover',e=>{e.preventDefault();dz.classList.add('over')});dz.addEventListener('dragleave',()=>dz.classList.remove('over'));
  dz.addEventListener('drop',e=>{e.preventDefault();dz.classList.remove('over');take(e.dataTransfer.files[0])});
  $('#emoCode').addEventListener('input',e=>{const v=e.target.value.toLowerCase().replace(/[^a-z0-9_]/g,'');if(v!==e.target.value)e.target.value=v;err('')});
  $('#emoAdd').onclick=async()=>{const c=$('#emoCode').value;
    if(!pic){err('Pick a picture first');return}if(!CODE.test(c)){err('Names are 2 to 16 letters, numbers or _');return}
    if(BUILT[c]){err(`:${c}: is one of Walue\u2019s own. Pick another name.`);return}if(MINE[c]){err(`You already have :${c}:`);return}
    const b=$('#emoAdd');b.disabled=true;
    try{let path=null;try{path=await put(c,pic)}catch(e){if(walueIsNet(e)){toast("You're offline. Try again once you're back online.");throw e}}
      const ins=await sb.from('walue_emotes').insert(path?{code:c,path}:{code:c,img:pic});
      if(ins.error){if(path)sb.storage.from(BK).remove([path]);if(walueIsNet(ins.error))toast("You're offline. Try again once you're back online.");else{(window.walueReport||(()=>{}))('emote',ins.error);toast('Walue couldn\u2019t save that emote. It\u2019s been reported.')}throw ins.error}
      MINE[c]=pic;if(path)PATHS[c]=path;keep();
      pic='';$('#emoPick').innerHTML='Drop a picture<br>or tap to pick';$('#emoCode').value='';$('#emoList').innerHTML=list();toast(`Added :${c}:`)}
    catch(e){}finally{b.disabled=false}};
  $('#emoList').addEventListener('click',async e=>{const x=e.target.closest('[data-del]');if(!x)return;const c=x.dataset.del;
    try{await run(sb.from('walue_emotes').delete().eq('code',c));if(PATHS[c])sb.storage.from(BK).remove([PATHS[c]]);delete MINE[c];delete PATHS[c];keep();$('#emoList').innerHTML=list();toast(`Deleted :${c}:`)}catch(e){}});
  const close=()=>{d.remove();rerender()};
  $('#emoClose').onclick=close;d.addEventListener('click',e=>{if(e.target===d)close()});
  d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close()}});
  setTimeout(()=>$('#emoPick').focus(),30)}
window.walueEmotes={manage};
})();
