/* Walue music (laptop only): a ♫ button next to + on the home screen. It opens your playlists as covers,
   with a small player underneath, and imports new playlists from YouTube Music or Spotify into any folder.
   Phones don't get it: YouTube's player stops when the screen locks, so music in Walue only works well on a laptop. */
(function(){
const desk=()=>matchMedia('(min-width: 900px) and (pointer: fine)').matches;
const SPRE=/open\.spotify\.com\/(?:intl-[a-z]+\/)?(playlist|album)\/([A-Za-z0-9]{22})/;
const thumb=id=>`https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const songs=p=>window.walueSongsOf?walueSongsOf(p):[];
const lists=()=>S.pages.filter(p=>songs(p).length>=2).sort((a,b)=>String(b.updated_at||'').localeCompare(String(a.updated_at||'')));

document.head.insertAdjacentHTML('beforeend',`<style>
.hbmus{position:absolute;z-index:5;right:88px;bottom:25px;width:44px;height:44px;border-radius:99px;border:1.5px solid var(--wine);background:#F4EEE3;color:var(--wine);display:grid;place-items:center;box-shadow:0 6px 16px rgba(59,18,25,.18);cursor:pointer;transition:transform .2s}
.hbmus:hover{transform:translateY(-2px)}.hbmus.on{background:var(--wine);color:#F4EEE3}
.hbmus .eqd{position:absolute;top:-2px;right:-2px;width:11px;height:11px;border-radius:50%;background:#E9899E;border:2px solid #F4EEE3}
.mpop{position:absolute;z-index:45;right:20px;bottom:84px;width:460px;max-width:calc(100vw - 40px);background:var(--paper);border-radius:22px;box-shadow:0 18px 40px rgba(43,29,26,.3);padding:18px 0 14px;animation:mpopin .22s cubic-bezier(.2,.8,.25,1) both;font-family:'Figtree',sans-serif;color:var(--ink)}
@keyframes mpopin{from{opacity:0;transform:translateY(10px) scale(.98)}}
@media (prefers-reduced-motion:reduce){.mpop{animation:none}}
.mpop .hd{display:flex;align-items:baseline;justify-content:space-between;padding:0 18px;margin-bottom:12px}
.mpop .hd b{font:400 22px 'Young Serif',serif;color:var(--wine)}
.mpop .lnk2{border:0;background:none;font:700 13px 'Figtree',sans-serif;color:var(--wine);padding:10px 0;cursor:pointer}
.mpop .row{display:flex;gap:12px;overflow-x:auto;padding:0 18px 6px;scrollbar-width:thin}
.mpop .cv{flex:none;width:128px;border:0;background:none;padding:0;text-align:left;font:inherit;color:inherit;cursor:pointer}
.mpop .cv i{display:block;width:128px;height:128px;border-radius:14px;background:#E8DFD0 center/cover no-repeat;position:relative;overflow:hidden}
.mpop .cv.on i:after{content:'';position:absolute;inset:0;box-shadow:inset 0 0 0 3px var(--wine);border-radius:14px}
.mpop .cv b{display:block;margin-top:8px;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mpop .cv span{font-size:12px;color:var(--muted)}
.mpop .empty{margin:0 18px;padding:18px;border:1.5px dashed #C9B9A8;border-radius:14px;font-size:14px;color:var(--muted);line-height:1.5}
.mpop .mini{margin:12px 18px 0;display:flex;align-items:center;gap:10px;border-top:1px solid var(--line);padding-top:12px}
.mpop .mini i{flex:none;width:36px;height:36px;border-radius:8px;background:#E8DFD0 center/cover no-repeat}
.mpop .mini .t{flex:1;min-width:0;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mpop .mini .t span{color:var(--muted)}
.mpop .mini button{width:44px;height:44px;border:0;background:none;display:grid;place-items:center;cursor:pointer;border-radius:50%;color:var(--wine)}
.mpop .mini .pp{background:var(--wine);color:#F4EEE3}
.mimp select{height:44px;border:1.5px solid var(--line);border-radius:12px;padding:0 12px;font:inherit;background:var(--paper);color:var(--ink)}
</style>`);
const NOTE='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l11-2v12" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2.5" fill="currentColor"/><circle cx="17.5" cy="16" r="2.5" fill="currentColor"/></svg>';
const PREV='<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6l-9 6 9 6zM21 6l-9 6 9 6z" fill="currentColor"/></svg>';
const NEXT='<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l9 6-9 6zM12 6l9 6-9 6z" fill="currentColor"/></svg>';
const PLAY='<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z" fill="currentColor"/></svg>';
const PAUSE='<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';

/* ---------- the button ---------- */
function button(){let b=$('#hbmus');if(S.open||!desk()||!$('#app .fab')){if(b)b.remove();closePop();return}
  if(!b){b=document.createElement('button');b.id='hbmus';b.className='hbmus';b.setAttribute('aria-label','Your music');b.title='Your music';b.innerHTML=NOTE;
    b.onclick=e=>{e.stopPropagation();$('#mpop')?closePop():openPop()};$('#app').appendChild(b)}
  const st=window.walueMusic?walueMusic.state():{};b.classList.toggle('on',!!$('#mpop'));
  const dot=b.querySelector('.eqd');if(st.playing&&!dot)b.insertAdjacentHTML('beforeend','<span class="eqd" aria-hidden="true"></span>');else if(!st.playing&&dot)dot.remove()}
const _rh=renderHome;renderHome=function(){_rh.apply(this,arguments);button()};
const _rv=renderView;renderView=function(){_rv.apply(this,arguments);button()};
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(S.user)button()},200)});

/* ---------- the pop-up ---------- */
function closePop(){const p=$('#mpop');if(p)p.remove();const b=$('#hbmus');if(b)b.classList.remove('on')}
function drawPop(p){const st=window.walueMusic?walueMusic.state():{},ls=lists();
  p.innerHTML=`<div class="hd"><b>Your music</b><button class="lnk2" data-mu="imp">+ Import</button></div>
  ${ls.length?`<div class="row">${ls.map(x=>{const s=songs(x);return `<button class="cv${st.page===x.id?' on':''}" data-mu="pl" data-id="${x.id}" aria-label="Play ${esc(x.title||'playlist')}"><i style="background-image:url('${thumb(s[0].id)}')"></i><b>${esc(x.title||'Untitled')}</b><span>${s.length} songs</span></button>`}).join('')}</div>`
    :`<p class="empty">No playlists yet. Import one from YouTube Music or Spotify and it shows up here.</p>`}
  ${st.on&&st.id?`<div class="mini"><i style="background-image:url('${thumb(st.id)}')"></i><span class="t"><b>${esc(st.title)}</b>${st.artist?` <span>· ${esc(st.artist)}</span>`:''}</span>
    <button data-mu="prev" aria-label="Previous song">${PREV}</button><button class="pp" data-mu="pp" aria-label="${st.playing?'Pause':'Play'}">${st.playing?PAUSE:PLAY}</button><button data-mu="next" aria-label="Next song">${NEXT}</button></div>`:''}`}
function openPop(){closePop();const p=document.createElement('div');p.id='mpop';p.className='mpop';p.setAttribute('role','dialog');p.setAttribute('aria-label','Your music');
  drawPop(p);$('#app').appendChild(p);$('#hbmus').classList.add('on');
  p.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-mu]');if(!b)return;const k=b.dataset.mu,M=window.walueMusic;
    if(k==='imp'){closePop();openImport()}
    else if(k==='pl'&&M){M.playPage(b.dataset.id,false);setTimeout(()=>{const q=$('#mpop');if(q)drawPop(q)},300)}
    else if(k==='pp'&&M)M.toggle();else if(k==='next'&&M)M.next();else if(k==='prev'&&M)M.prev()});
  const f=p.querySelector('button');if(f)f.focus({preventScroll:true})}
document.addEventListener('click',e=>{if($('#mpop')&&!e.target.closest('#mpop,#hbmus,.mp'))closePop()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#mpop')){closePop();const b=$('#hbmus');if(b)b.focus()}});
const hook=()=>{if(!window.walueMusic)return setTimeout(hook,300);walueMusic.onChange=()=>{button();const q=$('#mpop');if(q)drawPop(q)}};hook();

/* ---------- getting a playlist: YouTube Music or Spotify ---------- */
async function bearer(){const {data}=await sb.auth.getSession();return data&&data.session&&data.session.access_token}
async function getJSON(url,auth){const r=await fetch(url,auth?{headers:{Authorization:'Bearer '+(await bearer())}}:{});const j=await r.json().catch(()=>({error:'Something went wrong'}));if(!r.ok)throw new Error(j.error||'Something went wrong');return j}
/* returns {title, owner, count, src, items:[{id,title,artist}]}; Spotify songs are each found on YouTube */
async function getPlaylist(link,progress){
  const sp=String(link||'').match(SPRE);
  if(sp){const j=await getJSON(`/api/spotify?type=${sp[1]}&id=${sp[2]}`);const out=new Array(j.tracks.length);let done=0,k=0;
    const work=async()=>{while(k<j.tracks.length){const i=k++,t=j.tracks[i];
      try{const r=await getJSON(`/api/spotify?track=${t.sp}&t=${encodeURIComponent(t.title)}&a=${encodeURIComponent(t.artist)}&d=${t.dur||0}`);if(r.id)out[i]={id:r.id,title:t.title,artist:t.artist}}catch(e){}
      done++;progress&&progress(done,j.tracks.length)}};
    await Promise.all([work(),work(),work(),work()]);const items=out.filter(Boolean);
    if(!items.length)throw new Error('Couldn’t find those songs on YouTube. Try again in a bit.');
    return {title:j.title,owner:j.owner,count:items.length,missed:j.tracks.length-items.length,src:`https://open.spotify.com/${sp[1]}/${sp[2]}`,items}}
  const id=window.walueListOf&&walueListOf(link);
  if(!id)throw new Error('Paste a YouTube Music, YouTube or Spotify playlist link.');
  const j=await getJSON('/api/yt?list='+encodeURIComponent(id),true);return Object.assign(j,{src:`https://music.youtube.com/playlist?list=${id}`})}
window.walueGetPlaylist=getPlaylist;window.walueSpotifyRe=SPRE;
const nm=s=>{const a=s.artist,t=String(s.title).replace(/[\[\]]/g,'');if(!a||t.toLowerCase().includes(a.toLowerCase()))return t;return `${t} by ${a}`};
const bodyOf=pl=>`${pl.src}\n\n${pl.items.map(s=>`[${nm(s)}](https://music.youtube.com/watch?v=${s.id})`).join('\n')}`;
window.waluePlaylistBody=bodyOf;

/* import from the home screen: pick the folder it goes in */
function openImport(){
  const fs=S.folders.filter(f=>!f.locked),music=fs.find(f=>/music|songs|playlist/i.test(f.name));
  const d=document.createElement('div');d.className='scrim mimp';d.innerHTML=`<div class="sheet" role="dialog" aria-label="Import a playlist"><h2>Import a playlist</h2>
    <p class="cl-p">Paste a YouTube Music, YouTube or Spotify playlist link. It has to be public (or unlisted on YouTube).</p>
    <input class="txt" id="miU" placeholder="https://open.spotify.com/playlist/… or music.youtube.com/…" inputmode="url" autocomplete="off" aria-label="Playlist link">
    <label for="miF" style="font-size:13px;font-weight:700;color:var(--muted);margin-top:8px">Put it in</label>
    <select id="miF">${fs.map(f=>`<option value="${f.id}"${music&&f.id===music.id?' selected':''}>${esc(f.name)}</option>`).join('')}</select>
    <div class="err" id="miE" role="alert" style="color:#A3332A;font-size:13px;min-height:18px;margin-top:6px"></div>
    <div class="acts"><button class="btn ghost" id="miX">Cancel</button><button class="btn" id="miGo">Import</button></div></div>`;
  $('#app').appendChild(d);const U=$('#miU'),E=$('#miE'),G=$('#miGo');setTimeout(()=>U.focus({preventScroll:true}),50);
  d.addEventListener('click',e=>{if(e.target===d||e.target.id==='miX')d.remove()});
  d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();d.remove()}});
  G.onclick=async()=>{E.textContent='';const fid=$('#miF').value;const tabs=S.tabs.filter(t=>t.folder_id===fid).sort((a,b)=>a.position-b.position);
    if(!fid||!tabs.length){E.textContent='Pick a folder first.';return}
    G.disabled=true;G.textContent='Getting songs…';
    try{const pl=await getPlaylist(U.value.trim(),(n,t)=>{G.textContent=`Finding songs ${n}/${t}…`});G.textContent='Saving…';
      const [pg]=await run(sb.from('walue_pages').insert({folder_id:fid,tab_id:tabs[0].id,title:String(pl.title||'Playlist').slice(0,200),body:bodyOf(pl),entry_date:today()}).select());
      S.pages.unshift(pg);d.remove();toast(`Imported ${pl.count} songs into ${folder(fid).name}${pl.missed?` · ${pl.missed} not found on YouTube`:''}`);openPop()}
    catch(err){E.textContent=err.message||'Couldn’t import that';G.disabled=false;G.textContent='Import'}};
}
})();
