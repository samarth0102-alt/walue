/* Walue extras: search, Me (About me / export / sign out), import, formatted pages, Claude labels, auto-refresh */
(function(){
const MONTHS=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const iso=(y,m,d)=>{const dt=new Date(Date.UTC(y,m-1,d));if(dt.getUTCMonth()!==m-1||dt.getUTCDate()!==d)return null;return dt.toISOString().slice(0,10)};
const norm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'');

/* ---------- markdown-lite rendering ---------- */
function inline(s){const h=esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g,'$1<i>$2</i>').replace(/(https?:\/\/[^\s<]+)/g,'<a href="$1" target="_blank" rel="noopener">$1</a>');return window.walueEmo?window.walueEmo(h):h}
function md(body){
  const L=String(body||'').split('\n');let h='',cur=null;
  const TAG={chk:['<ul class="chk">','</ul>'],ul:['<ul>','</ul>'],ol:['<ol>','</ol>']};
  const close=()=>{if(cur){h+=TAG[cur][1];cur=null}};
  const open=t=>{if(cur!==t){close();h+=TAG[t][0];cur=t}};
  L.forEach((ln,i)=>{let m;
    if(m=ln.match(/^\s*[-*•]\s+\[( |x|X)\]\s?(.*)$/)){open('chk');const on=m[1]!==' ';h+=`<li class="ck ${on?'on':''}"><button class="cb" data-line="${i}" aria-label="${on?'Uncheck':'Check'}" aria-pressed="${on}">${on?'✓':''}</button><span>${inline(m[2])}</span></li>`}
    else if(m=ln.match(/^\s*[-*•]\s+(.*)$/)){open('ul');h+=`<li>${inline(m[1])}</li>`}
    else if(m=ln.match(/^\s*(\d+)[.)]\s+(.*)$/)){open('ol');h+=`<li>${inline(m[2])}</li>`}
    else if(m=ln.match(/^\s*(#{1,3})\s+(.*)$/)){close();h+=`<h${m[1].length+2}>${inline(m[2])}</h${m[1].length+2}>`}
    else if(!ln.trim()){close();h+='<div class="gap"></div>'}
    else{close();h+=`<p>${inline(ln)}</p>`}
  });close();return h;
}
window.walueMd=md;

/* ---------- editor: formatted view + toolbar ---------- */
S.mode='view';
const _editor=editor;
editor=function(){
  const html=_editor();const p=S.pages.find(x=>x.id===S.page);if(!p)return html;
  const editing=S.mode==='edit'||!String(p.body||'').trim();
  const tb=`<div class="fmt" role="toolbar" aria-label="Formatting">
    <button data-fmt="bullet" aria-label="Bullet list">•&nbsp;List</button><button data-fmt="check" aria-label="Checkbox">☐&nbsp;Check</button>
    <button data-fmt="num" aria-label="Numbered list">1.&nbsp;List</button><button data-fmt="bold" aria-label="Bold"><b>B</b></button><button data-fmt="head" aria-label="Heading">H</button>
    <span style="flex:1"></span><button data-fmt="done" class="done">Done</button></div>`;
  const badge=claudeBadge(p);
  let out=html;
  if(badge)out=out.replace('<input class="ttl"',`<div class="cbadge big${/ChatGPT/.test(badge)?' gpt':''}">${badge}</div><input class="ttl"`);
  if(editing)return out.replace('<textarea class="bodyta"',tb+'<textarea class="bodyta"');
  return out.replace(/<textarea class="bodyta"[\s\S]*?<\/textarea>/,`<div class="mdv" data-act2="editbody" tabindex="0" aria-label="Page text, tap to edit">${md(p.body)}</div><p class="tapedit">Tap the text to edit</p>`);
};
/* pages Claude or ChatGPT wrote, or added to, through the Walue connection */
function claudeBadge(p){if(p.source==='chatgpt')return '✦ Added by ChatGPT';if(p.source==='claude')return '✳ Added by Claude';if(p.claude_at)return p.ai_by==='chatgpt'?'✦ ChatGPT added to this':'✳ Claude added to this';return ''}
const _list=list;
list=function(f){
  let h=_list(f);
  h=h.replace('<button class="btn" data-act="newPage">','<span style="display:flex;gap:8px"><button class="btn ghost" data-act2="import">Import</button><button class="btn" data-act="newPage">').replace('+ New page</button></div>','+ New page</button></span></div>');
  h=h.replace(/<button class="row" data-act="page" data-id="([^"]+)"([^>]*)><span class="t">/g,(m,id,rest)=>{const p=S.pages.find(x=>x.id===id);const b=p&&claudeBadge(p);return `<button class="row" data-act="page" data-id="${id}"${rest}><span class="t">${b?`<span class="cbadge${/ChatGPT/.test(b)?' gpt':''}" title="${b.slice(2)}">${b.slice(0,1)}</span>`:''}`});
  return h;
};
/* opening a page starts in formatted view; new pages start editing */
const _open=openFolder;openFolder=function(id,pid){S.mode='view';return _open(id,pid)};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
  if(a==='page'||a==='list')S.mode='view';if(a==='newPage')S.mode='edit'},true);

