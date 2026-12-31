// Walue offline helper: caches the app files so it opens without internet, and receives shared items.
const C='walue-v29';
const SHELL=['/','/walue.css','/art.js','/sam.js','/app.js','/wm.css','/wm.js','/ext.css','/ext.js','/files.css','/files.js','/bin.css','/bin.js','/share.js','/share.css','/yt.js','/pw.js','/starter.js','/player.js','/li.js','/tabs.js','/voice.js','/lock.js','/acct.js','/extra.css','/tex.css','/emo.css','/emo.js','/errs.js','/sync.js','/rel.css','/friends.js','/music.js','/back.js','/welcome.js','/manifest.webmanifest','/x-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
/* Share to Walue: the phone's share sheet POSTs here; stash it and open the app */
async function takeShare(req){
  const fd=await req.formData();const c=await caches.open('walue-share');const files=fd.getAll('files').filter(f=>f&&f.size);
  const meta={title:fd.get('title')||'',text:fd.get('text')||'',url:fd.get('url')||'',at:Date.now(),files:files.map((f,i)=>({key:'/__share/'+Date.now()+'-'+i,name:f.name||('shared-'+(i+1)),type:f.type||'application/octet-stream'}))};
  for(let i=0;i<files.length;i++)await c.put(meta.files[i].key,new Response(files[i],{headers:{'Content-Type':meta.files[i].type}}));
  await c.put('/__share/meta',new Response(JSON.stringify(meta),{headers:{'Content-Type':'application/json'}}));
  return Response.redirect('/?shared=1',303);
}
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method==='POST'&&new URL(req.url).pathname==='/share-target'){e.respondWith(takeShare(req).catch(()=>Response.redirect('/?shared=0',303)));return}
  if(req.method!=='GET')return;const u=new URL(req.url);
  if(u.origin===location.origin){e.respondWith(fetch(req).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(req,cp));return r}).catch(()=>caches.match(req).then(r=>r||caches.match('/'))));}
  else if(/cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(u.host)){e.respondWith(caches.match(req).then(r=>r||fetch(req).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(req,cp));return res})));}
});
