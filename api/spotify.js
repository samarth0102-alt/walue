// Walue: read a public Spotify playlist or album, and find each song on YouTube (shared with Muffled).
// ?type=playlist|album&id=<22 chars>            -> name, owner, cover and the song list
// ?track=<22 chars>&t=<title>&a=<artist>&d=<s> -> the YouTube video for that song
// ?search=<words>                               -> songs from YouTube Music, for the search box
// Matching tries YouTube Music's own search first, then the official YouTube API.
const send=(res,code,obj,cache)=>{res.statusCode=code;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control',cache||'no-store');res.end(JSON.stringify(obj))};
const ID=/^[A-Za-z0-9]{22}$/;
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const KEEP='public, s-maxage=2592000, stale-while-revalidate=86400';
/* walk the page data until we find the object holding the song list */
function findEntity(o,depth){if(!o||typeof o!=='object'||depth>12)return null;
  if(Array.isArray(o.trackList)&&o.trackList.length)return o;
  for(const k of Object.keys(o)){const r=findEntity(o[k],depth+1);if(r)return r}return null}
const secs=s=>String(s||'').split(':').reduce((a,x)=>a*60+(+x||0),0);
const norm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/\(.*?\)|\[.*?\]|feat\..*$|ft\..*$/g,'').replace(/[^a-z0-9]+/g,' ').trim();

/* ---------- YouTube Music search (unofficial) ---------- */
let ytm=null,DBG=null;
async function ytmConfig(){if(ytm&&Date.now()-ytm.at<6*3600e3)return ytm;
  let v='1.20241202.01.00';
  try{const h=await (await fetch('https://music.youtube.com/',{headers:{'User-Agent':UA,'Accept-Language':'en'}})).text();const m=h.match(/"INNERTUBE_CLIENT_VERSION":"([\d.]+)"/);if(m)v=m[1]}catch(e){}
  ytm={v,at:Date.now()};return ytm}
function collect(o,out,depth){if(!o||typeof o!=='object'||depth>30)return;
  if(o.musicCardShelfRenderer){const r=o.musicCardShelfRenderer,s=JSON.stringify(r.title||{})+JSON.stringify(r.onTap||{});const vid=(s.match(/"videoId":"([A-Za-z0-9_-]{11})"/)||[])[1];
    if(vid)out.push({id:vid,title:((r.title||{}).runs||[]).map(x=>x.text).join(''),meta:((r.subtitle||{}).runs||[]).map(x=>x.text).join(''),dur:0,top:1})}
  if(o.musicResponsiveListItemRenderer){const r=o.musicResponsiveListItemRenderer;
    const vid=(r.playlistItemData&&r.playlistItemData.videoId)||(JSON.stringify(r.overlay||{}).match(/"videoId":"([A-Za-z0-9_-]{11})"/)||[])[1];
    const cols=(r.flexColumns||[]).map(c=>((c.musicResponsiveListItemFlexColumnRenderer||{}).text||{}).runs||[]);
    const title=(cols[0]||[]).map(x=>x.text).join('');const meta=(cols[1]||[]).map(x=>x.text).join('');
    const dur=(meta.match(/(\d+:)?\d+:\d{2}\s*$/)||[])[0];
    if(vid)out.push({id:vid,title,meta,dur:dur?secs(dur.trim()):0});return}
  for(const k of Object.keys(o))collect(o[k],out,depth+1)}
const SONGS='EgWKAQIIAWoMEA4QChADEAQQCRAF';
async function ytmSearch(query,params){const c=await ytmConfig();const body={context:{client:{clientName:'WEB_REMIX',clientVersion:c.v,hl:'en',gl:'IN'}},query};if(params)body.params=params;
  const r=await fetch('https://music.youtube.com/youtubei/v1/search?prettyPrint=false',{method:'POST',headers:{'Content-Type':'application/json','User-Agent':UA,'Origin':'https://music.youtube.com','Referer':'https://music.youtube.com/'},body:JSON.stringify(body)});
  if(!r.ok)throw new Error('ytm '+r.status);const out=[];collect(await r.json(),out,0);return out}