function setBody(t,v,selS,selE){t.value=v;t.setSelectionRange(selS,selE??selS);t.dispatchEvent(new Event('input',{bubbles:true}));t.focus()}
function lineBounds(v,a,b){const s=v.lastIndexOf('\n',a-1)+1;let e=v.indexOf('\n',b);if(e<0)e=v.length;return [s,e]}
function fmt(kind){
  const t=$('.bodyta');if(!t)return;const v=t.value,a=t.selectionStart,b=t.selectionEnd;
  if(kind==='bold'){const sel=v.slice(a,b)||'bold text';setBody(t,v.slice(0,a)+'**'+sel+'**'+v.slice(b),a+2,a+2+sel.length);return}
  const [s,e]=lineBounds(v,a,b);const lines=v.slice(s,e).split('\n');
  const pre={bullet:'- ',check:'- [ ] ',head:'# '}[kind];
  const strip=l=>l.replace(/^(\s*)([-*•]\s+\[[ xX]\]\s?|[-*•]\s+|\d+[.)]\s+|#{1,3}\s+)/,'$1');
  const has=l=>kind==='num'?/^\s*\d+[.)]\s+/.test(l):kind==='check'?/^\s*[-*•]\s+\[[ xX]\]/.test(l):kind==='bullet'?/^\s*[-*•]\s+(?!\[[ xX]\])/.test(l):/^\s*#{1,3}\s+/.test(l);
  const all=lines.every(l=>!l.trim()||has(l));
  const nl=lines.map((l,i)=>!l.trim()&&lines.length>1?l:all?strip(l):(kind==='num'?(i+1)+'. ':pre)+strip(l));
  const rep=nl.join('\n');setBody(t,v.slice(0,s)+rep+v.slice(e),s+rep.length);
}
document.addEventListener('mousedown',e=>{if(e.target.closest('[data-fmt]'))e.preventDefault()});
document.addEventListener('click',e=>{
  const f=e.target.closest('[data-fmt]');
  if(f){const k=f.dataset.fmt;if(k==='done'){flush();S.mode='view';renderView()}else fmt(k);return}
  const cb=e.target.closest('.mdv .cb');
  if(cb){e.stopPropagation();const p=S.pages.find(x=>x.id===S.page);if(!p)return;const L=p.body.split('\n'),i=+cb.dataset.line;
    L[i]=L[i].replace(/\[( |x|X)\]/,m=>m==='[ ]'?'[x]':'[ ]');p.body=L.join('\n');p.updated_at=new Date().toISOString();S.dirty=p.id;queueSave();
    const on=/\[[xX]\]/.test(L[i]);cb.closest('li').classList.toggle('on',on);cb.textContent=on?'✓':'';cb.setAttribute('aria-pressed',on);return}
  if(e.target.closest('.mdv a'))return;
  const v=e.target.closest('[data-act2="editbody"]');
  if(v){S.mode='edit';renderView();const t=$('.bodyta');if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length)}return}
  if(e.target.closest('[data-act2="import"]'))openImport();
});
/* Enter continues lists */
document.addEventListener('keydown',e=>{
  const t=e.target;if(!t.classList||!t.classList.contains('bodyta')||e.key!=='Enter'||e.shiftKey||e.isComposing)return;
  const v=t.value,a=t.selectionStart;if(a!==t.selectionEnd)return;const s=v.lastIndexOf('\n',a-1)+1,line=v.slice(s,a);let m,next=null;
  if(m=line.match(/^(\s*)([-*•])\s+\[[ xX]\]\s?(.*)$/))next=m[3].trim()?m[1]+m[2]+' [ ] ':'';
  else if(m=line.match(/^(\s*)([-*•])\s+(.*)$/))next=m[3].trim()?m[1]+m[2]+' ':'';
  else if(m=line.match(/^(\s*)(\d+)([.)])\s+(.*)$/))next=m[4].trim()?m[1]+(+m[2]+1)+m[3]+' ':'';
  if(next===null)return;e.preventDefault();
  if(next==='')setBody(t,v.slice(0,s)+v.slice(a),s);else setBody(t,v.slice(0,a)+'\n'+next+v.slice(a),a+1+next.length);
});

