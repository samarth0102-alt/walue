/* Walue attachments: photos and PDFs on any page */
(function(){
const B='walue-files',MAX=25*1024*1024,OK=/^(image\/(jpeg|png|webp|gif|heic|heif)|application\/pdf)$/,IMG=/^image\/(jpeg|png|webp|gif|heic|heif)$/;
S.files=[];
const filesOf=pid=>S.files.filter(f=>f.page_id===pid).sort((a,b)=>a.created_at.localeCompare(b.created_at));
const ext=n=>((String(n).match(/\.([a-z0-9]{1,6})$/i)||[])[1]||'').toLowerCase();
const kind=f=>{const m=f.mime||'',e=ext(f.name);if(IMG.test(m))return 'image';if(m==='application/pdf'||e==='pdf')return 'pdf';
  if(/wordprocessingml|msword/.test(m)||/^(docx?|odt|rtf)$/.test(e))return 'word';if(/presentationml|powerpoint/.test(m)||/^(pptx?|odp|key)$/.test(e))return 'slides';
  if(/spreadsheetml|ms-excel/.test(m)||/^(xlsx?|ods|csv)$/.test(e))return 'sheet';if(/^text\//.test(m)||/^(txt|md|json|py|js|ts|java|c|cpp|html|css|sql|tex)$/.test(e))return 'text';
  if(/^audio\//.test(m))return 'audio';if(/^video\//.test(m))return 'video';if(/^(zip|rar|7z)$/.test(e))return 'zip';return 'file'};
const BADGE={pdf:['PDF','#C4613F','#FBE6DC'],word:['DOC','#2B5797','#DDE7F5'],slides:['PPT','#C8502A','#FBE3D6'],sheet:['XLS','#1E7145','#DCEFE3'],text:['TXT','#5B4C46','#EEE6DA'],audio:['AUDIO','#7A3E8E','#EEDFF3'],video:['VIDEO','#8E2F4A','#F5DDE4'],zip:['ZIP','#6B5B2E','#F1E8CC'],file:['FILE','#5B4C46','#EEE6DA']};
const kb=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
window.walueFileText=pid=>filesOf(pid).map(f=>f.name+' '+(f.text||'').slice(0,20000)).join(' ');
window.walueFileList=pid=>{const fs=filesOf(pid);return fs.length?'Attachments: '+fs.map(f=>f.name).join(', ')+'\n\n':''};

/* data */
async function loadFiles(){const r=await sb.from('walue_files').select('*');if(!r.error)S.files=r.data||[]}
const _load=load;load=async function(){await _load();await loadFiles()};
document.addEventListener('visibilitychange',async()=>{if(document.hidden||!S.user)return;const before=S.files.map(f=>f.id).join();await loadFiles();
  if(S.files.map(f=>f.id).join()!==before&&S.open&&S.page&&S.mode!=='edit')renderView()});

/* signed urls (cached ~50 min) */
const urlC={};
async function urls(paths){const now=Date.now(),need=paths.filter(p=>p&&!(urlC[p]&&urlC[p].t>now));
  if(need.length){const {data}=await sb.storage.from(B).createSignedUrls(need,3600);(data||[]).forEach((d,i)=>{if(d&&d.signedUrl)urlC[need[i]]={u:d.signedUrl,t:now+3000e3}})}
  return paths.map(p=>urlC[p]&&urlC[p].u)}

/* editor: attachments strip */
const _editor=editor;
editor=function(){
  let h=_editor();const p=S.pages.find(x=>x.id===S.page);if(!p)return h;
  const fs=filesOf(p.id);
  const tiles=fs.map(f=>{const del=S.fileArm===f.id;const x=`<button class="att-del ${del?'arm':''}" data-fdel="${f.id}" aria-label="${del?'Tap again to delete '+esc(f.name):'Delete '+esc(f.name)}">${del?'Delete?':'✕'}</button>`;
    const k=kind(f);if(k!=='image'){const [lb,fg,bg]=BADGE[k]||BADGE.file;const cnt=f.pages?(k==='slides'?f.pages+' slide':k==='sheet'?f.pages+' sheet':f.pages+' page')+(f.pages>1?'s':'')+' · ':'';
      return `<div class="att-t pdf" style="background:${bg}"><button class="att-open" data-fopen="${f.id}" aria-label="Open ${esc(f.name)}"><span class="pi" style="background:${fg}">${lb}</span><span class="pn">${esc(f.name)}</span><span class="pm">${cnt}${kb(f.size)}</span></button>${x}</div>`}
    return `<div class="att-t img"><button class="att-open" data-fopen="${f.id}" aria-label="View ${esc(f.name)}"><img data-thumb="${f.id}" alt="${esc(f.name)}"><span class="ph">${esc(f.name)}</span></button>${x}</div>`}).join('');
  const up=(S.uploading||[]).filter(u=>u.page===p.id).map(u=>`<div class="att-t up"><span class="spin"></span><span class="pn">${esc(u.name)}</span><span class="pm">${esc(u.state)}</span></div>`).join('');
  const strip=`<div class="att" aria-label="Attachments">${tiles}${up}<label class="att-add" title="Add photos, PDFs, docs, slides or any file"><input type="file" id="attin" multiple hidden><span class="ai">＋</span><span>Add file</span></label></div>`;
  const at=['<div class="fmt"','<div class="mdv"','<textarea class="bodyta"'].map(k=>h.indexOf(k)).filter(i=>i>=0).sort((a,b)=>a-b)[0];
  return at>=0?h.slice(0,at)+strip+h.slice(at):h+strip;
};
const _rv=renderView;renderView=function(){_rv();hydrate()};
async function hydrate(){const imgs=[...document.querySelectorAll('img[data-thumb]')];if(!imgs.length)return;
  const fs=imgs.map(i=>S.files.find(f=>f.id===i.dataset.thumb));const us=await urls(fs.map(f=>f&&(f.ai_path||f.path)));
  imgs.forEach((im,i)=>{if(us[i]){im.src=us[i];im.onerror=()=>im.closest('.att-t').classList.add('noimg')}else im.closest('.att-t').classList.add('noimg')})}

/* list rows: paperclip count */
const _list=list;
list=function(f){return _list(f).replace(/<button class="row" data-act="page" data-id="([^"]+)"([^>]*)><span class="t">/g,(m,id,rest)=>{const n=filesOf(id).length;return n?`<button class="row" data-act="page" data-id="${id}"${rest}><span class="t"><span class="clip" aria-label="${n} attachment${n>1?'s':''}">📎${n>1?n:''}</span>`:m})};

/* upload */
function scaled(file){return new Promise(res=>{const img=new Image();const u=URL.createObjectURL(file);
  img.onload=()=>{const W=img.naturalWidth,H=img.naturalHeight,k=Math.min(1,1568/Math.max(W,H));const c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>res({blob:b,w:W,h:H}),'image/jpeg',.85)};
  img.onerror=()=>{URL.revokeObjectURL(u);res(null)};img.src=u})}
/* photos are shrunk before upload so they take ~10x less space: longest side 2048px, JPEG at 85%.
   Screenshots stay PNG, GIFs and small images are untouched, and nothing changes if it wouldn't save space.
   "Keep photos at full quality" in Me turns this off on this device. Also drops hidden location data from photos. */
const LONG=2048,KEEP_KEY='walue-keep-original';
function shrink(file,mime){return new Promise(res=>{
  let keep=false;try{keep=localStorage.getItem(KEEP_KEY)==='1'}catch(e){}
  if(keep||!/^image\/(jpeg|png|webp|heic|heif)$/.test(mime))return res(null);
  const img=new Image(),u=URL.createObjectURL(file);
  img.onload=()=>{URL.revokeObjectURL(u);const W=img.naturalWidth,H=img.naturalHeight,png=mime==='image/png',big=Math.max(W,H)>LONG;
    if(!W||!H||(!big&&(png||file.size<=1.5*1024*1024)))return res(null);
    const k=Math.min(1,LONG/Math.max(W,H)),c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);
    const g=c.getContext('2d');if(!png){g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height)}g.imageSmoothingQuality='high';g.drawImage(img,0,0,c.width,c.height);
    const outMime=png?'image/png':'image/jpeg';
    c.toBlob(b=>{if(!b||b.size>=file.size)return res(null);res({blob:b,mime:outMime,ex:png?'png':'jpg'})},outMime,.85)};
  img.onerror=()=>{URL.revokeObjectURL(u);res(null)};img.src=u})}
let pdfjs=null;
async function pdfText(file){
  if(!pdfjs){pdfjs=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs'}
  const doc=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;let out='';
  for(let i=1;i<=Math.min(doc.numPages,300)&&out.length<300000;i++){const tc=await(await doc.getPage(i)).getTextContent();out+=tc.items.map(t=>t.str+(t.hasEOL?'\n':' ')).join('')+'\n\n'}
  return {pages:doc.numPages,text:out.replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim().slice(0,300000)||null}}
function loadScript(src,global){return window[global]?Promise.resolve(window[global]):new Promise((ok,no)=>{const sc=document.createElement('script');sc.src=src;sc.onload=()=>ok(window[global]);sc.onerror=no;document.head.appendChild(sc)})}
const xmlText=(x,tag)=>{const out=[];const re=new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+tag+'>','g');let m;while(m=re.exec(x))out.push(m[1]);return out.map(t=>t.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&'))};
const natural=(a,b)=>(+(a.match(/(\d+)\.xml$/)||[0,0])[1])-(+(b.match(/(\d+)\.xml$/)||[0,0])[1]);
async function officeText(file,k){
  const e=ext(file.name);
  if(k==='text'||e==='csv'){const t=await file.text();return {text:t.slice(0,300000)||null,pages:null}}
  if(k==='word'&&e==='docx'){const mm=await loadScript('https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js','mammoth');const r=await mm.extractRawText({arrayBuffer:await file.arrayBuffer()});return {text:(r.value||'').replace(/\n{3,}/g,'\n\n').trim().slice(0,300000)||null,pages:null}}
  if((k==='slides'&&e==='pptx')||(k==='sheet'&&e==='xlsx')){
    const JSZip=await loadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js','JSZip');const z=await JSZip.loadAsync(await file.arrayBuffer());
    if(k==='slides'){const names=Object.keys(z.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).sort(natural);let out='';
      for(let i=0;i<names.length&&out.length<300000;i++){const x=await z.file(names[i]).async('string');const paras=x.split(/<\/a:p>/).map(p=>xmlText(p,'a:t').join('')).filter(t=>t.trim());
        const nn=names[i].replace('slides/slide','notesSlides/notesSlide');let notes='';if(z.file(nn)){const nx=await z.file(nn).async('string');notes=nx.split(/<\/a:p>/).map(p=>xmlText(p,'a:t').join('')).filter(t=>t.trim()&&!/^\d+$/.test(t.trim())).join('\n')}
        out+=`--- Slide ${i+1} ---\n${paras.join('\n')}${notes?'\n[Notes] '+notes:''}\n\n`}
      return {text:out.trim().slice(0,300000)||null,pages:names.length}}
    const ss=z.file('xl/sharedStrings.xml')?(await z.file('xl/sharedStrings.xml').async('string')).split(/<\/si>/).map(si=>xmlText(si,'t').join('')):[];
    let wbNames=[];if(z.file('xl/workbook.xml')){const wb=await z.file('xl/workbook.xml').async('string');wbNames=[...wb.matchAll(/<sheet[^>]*name="([^"]*)"/g)].map(m=>m[1])}
    const sheets=Object.keys(z.files).filter(n=>/^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort(natural);let out='';
    for(let i=0;i<sheets.length&&out.length<300000;i++){const x=await z.file(sheets[i]).async('string');const rows=x.split(/<\/row>/).map(r=>[...r.matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)].map(c=>{const t=(c[1].match(/t="(\w+)"/)||[])[1];const v=(c[2]&&(c[2].match(/<v>([\s\S]*?)<\/v>/)||[])[1])||(c[2]&&xmlText(c[2],'t').join(''))||'';return t==='s'?(ss[+v]||''):v}).join('\t')).filter(r=>r.replace(/\t/g,'').trim());
      out+=`--- Sheet: ${wbNames[i]||'Sheet '+(i+1)} ---\n${rows.join('\n')}\n\n`}
    return {text:out.trim().slice(0,300000)||null,pages:sheets.length}}
  return {text:null,pages:null}}
async function addFiles(list){
  const p=S.pages.find(x=>x.id===S.page);if(!p)return;S.uploading=S.uploading||[];
  for(let file of list){
    let mime=file.type||(/\.pdf$/i.test(file.name)?'application/pdf':/\.(heic|heif)$/i.test(file.name)?'image/heic':'application/octet-stream');
    if(!file.size){toast(`${file.name} is empty`);continue}
    if(file.size>MAX){toast(`${file.name} is over 25 MB`);continue}
    const u={page:p.id,name:file.name||'Pasted image',state:'Preparing…'};S.uploading.push(u);renderView();
    try{
      if(kind({mime,name:file.name})==='image'){u.state='Shrinking photo…';renderView();const sm=await shrink(file,mime);
        if(sm){const base=(file.name||'Photo').replace(/\.[a-z0-9]{1,6}$/i,'');file=new File([sm.blob],base+'.'+sm.ex,{type:sm.mime});mime=sm.mime}}
      const k=kind({mime,name:file.name}),id=crypto.randomUUID(),ex=ext(file.name)||(mime==='application/pdf'?'pdf':(mime.split('/')[1]||'bin').replace('jpeg','jpg').replace(/[^a-z0-9]/gi,'').slice(0,6));
      const path=`${S.user.id}/${p.id}/${id}.${ex}`;let ai=null,w=null,h=null,pages=null,text=null;
      if(k==='image'){const s=await scaled(file);if(s&&s.blob){w=s.w;h=s.h;ai={path:path+'.ai.jpg',blob:s.blob}}}
      else if(k==='pdf'){u.state='Reading PDF…';renderView();try{const t=await pdfText(file);pages=t.pages;text=t.text}catch(e){console.warn('pdf text',e)}}
      else if(['word','slides','sheet','text'].includes(k)){u.state='Reading…';renderView();try{const t=await officeText(file,k);pages=t.pages;text=t.text}catch(e){console.warn('doc text',e)}}
      u.state='Uploading…';renderView();
      let r=await sb.storage.from(B).upload(path,file,{contentType:mime,upsert:false});if(r.error)throw r.error;
      if(ai){r=await sb.storage.from(B).upload(ai.path,ai.blob,{contentType:'image/jpeg',upsert:false});if(r.error)ai=null}
      const name=(file.name&&file.name!=='image.png'?file.name:`Photo ${new Date().toLocaleDateString('en-GB')}.${ex}`).slice(0,180);
      const ins=await sb.from('walue_files').insert({page_id:p.id,name,path,ai_path:ai?ai.path:null,mime,size:file.size,width:w,height:h,pages,text}).select();
      if(ins.error){await sb.storage.from(B).remove([path].concat(ai?[ai.path]:[]));throw ins.error}
      S.files.push(ins.data[0]);
    }catch(e){console.error(e);toast(`Couldn't upload ${u.name}`)}
    S.uploading=S.uploading.filter(x=>x!==u);if(S.page===p.id)renderView();
  }
}
document.addEventListener('change',e=>{if(e.target.id==='attin'&&e.target.files.length){const fl=[...e.target.files];e.target.value='';addFiles(fl)}});
document.addEventListener('paste',e=>{if(!S.page||!e.clipboardData)return;const fl=[...e.clipboardData.files];if(!fl.length)return;e.preventDefault();addFiles(fl)});
document.addEventListener('dragover',e=>{if(S.page&&e.dataTransfer&&[...e.dataTransfer.types].includes('Files')){e.preventDefault();document.body.classList.add('dropping')}});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('dropping')});
document.addEventListener('drop',e=>{document.body.classList.remove('dropping');if(!S.page||!e.dataTransfer||!e.dataTransfer.files.length)return;e.preventDefault();addFiles([...e.dataTransfer.files])});

/* open / view / delete */
document.addEventListener('click',async e=>{
  const o=e.target.closest('[data-fopen]');
  if(o){const f=S.files.find(x=>x.id===o.dataset.fopen);if(!f)return;
    const k=kind(f);
    if(k!=='image'){const w=window.open('about:blank','_blank');let u=null;
      if(k==='pdf'){[u]=await urls([f.path])}else{const r=await sb.storage.from(B).createSignedUrl(f.path,3600,{download:f.name});u=r.data&&r.data.signedUrl}
      if(u){if(w)w.location=u;else location.href=u}else{w&&w.close();toast("Couldn't open that file")}return}
    viewer(f);return}
  const d=e.target.closest('[data-fdel]');
  if(d){e.stopPropagation();const id=d.dataset.fdel;if(S.fileArm!==id){S.fileArm=id;renderView();clearTimeout(S.fileArmT);S.fileArmT=setTimeout(()=>{if(S.fileArm===id){S.fileArm=null;if(S.page)renderView()}},4000);return}
    const f=S.files.find(x=>x.id===id);S.fileArm=null;if(!f)return;
    const r=await sb.from('walue_files').delete().eq('id',id);if(r.error){toast("Couldn't delete it");return}
    sb.storage.from(B).remove([f.path].concat(f.ai_path?[f.ai_path]:[]));S.files=S.files.filter(x=>x.id!==id);renderView();toast('Attachment deleted');return}
},true);
/* deleting a page also removes its files from storage */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act="delPage"]');if(!b||S.delArm!==S.page)return;
  const fs=filesOf(S.page);if(!fs.length)return;sb.storage.from(B).remove(fs.flatMap(f=>[f.path].concat(f.ai_path?[f.ai_path]:[])));S.files=S.files.filter(f=>f.page_id!==S.page)},true);

