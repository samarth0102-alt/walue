// YouTube / YouTube Music playlist reader for signed-in Walue users. The API key stays on the server.
const SB='https://wdndkcajtaahqiywbxva.supabase.co',KEY='sb_publishable_H2f7abhoQpX8J_Ky_MWdVg_2xObnQ7X';
const json=(res,code,obj)=>{res.statusCode=code;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(obj))};
const clean=s=>String(s||'').replace(/\s*-\s*Topic$/i,'').trim();
module.exports=async(req,res)=>{
  try{
    const tok=((req.headers.authorization||'').match(/^Bearer\s+(.+)$/i)||[])[1];
    if(!tok)return json(res,401,{error:'Sign in to Walue first'});
    const u=await fetch(SB+'/auth/v1/user',{headers:{apikey:KEY,Authorization:'Bearer '+tok}});
    if(!u.ok)return json(res,401,{error:'Sign in to Walue first'});
    const list=String((req.query&&req.query.list)||'').trim();
    if(!/^[A-Za-z0-9_-]{10,64}$/.test(list))return json(res,400,{error:"That doesn't look like a playlist link"});
    if(/^(RD|LM|LL|WL)/.test(list))return json(res,400,{error:'That\'s an automatic mix or a private list (Liked, Watch later). Share a playlist you made, set to Public or Unlisted.'});
    const K=process.env.YOUTUBE_API_KEY;if(!K)return json(res,500,{error:'Playlist import is not set up yet'});
    const pr=await fetch(`https://www.googleapis.com/youtube/v3/playlists?part=snippet&id=${list}&key=${K}`);const pj=await pr.json();
    if(!pr.ok)return json(res,502,{error:'YouTube said no ('+((pj.error&&pj.error.message)||pr.status)+')'});
    if(!pj.items||!pj.items.length)return json(res,404,{error:"Couldn't find that playlist. It might be private. Set it to Public or Unlisted and try again."});
    const sn=pj.items[0].snippet;const items=[];let page='';
    for(let i=0;i<20;i++){
      const r=await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${list}&key=${K}${page?'&pageToken='+page:''}`);const j=await r.json();
      if(!r.ok)break;
      for(const it of j.items||[]){const s=it.snippet||{};const vid=s.resourceId&&s.resourceId.videoId;const t=s.title||'';
        if(!vid||/^(Private|Deleted) video$/i.test(t))continue;
        items.push({title:t,artist:clean(s.videoOwnerChannelTitle),id:vid})}
      page=j.nextPageToken;if(!page)break;
    }
    json(res,200,{id:list,title:sn.title,owner:clean(sn.channelTitle),count:items.length,items});
  }catch(e){json(res,500,{error:'Something went wrong talking to YouTube'})}
};
