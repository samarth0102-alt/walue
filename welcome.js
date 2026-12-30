/* Walue welcome: what someone sees at walue.in before signing in. The logo, one line, two buttons,
   and a stack of folders whose tabs say what Walue does. "Continue with Google" lives here and on the sign-in form. */
(function(){
/* flip to true once Google sign-in is switched on in Supabase (Auth → Providers → Google) */
const GOOGLE=true;

document.head.insertAdjacentHTML('beforeend',`<style>
.wel{position:absolute;inset:0;overflow-x:hidden;overflow-y:auto;display:flex;flex-direction:column;align-items:center;padding:clamp(40px,8vh,72px) 20px 0;box-sizing:border-box}
.wel>*{flex-shrink:0}
.wel .big{font:400 clamp(64px,19vw,104px)/1.1 'Knewave',sans-serif;color:var(--wine);text-shadow:.045em .045em 0 var(--bg),.08em .08em 0 #E9899E;transform:rotate(-3deg)}
.wel .tag{margin:12px 0 0;font-size:18px;color:var(--muted);text-align:center}
.wel .acts{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:24px}
.wel .acts .btn{height:48px;padding:0 24px;border-radius:999px;font-size:16px}
.wel .gbtn{display:flex;align-items:center;justify-content:center;gap:10px;height:48px;padding:0 22px;border-radius:999px;border:1.5px solid var(--line);background:var(--paper);color:var(--ink);font:600 16px 'Figtree',sans-serif;cursor:pointer;margin-top:12px}
.auth .gbtn{display:flex;align-items:center;justify-content:center;gap:10px;height:48px;border-radius:12px;border:1.5px solid var(--line);background:var(--paper);color:var(--ink);font:600 16px 'Figtree',sans-serif;cursor:pointer}
.auth .or{display:flex;align-items:center;gap:10px;font-size:12px;color:var(--muted)}.auth .or:before,.auth .or:after{content:'';flex:1;height:1px;background:var(--line)}
.wstk{--s:112px;position:relative;width:100%;max-width:720px;height:calc(var(--s)*3 + 170px);margin-top:clamp(44px,7vh,64px);perspective:1200px;flex:none}
.wf{position:absolute;left:0;right:0;border-radius:8px 20px 0 0;transform:rotateX(18deg);transform-origin:bottom;box-shadow:0 -6px 18px rgba(60,30,20,.14);padding:26px 32px;box-sizing:border-box;transition:transform .45s cubic-bezier(.5,0,.75,0),opacity .35s ease;animation:wrise .7s cubic-bezier(.2,.9,.25,1.1) both}
.wf i{position:absolute;top:-36px;width:44%;max-width:220px;height:38px;border-radius:14px 14px 0 0;background:inherit;font:normal 800 16px/38px 'Figtree',sans-serif;color:var(--ink);padding:0 16px;box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wf p{margin:0;font-size:17px;line-height:1.45;color:var(--ink)}
.wf:nth-child(1){top:0;bottom:0;background:#C9D9B8}.wf:nth-child(1) i{left:0}
.wf:nth-child(2){top:var(--s);bottom:0;background:#E8A877;animation-delay:.06s}.wf:nth-child(2) i{left:30%}
.wf:nth-child(3){top:calc(var(--s)*2);bottom:0;background:#B9CBE0;animation-delay:.12s}.wf:nth-child(3) i{right:0}
.wf:nth-child(4){top:calc(var(--s)*3);bottom:0;background:var(--paper);animation-delay:.18s}.wf:nth-child(4) i{left:12%}
@keyframes wrise{from{transform:rotateX(18deg) translateY(60px);opacity:0}}
@media (max-width:520px){.wstk{--s:118px}.wf{padding:22px 24px}.wf p{font-size:16px}.wf i{font-size:15px;width:56%}.wf:nth-child(2) i{left:24%}}
@media (prefers-reduced-motion:reduce){.wf{animation:none}}
.wel>*:not(.wstk){transition:opacity .3s ease,transform .3s ease}
.wel.out>*:not(.big):not(.wstk){opacity:0;transform:translateY(-8px)}
.wel.out .wf{transform:rotateX(18deg) translateY(120%);opacity:0}
.wel.out .wf:nth-child(1){transition-delay:.12s}.wel.out .wf:nth-child(2){transition-delay:.08s}.wel.out .wf:nth-child(3){transition-delay:.04s}
.auth.in .box>*{animation:aup .45s cubic-bezier(.2,.8,.25,1) both}
.auth.in .box>*:nth-child(2){animation-delay:.04s}.auth.in .box>*:nth-child(3){animation-delay:.08s}.auth.in .box>*:nth-child(4){animation-delay:.12s}.auth.in .box>*:nth-child(5){animation-delay:.16s}.auth.in .box>*:nth-child(n+6){animation-delay:.2s}
@keyframes aup{from{opacity:0;transform:translateY(14px)}}
@media (prefers-reduced-motion:reduce){.wel.out .wf,.wel>*{transition:none}.auth.in .box>*{animation:none}}
.wel .foot{margin:22px 0 18px;font-size:13px;color:var(--muted)}
</style>`);

const G='<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.6 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>';
async function google(btn){
  btn.disabled=true;
  const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/'}});
  if(error){btn.disabled=false;const e=document.querySelector('#aerr,#werr');if(e)e.textContent=error.message}
}

function welcome(){
  $('#app').className='';
  $('#app').innerHTML=`<div class="wel">
    <div class="big" role="img" aria-label="Walue">WALUE</div>
    <p class="tag">Notes in folders, like the ones on your desk.</p>
    <div class="acts"><button class="btn" data-w="up">Make an account</button><button class="btn ghost" data-w="in">Sign in</button></div>
    ${GOOGLE?`<button class="gbtn" id="wg">${G}Continue with Google</button>`:''}
    <div class="err" id="werr" style="color:#A3332A;font-size:13px;min-height:18px;margin-top:6px"></div>
    <div class="wstk" aria-label="What Walue does">
      <div class="wf"><i>Works offline</i><p>No signal? Keep writing. It syncs when you're back.</p></div>
      <div class="wf"><i>Lock with a PIN</i><p>Private pages are encrypted on your phone.</p></div>
      <div class="wf"><i>Share with friends</i><p>Put friends in groups and share a page with all of them.</p></div>
      <div class="wf"><i>Ask Claude</i><p>Connect Claude and ask about your own notes.</p></div>
    </div>
  </div>`;
  $('#app').querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{seen=true;
    const w=$('.wel'),go=()=>{renderAuth(b.dataset.w);const a=$('.auth');if(a)a.classList.add('in')};
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return go();
    w.classList.add('out');w.querySelectorAll('button').forEach(x=>x.disabled=true);setTimeout(go,480)});
  const g=$('#wg');if(g)g.onclick=()=>google(g);
}

/* show the welcome first; links back from emails (reset, errors) go straight to the form */
let seen=!!(location.search||location.hash);
const R=renderAuth;renderAuth=function(mode){
  if(mode==='in'&&!seen&&navigator.onLine){seen=true;return welcome()}
  R(mode);
  document.querySelectorAll('.auth .box>p').forEach(p=>{if(/reels dashboard/.test(p.textContent))p.remove()});
  if(GOOGLE&&(mode==='in'||mode==='up')){const f=$('#af');if(f&&!$('#ag')){
    f.insertAdjacentHTML('afterbegin',`<button type="button" class="gbtn" id="ag">${G}Continue with Google</button><div class="or">or with email</div>`);
    $('#ag').onclick=()=>google($('#ag'))}}
};
})();
