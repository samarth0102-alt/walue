/* YouTube Music / YouTube playlists: import the songs into a page, and re-sync later */
(function(){
const LISTRE=/(?:youtube\.com|youtu\.be)\/[^\s]*[?&]list=([A-Za-z0-9_-]{10,64})/;
const listOf=s=>{const m=String(s||'').match(LISTRE);return m?m[1]:null};
const pUrl=id=>`https://music.youtube.com/playlist?list=${id}`;
async function fetchList(id){
  const {data}=await sb.auth.getSession();const t=data&&data.session&&data.session.access_token;
  const r=await fetch('/api/yt?list='+encodeURIComponent(id),{headers:{Authorization:'Bearer '+t}});
  const j=await r.json().catch(()=>({error:'Something went wrong'}));if(!r.ok)throw new Error(j.error||'Something went wrong');return j;
}
const name=s=>{const a=s.artist,t=s.title.replace(/[\[\]]/g,'');if(!a||t.toLowerCase().includes(a.toLowerCase()))return t;return `${t} by ${a}`};
const line=s=>`[${name(s)}](https://music.youtube.com/watch?v=${s.id})`;
const norm=l=>l.trim().replace(/^\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)$/,'$1');
const bodyFor=(pl,before)=>`${before?before.replace(/\s+$/,'')+'\n\n':''}${pl.src||pUrl(pl.id)}\n\n${pl.items.map(line).join('\n')}`;

/* "♫ Playlist" next to Import in every folder */
const _list=list;list=function(f){return _list(f).replace('<button class="btn ghost" data-act2="import">Import</button>','<button class="btn ghost" data-act2="import">Import</button><button class="btn ghost" data-act2="ytimp" title="Import a YouTube Music or Spotify playlist">♫ Playlist</button>')};
function openImport(){
  const t=S.tabs.find(x=>x.id===S.tab);
  const d=document.createElement('div');d.className='scrim';d.innerHTML=`<div class="sheet" role="dialog" aria-label="Import a playlist"><h2>Import a playlist</h2>
    <p class="cl-p">Paste a YouTube Music, YouTube or Spotify playlist link. Every song goes onto one page in <b>${esc(folder(S.open).name)} · ${esc(t?t.name:'')}</b>, and you can sync it again any time. The playlist needs to be <b>Public</b> (or <b>Unlisted</b> on YouTube).</p>
    <input class="txt" id="ytU" placeholder="music.youtube.com/playlist?list=… or open.spotify.com/playlist/…" inputmode="url" autocomplete="off">
    <div class="err" id="ytE" style="color:#A3332A;font-size:13px;min-height:18px;margin-top:6px"></div><div id="ytP"></div>
    <div class="acts"><button class="btn ghost" id="ytX">Cancel</button><button class="btn" id="ytGo">Get songs</button></div></div>`;
  $('#app').appendChild(d);const U=$('#ytU'),E=$('#ytE'),P=$('#ytP'),G=$('#ytGo');let pl=null;setTimeout(()=>U.focus(),50);
  d.addEventListener('click',e=>{if(e.target===d||e.target.id==='ytX')d.remove()});
  U.addEventListener('input',()=>{pl=null;P.innerHTML='';G.textContent='Get songs';E.textContent=''});
  G.onclick=async()=>{
    if(pl){G.disabled=true;G.textContent='Saving…';try{
        const [pg]=await run(sb.from('walue_pages').insert({folder_id:S.open,tab_id:S.tab,title:pl.title.slice(0,200),body:bodyFor(pl),entry_date:today()}).select());
        S.pages.unshift(pg);d.remove();S.page=pg.id;S.mode='view';renderView();toast(`Imported ${pl.count} songs`)}catch(err){G.disabled=false;G.textContent='Save page'}return}
    if(window.walueSpotifyRe&&walueSpotifyRe.test(U.value)){G.disabled=true;G.textContent='Getting songs…';E.textContent='';
      try{pl=await walueGetPlaylist(U.value.trim(),(n,t)=>{G.textContent=`Finding songs ${n}/${t}…`});
        P.innerHTML=`<div class="sh-prev"><div><b>${esc(pl.title)}</b> · ${pl.count} song${pl.count===1?'':'s'}${pl.owner?' · by '+esc(pl.owner):''}${pl.missed?` · ${pl.missed} not on YouTube`:''}</div>${pl.items.slice(0,6).map(s=>`<div>${esc(name(s))}</div>`).join('')}${pl.count>6?`<div>…and ${pl.count-6} more</div>`:''}</div>`;
        G.textContent='Save page'}catch(err){E.textContent=err.message;pl=null;G.textContent='Get songs'}
      G.disabled=false;return}
    const id=listOf(U.value);if(!id){E.textContent="That doesn't look like a playlist link. Open the playlist, tap Share → Copy link, and paste it here.";return}
    G.disabled=true;G.textContent='Getting songs…';E.textContent='';
    try{pl=await fetchList(id);
      P.innerHTML=`<div class="sh-prev"><div><b>${esc(pl.title)}</b> · ${pl.count} song${pl.count===1?'':'s'}${pl.owner?' · by '+esc(pl.owner):''}</div>${pl.items.slice(0,6).map(s=>`<div>${esc(name(s))}</div>`).join('')}${pl.count>6?`<div>…and ${pl.count-6} more</div>`:''}</div>`;
      G.textContent='Save page'}
    catch(err){E.textContent=err.message;pl=null;G.textContent='Get songs'}
    G.disabled=false};
}
document.addEventListener('click',e=>{if(e.target.closest('[data-act2="ytimp"]'))openImport()});

/* "↻ Sync songs" on any page that has a playlist link */
const _ed=editor;editor=function(){let h=_ed();const p=S.pages.find(x=>x.id===S.page);if(!p||!listOf(p.body))return h;
  return h.replace('<span class="status" id="status">',`<button class="btn ghost sm" data-act2="ytsync" title="Pull the latest songs from the playlist">↻ Sync songs</button><span class="status" id="status">`)};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act2="ytsync"]');if(!b)return;
  const p=S.pages.find(x=>x.id===S.page);if(!p)return;if(S.dirty===p.id)await flush();const id=listOf(p.body);b.disabled=true;b.textContent='Syncing…';
  try{const pl=await fetchList(id);const i=p.body.search(LISTRE);const lineStart=p.body.lastIndexOf('\n',i)+1;const before=p.body.slice(0,lineStart);
    const old=new Set(p.body.slice(lineStart).split('\n').map(norm).filter(Boolean));
    const body=bodyFor(pl,before);const added=pl.items.map(name).filter(s=>!old.has(s)).length;
    await run(sb.from('walue_pages').update({body,updated_at:new Date().toISOString(),title:p.title||pl.title}).eq('id',p.id));
    p.body=body;if(!p.title)p.title=pl.title;p.updated_at=new Date().toISOString();S.mode='view';renderView();
    toast(added?`Synced · ${added} new song${added===1?'':'s'}`:'Already up to date')}
  catch(err){b.disabled=false;b.textContent='↻ Sync songs';toast(err.message)}});
window.walueListOf=listOf;
})();
