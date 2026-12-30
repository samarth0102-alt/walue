/* Post a page to LinkedIn and keep track of what's been posted */
(function(){
const LI='<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="4" fill="#0A66C2"/><path d="M6.5 9.5h2.6V18H6.5zM7.8 5.6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM10.8 9.5h2.5v1.2c.4-.7 1.3-1.4 2.6-1.4 2.7 0 3.2 1.8 3.2 4.1V18h-2.6v-4c0-1 0-2.2-1.4-2.2s-1.6 1-1.6 2.1V18h-2.7z" fill="#fff"/></svg>';
const fmtD=t=>new Date(t).toLocaleDateString('en-IN',{day:'numeric',month:'short'});
/* page text as LinkedIn-ready plain text */
function plain(p){const L=String(p.body||'').split('\n').map(l=>l
  .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g,'$1 ($2)')
  .replace(/^\s*[-*•]\s+\[[xX]\]\s?/,'✅ ').replace(/^\s*[-*•]\s+\[ \]\s?/,'◻️ ')
  .replace(/^\s*[-*•]\s+/,'• ').replace(/^\s*#{1,3}\s+/,'').replace(/\*\*(.+?)\*\*/g,'$1'));
  return L.join('\n').replace(/\n{3,}/g,'\n\n').trim()}

/* button + "posted" badge at the top of every page */
const _ed=editor;editor=function(){let h=_ed();const p=S.pages.find(x=>x.id===S.page);if(!p)return h;
  const badge=p.li_posted_at?`<button class="li-done" data-act2="liinfo" title="Posted on LinkedIn">${LI}<span>Posted ${fmtD(p.li_posted_at)}</span></button>`
    :`<button class="btn ghost sm li-btn" data-act2="lipost" title="Post this page to LinkedIn">${LI}<span>Post</span></button>`;
  return h.replace('<span class="status" id="status">',badge+'<span class="status" id="status">')};
/* small mark on posted pages in the list */
const _ls=list;list=function(f){return _ls(f).replace(/<button class="row" data-act="page" data-id="([^"]+)"([^>]*)><span class="t">/g,(m,id,rest)=>{const p=S.pages.find(x=>x.id===id);
  return p&&p.li_posted_at?`<button class="row" data-act="page" data-id="${id}"${rest}><span class="t"><span class="li-tag" title="Posted on LinkedIn">in ✓</span>`:m})};

let waiting=null;
async function post(p){
  if(S.dirty===p.id)await flush();
  const text=plain(p);if(!text){toast('This page is empty');return}
  if(text.length>3000){if(!confirm(`LinkedIn posts can be up to 3,000 characters and this page has ${text.length}. Copy it anyway and trim it in LinkedIn?`))return}
  let copied=false;try{await navigator.clipboard.writeText(text);copied=true}catch(e){}
  waiting=p.id;
  window.open('https://www.linkedin.com/feed/?shareActive=true&text='+encodeURIComponent(text),'_blank','noopener');
  toast(copied?'Copied. If the post box is empty, long-press and Paste':'Opening LinkedIn…');
}
/* back from LinkedIn → "Did you post it?" */
function ask(pid){const p=S.pages.find(x=>x.id===pid);if(!p||$('#lisheet'))return;
  const d=document.createElement('div');d.className='scrim';d.id='lisheet';
  d.innerHTML=`<div class="sheet" role="dialog" aria-label="Did you post it?"><h2>Did you post it?</h2>
  <p class="cl-p">Mark <b>${esc(p.title||'this page')}</b> as posted so you can see what's already gone out.</p>
  <label for="liu">Link to the post (optional)</label><input class="txt" id="liu" inputmode="url" placeholder="https://www.linkedin.com/posts/…" autocomplete="off">
  <div class="acts"><button class="btn ghost" id="lino">Not yet</button><button class="btn" id="liyes">Yes, mark as posted</button></div></div>`;
  $('#app').appendChild(d);
  d.addEventListener('click',e=>{if(e.target===d||e.target.id==='lino')d.remove()});
  $('#liyes').onclick=async()=>{const u=$('#liu').value.trim();const url=/^https:\/\/([a-z]+\.)?linkedin\.com\//i.test(u)?u:null;
    const at=new Date().toISOString();await run(sb.from('walue_pages').update({li_posted_at:at,li_url:url}).eq('id',p.id));
    p.li_posted_at=at;p.li_url=url;d.remove();renderView();toast('Marked as posted on LinkedIn')}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&waiting){const id=waiting;waiting=null;setTimeout(()=>ask(id),400)}});
/* posted badge → open the post or unmark it */
function info(p){if($('#lisheet'))return;const d=document.createElement('div');d.className='scrim';d.id='lisheet';
  d.innerHTML=`<div class="sheet" role="dialog" aria-label="Posted on LinkedIn"><h2>Posted on LinkedIn</h2>
  <p class="cl-p">You marked this as posted on ${new Date(p.li_posted_at).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})}.</p>
  <div class="me-row">${p.li_url?`<a class="btn ghost" href="${esc(p.li_url)}" target="_blank" rel="noopener">Open the post</a>`:''}<button class="btn ghost" id="liagain">Post again</button><button class="btn ghost" id="liun">Mark as not posted</button></div>
  <div class="acts"><span></span><button class="btn" id="lidone">Done</button></div></div>`;
  $('#app').appendChild(d);d.addEventListener('click',e=>{if(e.target===d||e.target.id==='lidone')d.remove()});
  $('#liagain').onclick=()=>{d.remove();post(p)};
  $('#liun').onclick=async()=>{await run(sb.from('walue_pages').update({li_posted_at:null,li_url:null}).eq('id',p.id));p.li_posted_at=null;p.li_url=null;d.remove();renderView();toast('Unmarked')}}
document.addEventListener('click',e=>{const a=e.target.closest('[data-act2="lipost"],[data-act2="liinfo"]');if(!a)return;const p=S.pages.find(x=>x.id===S.page);if(!p)return;
  a.dataset.act2==='lipost'?post(p):info(p)});
window.walueAskPosted=ask;
})();