async function viaMusic(t,a,d){let out=await ytmSearch(t+' '+a,SONGS);if(DBG)DBG.push({songs:out.slice(0,6)});
  if(!out.length){out=await ytmSearch(t+' '+a);if(DBG)DBG.push({all:out.slice(0,6)})}
  if(!out.length)return null;
  /* prefer a result whose length and title line up with the Spotify song */
  const nt=norm(t),na=norm(a.split(',')[0]);
  const score=x=>(d&&x.dur?Math.max(0,20-Math.abs(x.dur-d)):10)+(norm(x.title)===nt?15:norm(x.title).includes(nt)||nt.includes(norm(x.title))?8:0)+(na&&norm(x.meta).includes(na)?10:0)+(/^Song\b/.test(x.meta)?12:/^Video\b/.test(x.meta)?-6:0);
  return out.slice(0,6).sort((x,y)=>score(y)-score(x))[0].id}

/* ---------- official YouTube API (fallback, costs quota) ---------- */
async function viaApi(t,a){const K=process.env.YOUTUBE_API_KEY;if(!K)return null;
  const r=await fetch(`https://www.googleapis.com/youtube/v3/search?part=id&type=video&videoCategoryId=10&maxResults=1&q=${encodeURIComponent(t+' '+a)}&key=${K}`);
  if(!r.ok)throw new Error('api '+r.status);const j=await r.json();return ((j.items||[])[0]||{}).id&&j.items[0].id.videoId||null}

module.exports=async(req,res)=>{
  const q=req.query||{};
  try{
    if(q.search!=null){const w=String(q.search).trim().slice(0,100);if(!w)return send(res,200,{items:[]});
      let out;try{out=await ytmSearch(w,SONGS)}catch(e){return send(res,503,{error:'YouTube Music search isn’t answering right now'})}
      const items=[],seen=new Set();
      for(const x of out){if(seen.has(x.id))continue;seen.add(x.id);const p=x.meta.split(' • ').map(z=>z.trim()).filter(Boolean);
        const dur=/^(\d+:)?\d+:\d{2}$/.test(p[p.length-1]||'')?secs(p.pop()):0;
        items.push({id:x.id,title:x.title,artist:p[0]||'',album:p.length>1?p[1]:'',dur});if(items.length>=10)break}
      return send(res,200,{items},'public, s-maxage=86400')}
    if(q.track){const sp=String(q.track);if(!ID.test(sp))return send(res,400,{error:'Bad song id'});
      const t=String(q.t||'').slice(0,200),a=String(q.a||'').slice(0,200),d=+q.d||0;if(!t)return send(res,400,{error:'Missing song name'});
      DBG=q.debug?[]:null;let id=null,via='music';
      try{id=await viaMusic(t,a,d)}catch(e){id=null}
      if(!id){via='api';try{id=await viaApi(t,a)}catch(e){return send(res,503,{error:'Matching is busy, try again later'})}}
      return send(res,200,DBG?{id,via,cands:DBG}:{id,via},DBG?'no-store':id?KEEP:'public, s-maxage=86400')}
    const type=q.type==='album'?'album':'playlist',id=String(q.id||'');
    if(!ID.test(id))return send(res,400,{error:"That doesn't look like a Spotify link"});
    const r=await fetch(`https://open.spotify.com/embed/${type}/${id}`,{headers:{'User-Agent':UA,'Accept-Language':'en'}});
    if(r.status===404)return send(res,404,{error:"Couldn't find that on Spotify. It might be private."});
    if(!r.ok)return send(res,502,{error:'Spotify didn’t answer. Try again in a bit.'});
    const html=await r.text();const m=html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if(!m)return send(res,502,{error:'Couldn’t read that Spotify page'});
    const e=findEntity(JSON.parse(m[1]),0);
    if(!e)return send(res,404,{error:'That playlist looks empty or private'});
    const srcs=(e.coverArt&&e.coverArt.sources)||(e.visualIdentity&&e.visualIdentity.image)||[];
    const cover=(srcs.slice().sort((x,y)=>(y.width||y.maxWidth||0)-(x.width||x.maxWidth||0))[0]||{}).url||'';
    const tracks=e.trackList.map(t=>{const sp=(String(t.uri||'').match(/^spotify:track:([A-Za-z0-9]{22})$/)||[])[1];
      return sp&&{sp,title:String(t.title||'').slice(0,200),artist:String(t.subtitle||'').replace(/ /g,' ').slice(0,200),dur:Math.round((+t.duration||0)/1000)}}).filter(Boolean);
    send(res,200,{type,id,title:String(e.name||e.title||'Spotify playlist'),owner:String(e.subtitle||(e.authors&&e.authors[0]&&e.authors[0].name)||'Spotify').replace(/ /g,' '),cover:/^https:\/\//.test(cover)?cover:'',tracks},'public, s-maxage=600');
  }catch(err){send(res,500,{error:'Something went wrong reading Spotify'})}
};
