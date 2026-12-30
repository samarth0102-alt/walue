/* Walue wordmark: draws the marker-style logo on the sign-in screen */
(function(){function deco(){const b=document.querySelector('.auth .big');if(!b||b.querySelector('.wm'))return;b.innerHTML='<span class="wm">WALUE</span>';b.insertAdjacentHTML('beforebegin','<div class="astk">'+sticker('cheer')+'</div><div class="astk r">'+sticker('smug')+'</div><div class="strap">Notes club · Est. 2026</div>')}
const R=renderAuth;renderAuth=function(m){R(m);deco()};deco();})();
/* keep the editor alive when the phone keyboard opens/closes (height-only resize) */
(function(){let w=innerWidth;addEventListener('resize',()=>{const same=innerWidth===w;w=innerWidth;if(same&&S.open){clearTimeout(rT);rT=setTimeout(()=>{if(S.user)place()},150)}})})();
/* grow the page without collapsing it first, so the scroll doesn't jump while typing */
autosize=function(full){const t=$('.bodyta');if(!t)return;const sc=$('.scroll'),y=sc?sc.scrollTop:0;if(full)t.style.height='auto';const h=Math.max(t.scrollHeight,innerHeight*0.46);if(full||h>t.clientHeight+1)t.style.height=h+'px';if(sc)sc.scrollTop=y};
(function(){const RV=renderView;renderView=function(){RV();if(S.page)autosize(true)}})();
/* tap the top-left logo to go home */
document.addEventListener('click',e=>{if(e.target.closest('#logo')&&S.open)closeFolder()});
(function(){const SH=shell;shell=function(){SH();const l=$('#logo');l.setAttribute('role','button');l.setAttribute('aria-label','Back to all folders')}})();
/* "Use with AI" sheet: connect Walue to Claude or ChatGPT */
(function(){
  const URL_=(location.hostname==='walue.vercel.app'?'https://walue.vercel.app':'https://walue.in')+'/mcp';
  function open(){
    const d=document.createElement('div');d.className='scrim cl-scrim';
    d.innerHTML=`<div class="sheet" role="dialog" aria-label="Use Walue with AI"><h2>Use Walue with AI</h2>
    <p class="cl-p">Let Claude or ChatGPT read and search your notes (and save pages when you ask), right inside a chat.</p>
    <label>Connector link</label><div class="cl-url"><code>${URL_}</code><button class="btn" id="clcopy">Copy</button></div>
    <h3 class="cl-h">In Claude</h3>
    <ol class="cl-ol"><li>Open <b>Customize → Connectors</b>.</li><li>Add a <b>custom connector</b>, name it Walue and paste the link.</li><li>Click <b>Connect</b> and sign in with your Walue account.</li><li>In a chat, turn Walue on from the <b>+</b> menu and ask about your notes.</li></ol>
    <h3 class="cl-h">In ChatGPT</h3>
    <ol class="cl-ol"><li>On chatgpt.com, open <b>Plugins</b>. On older layouts: <b>Settings → Apps → Advanced</b>, turn on <b>Developer mode</b>, then <b>Create</b>.</li><li>Choose <b>Add custom MCP server</b>, name it Walue and paste the link.</li><li>Sign in with your Walue account when it asks.</li><li>In a chat, pick Walue from the <b>+</b> menu.</li></ol>
    <p class="cl-p" style="font-size:12px">ChatGPT needs a paid plan for this, and some plans only let it read. Everyone signs in with their own Walue account, so the AI only ever sees that person's notes. It can't edit or delete anything.</p>
    <div class="acts"><span></span><button class="btn ghost" id="clclose">Close</button></div></div>`;
    d.addEventListener('click',e=>{if(e.target===d||e.target.id==='clclose')d.remove()});
    $('#app').appendChild(d);
    $('#clcopy').onclick=async()=>{try{await navigator.clipboard.writeText(URL_);$('#clcopy').textContent='Copied'}catch{prompt('Copy this link',URL_)}};
  }
  const SH=shell;shell=function(){SH();const b=document.createElement('button');b.className='clbtn';b.setAttribute('aria-label','Use Walue with AI');b.innerHTML='<span>✦</span> Use with AI';b.onclick=open;$('#app').appendChild(b)};
})();