/* ---------- search ---------- */
function lev(a,b){if(Math.abs(a.length-b.length)>2)return 9;const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return d[b.length]}
function matchScore(p,words){
  const fo=folder(p.folder_id),hay=norm((p.title||'')+'\n'+(p.body||'')+'\n'+(fo?fo.name:'')+'\n'+(window.walueFileText?window.walueFileText(p.id):''));let toks=null,score=0;
  for(const w of words){if(hay.includes(w)){score+=2;continue}
    if(w.length<4)return 0;toks=toks||[...new Set(hay.split(/[^\p{L}\p{N}']+/u))];const lim=w.length>=7?2:1;
    if(toks.some(t=>t.length>=w.length-2&&lev(w,t.slice(0,w.length+1))<=lim||lev(w,t)<=lim))score+=1;else return 0}
  return score;
}
const plain=s=>String(s||'').replace(/^\s*[-*•]\s+\[[ xX]\]\s?/gm,'').replace(/^\s*([-*•]|\d+[.)]|#{1,3})\s+/gm,'').replace(/\*\*(.+?)\*\*/g,'$1');
function snipAround(body,words){const b=plain(body).replace(/\s+/g,' ');const n=norm(b);let i=-1;for(const w of words){i=n.indexOf(w);if(i>=0)break}
  const s=Math.max(0,i-60);let out=(s?'…':'')+b.slice(s,s+170)+(b.length>s+170?'…':'');out=esc(out);
  words.forEach(w=>{if(w.length>1)out=out.replace(new RegExp('('+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','ig'),'<mark>$1</mark>')});return out}
function openSearch(){
  const d=document.createElement('div');d.className='srch';d.innerHTML=`<div class="srch-in"><div class="srch-bar"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="#3B1219" stroke-width="2.2"/><path d="M16.5 16.5L21 21" stroke="#3B1219" stroke-width="2.2" stroke-linecap="round"/></svg>
  <input id="sq" type="text" enterkeyhint="search" placeholder="Search every page…" aria-label="Search pages" autocomplete="off"><button class="srch-x" aria-label="Close search">✕</button></div><div class="srch-res" id="sr"></div></div>`;
  document.body.appendChild(d);const q=$('#sq'),r=$('#sr');setTimeout(()=>q.focus(),30);
  const run=()=>{const words=norm(q.value).split(/\s+/).filter(Boolean);
    if(!words.length){const rec=[...S.pages].sort((a,b)=>b.updated_at.localeCompare(a.updated_at)).slice(0,8);r.innerHTML=`<div class="srch-h">Recently edited</div>`+rec.map(p=>row(p,[])).join('');return}
    const hits=S.pages.map(p=>[p,matchScore(p,words)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]||b[0].updated_at.localeCompare(a[0].updated_at)).slice(0,40);
    r.innerHTML=hits.length?`<div class="srch-h">${hits.length} page${hits.length>1?'s':''}</div>`+hits.map(([p])=>row(p,words)).join(''):`<div class="srch-empty">Nothing matches “${esc(q.value)}”.</div>`};
  const row=(p,words)=>{const fo=folder(p.folder_id),tb=S.tabs.find(t=>t.id===p.tab_id);
    return `<button class="srch-row" data-pid="${p.id}"><span class="t">${claudeBadge(p)?'<span class="cbadge">✳</span>':''}${esc(p.title||'Untitled')}</span><span class="m">${esc(fo?fo.name:'')}${tb?' · '+esc(tb.name):''} · ${fmtD(p.entry_date)}</span><span class="s">${snipAround((p.body||'')+(words.length&&window.walueFileText&&!norm(p.body).includes(words[0])?' '+window.walueFileText(p.id):''),words)||'Empty page'}</span></button>`};
  q.addEventListener('input',run);run();
  const close=()=>{d.remove();document.removeEventListener('keydown',esc_)};const esc_=e=>{if(e.key==='Escape')close()};document.addEventListener('keydown',esc_);
  d.addEventListener('click',e=>{if(e.target===d||e.target.closest('.srch-x'))return close();const b=e.target.closest('[data-pid]');if(!b)return;const p=S.pages.find(x=>x.id===b.dataset.pid);close();if(!p)return;
    if(S.open){S.open=p.folder_id;S.tab=p.tab_id;S.page=p.id;S.mode='view';$('#app').className='is-open';place();renderView()}else openFolder(p.folder_id,p.id)});
}

/* ---------- Me: About me, export, sign out ---------- */
let profT=null;
async function openMe(){
  const d=document.createElement('div');d.className='scrim';d.innerHTML=`<div class="sheet" role="dialog" aria-label="Me"><h2>About me</h2>
  <p class="cl-p">Claude or ChatGPT reads this first whenever Walue is connected, so you never have to re-explain yourself. Who you are, what you're working on, how you like answers.</p>
  <textarea class="me-ta" id="meta" placeholder="e.g. I'm Sam, a student and content creator (why.so.sam on Instagram). I'm building Walue. I like short, direct answers…" aria-label="About me">Loading…</textarea>
  <div class="me-st" id="mest"></div>
  <label>Your notes</label><div class="me-row"><button class="btn ghost" id="meexp">Export backup</button><button class="btn ghost" id="meout">Sign out</button></div>
  <div class="acts"><span class="me-mail">${esc(S.user?.email||'')}</span><button class="btn" id="medone">Done</button></div></div>`;
  $('#app').appendChild(d);const ta=$('#meta'),st=$('#mest');ta.disabled=true;
  const {data}=await sb.from('walue_profile').select('body').maybeSingle();ta.value=data?.body||'';ta.disabled=false;
  const save=async()=>{clearTimeout(profT);profT=null;st.textContent='Saving…';const r=await sb.from('walue_profile').upsert({user_id:S.user.id,body:ta.value,updated_at:new Date().toISOString()});st.textContent=r.error?'Not saved, check your connection':'Saved'};
  ta.addEventListener('input',()=>{st.textContent='…';clearTimeout(profT);profT=setTimeout(save,700)});
  const close=async()=>{if(profT)await save();d.remove()};
  d.addEventListener('click',e=>{if(e.target===d||e.target.id==='medone')close()});
  $('#meexp').onclick=()=>exportAll(ta.value);
  $('#meout').onclick=async()=>{if(profT)await save();await flush();await sb.auth.signOut();location.reload()};
}
function exportAll(about){
  const d=new Date().toISOString().slice(0,10);let md=`# Walue backup · ${d}\n\n`;
  if(about.trim())md+=`## About me\n\n${about.trim()}\n\n`;
  [...S.folders].sort((a,b)=>a.position-b.position).forEach(f=>{md+=`# ${f.name}\n\n`;
    fTabs(f.id).forEach(t=>{const ps=S.pages.filter(p=>p.tab_id===t.id||(!p.tab_id&&p.folder_id===f.id&&t.position===0)).sort((a,b)=>(a.entry_date||'').localeCompare(b.entry_date||''));if(!ps.length)return;
      md+=`## ${t.name}\n\n`;ps.forEach(p=>{md+=`### ${p.title||'Untitled'} (${p.entry_date||''})\n\n${window.walueFileList?window.walueFileList(p.id):''}${p.body||''}\n\n`})})});
  const blob=new Blob([md],{type:'text/markdown'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`walue-backup-${d}.md`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast('Backup downloaded');
}

/* ---------- import (journal etc.) ---------- */
function parseDate(line){
  let s=line.trim().replace(/^[#*_>\s]+|[*_]+$/g,'').trim();if(!s||s.length>80)return null;const now=new Date().getFullYear();let m,rest='',d=null;
  const tail=x=>x.replace(/^[\s,:\-–—|·]+/,'').trim();
  if(m=s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b(.*)$/)){d=iso(+m[1],+m[2],+m[3]);rest=m[4]}
  else if(m=s.match(/^(?:[a-z]+day,?\s+)?(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b(.*)$/i)){const y=+m[3]<100?2000+ +m[3]:+m[3];d=iso(y,+m[2],+m[1]);rest=m[4]}
  else if(m=s.match(/^(?:[a-z]+day,?\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([a-z]{3,9})\.?,?(?:\s+(\d{4}))?\b(.*)$/i)){const mi=MONTHS.indexOf(m[2].slice(0,3).toLowerCase());if(mi>=0){d=iso(m[3]?+m[3]:now,mi+1,+m[1]);rest=m[4]}}
  else if(m=s.match(/^(?:[a-z]+day,?\s+)?([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?(?:\s+(\d{4}))?\b(.*)$/i)){const mi=MONTHS.indexOf(m[1].slice(0,3).toLowerCase());if(mi>=0){d=iso(m[3]?+m[3]:now,mi+1,+m[2]);rest=m[4]}}
  if(!d)return null;rest=tail(rest);if(rest.length>60)return null;return {date:d,title:rest};
}
function splitEntries(text){
  const L=String(text||'').replace(/\r/g,'').split('\n');const out=[];let cur=null;
  L.forEach(l=>{const pd=parseDate(l);if(pd){if(cur)out.push(cur);cur={date:pd.date,title:pd.title,lines:[]}}else if(cur)cur.lines.push(l);else{(out.pre=out.pre||[]).push(l)}});
  if(cur)out.push(cur);
  const entries=out.map(e=>({date:e.date,title:e.title||fmtD(e.date).replace(/^\w+,?\s*/,'')+' '+e.date.slice(0,4),body:e.lines.join('\n').trim()})).filter(e=>e.body||e.title);
  const pre=(out.pre||[]).join('\n').trim();
  if(!entries.length){if(!pre)return [];const ls=pre.split('\n');const first=ls[0].trim();const t=first.length<=80&&ls.length>1;return [{date:today(),title:t?first.replace(/^#+\s*/,''):'Imported '+today(),body:(t?ls.slice(1).join('\n'):pre).trim()}]}
  if(pre)entries[0].body=pre+'\n\n'+entries[0].body;
  return entries;
}
function openImport(){
  const f=folder(S.open),t=S.tabs.find(x=>x.id===S.tab);
  const d=document.createElement('div');d.className='scrim';d.innerHTML=`<div class="sheet" role="dialog" aria-label="Import"><h2>Import</h2>
  <p class="cl-p">Paste your journal or notes, or pick a .txt / .md file. Every line that's a date (like <b>25 Nov 2026</b>, <b>2026-11-25</b> or <b>25/11/2026</b>) starts a new page with that date. Goes into <b>${esc(f.name)} · ${esc(t?t.name:'')}</b>.</p>
  <textarea class="me-ta" id="imt" placeholder="25 Nov 2026&#10;Filmed the Magnus reel today…&#10;&#10;26 Nov 2026&#10;…" aria-label="Text to import"></textarea>
  <div class="me-row"><label class="btn ghost filebtn">Choose file<input type="file" id="imf" accept=".txt,.md,.markdown,text/plain,text/markdown" hidden></label><span class="me-st" id="imst">Nothing to import yet</span></div>
  <div class="acts"><button class="btn ghost" id="imx">Cancel</button><button class="btn" id="imgo" disabled>Import</button></div></div>`;
  $('#app').appendChild(d);const ta=$('#imt'),st=$('#imst'),go=$('#imgo');let ents=[];
  const upd=()=>{ents=splitEntries(ta.value);go.disabled=!ents.length;st.textContent=ents.length?`${ents.length} page${ents.length>1?'s':''} found${ents.length>1?` · ${ents[0].date} → ${ents[ents.length-1].date}`:''}`:'Nothing to import yet'};
  ta.addEventListener('input',upd);
  $('#imf').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;if(file.size>3e6){toast('That file is too big (3 MB max)');return}ta.value=await file.text();upd()});
  d.addEventListener('click',e=>{if(e.target===d||e.target.id==='imx')d.remove()});
  go.onclick=async()=>{go.disabled=true;go.textContent='Importing…';
    try{const rows=ents.map(x=>({folder_id:S.open,tab_id:S.tab,title:x.title.slice(0,200),body:x.body.slice(0,200000),entry_date:x.date}));const made=[];
      for(let i=0;i<rows.length;i+=100){const r=await run(sb.from('walue_pages').insert(rows.slice(i,i+100)).select());made.push(...r)}
      S.pages.unshift(...made);d.remove();S.page=null;renderView();toast(`Imported ${made.length} page${made.length>1?'s':''}`)}
    catch(err){go.disabled=false;go.textContent='Import'}};
}

/* ---------- home buttons ---------- */
const _shell=shell;shell=function(){_shell();
  const w=document.createElement('div');w.className='hbtns';
  w.innerHTML=`<button class="hb" id="hbs" aria-label="Search"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button><button class="hb" id="hbm" aria-label="About me, export and sign out"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>`;
  $('#app').appendChild(w);const cl=$('.clbtn');if(cl)w.appendChild(cl);
  $('#hbs').onclick=openSearch;$('#hbm').onclick=openMe;
  /* search inside an open folder too */
  const sb2=document.createElement('button');sb2.className='vsrch';sb2.setAttribute('aria-label','Search');sb2.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';sb2.onclick=openSearch;$('#app').appendChild(sb2);
};
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&S.user){e.preventDefault();if(!$('.srch'))openSearch()}});

/* ---------- picking up changes from Claude or another device lives in sync.js (only what changed) ---------- */
})();