async function viewer(f){
  const fs=filesOf(f.page_id).filter(x=>kind(x)==='image');let i=fs.findIndex(x=>x.id===f.id);
  const d=document.createElement('div');d.className='lbx';d.innerHTML=`<div class="lbx-top"><span class="lbx-n"></span><span style="flex:1"></span><a class="lbx-b" id="lbdl" target="_blank" rel="noopener">Open original</a><button class="lbx-b" id="lbx" aria-label="Close">✕</button></div>
  <div class="lbx-img"><img alt=""></div>${fs.length>1?'<button class="lbx-nav l" aria-label="Previous">‹</button><button class="lbx-nav r" aria-label="Next">›</button>':''}`;
  document.body.appendChild(d);const im=d.querySelector('img');
  const show=async()=>{const x=fs[i];d.querySelector('.lbx-n').textContent=`${x.name} · ${kb(x.size)}`;im.alt=x.name;const disp=/^image\/(jpeg|png|webp|gif)$/.test(x.mime);
    const [a,b]=await urls([x.ai_path||x.path,x.path]);im.src=disp?(b||a):(a||'');$('#lbdl').href=b||a||'#'};
  show();
  const close=()=>{d.remove();removeEventListener('keydown',k)};const k=e=>{if(e.key==='Escape')close();if(e.key==='ArrowRight'&&fs.length>1){i=(i+1)%fs.length;show()}if(e.key==='ArrowLeft'&&fs.length>1){i=(i-1+fs.length)%fs.length;show()}};addEventListener('keydown',k);
  d.addEventListener('click',e=>{if(e.target.id==='lbx'||e.target===d||e.target.classList.contains('lbx-img'))close();else if(e.target.closest('.lbx-nav.l')){i=(i-1+fs.length)%fs.length;show()}else if(e.target.closest('.lbx-nav.r')){i=(i+1)%fs.length;show()}});
  let sx=null;d.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});d.addEventListener('touchend',e=>{if(sx==null||fs.length<2)return;const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>50){i=(i+(dx<0?1:-1)+fs.length)%fs.length;show()}sx=null});
}
})();
