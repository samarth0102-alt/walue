/* Forgot password + set a new password (also "Change password" in the Me sheet) */
(function(){
const q=new URLSearchParams(location.search),h=new URLSearchParams(location.hash.slice(1));
let recovery=(q.get('reset')==='1'||h.get('type')==='recovery')&&!h.get('error')&&!q.get('error');
const linkErr=(q.get('reset')==='1'||h.get('error'))&&(h.get('error_description')||q.get('error_description'));
if(sb)sb.auth.onAuthStateChange(ev=>{if(ev==='PASSWORD_RECOVERY')recovery=true});
const clean=()=>{if(location.search||location.hash)history.replaceState(null,'',location.pathname)};
document.head.insertAdjacentHTML('beforeend','<style>.auth .fp-p{margin:0 0 4px;font-size:14px;line-height:1.45;text-align:left}.auth .fp-ok{display:flex;flex-direction:column;gap:6px;background:var(--paper);border:1.5px solid var(--line);border-radius:14px;padding:14px 16px;font-size:14px;line-height:1.45;color:var(--ink)}.auth .fp-ok>b{font-size:16px;color:var(--wine)}</style>');
const field='height:48px;border:1.5px solid var(--line);border-radius:12px;padding:0 14px;font-size:16px';

/* "Forgot password?" under the sign-in form */
const R=renderAuth;renderAuth=function(mode){
  if(mode==='forgot')return forgot();
  R(mode);if(mode!=='up')addForgot();
};
function addForgot(){
  const sw=$('#af [data-auth]');if(!sw||$('#aforgot')||sw.dataset.auth!=='up')return;
  const f=document.createElement('button');f.type='button';f.className='lnk';f.id='aforgot';f.style.textAlign='center';f.textContent='Forgot password?';
  f.onclick=()=>{const em=$('#af [name=email]').value;renderAuth('forgot');if(em)$('#ff [name=email]').value=em};
  sw.parentNode.insertBefore(f,sw);
  if(linkErr){$('#aerr').textContent=/expired|invalid/i.test(linkErr)?'That reset link has expired. Tap “Forgot password?” to get a new one.':linkErr;clean()}
}
addForgot();
function forgot(){
  R('in');
  const box=$('.auth .box'),form=$('#af');
  box.querySelector('p').textContent='Forgot your password? No stress.';
  form.outerHTML=`<form id="ff"><p class="fp-p">Type the email you signed up with and we'll send you a link to set a new password.</p>
    <input class="txt" style="${field}" name="email" type="email" autocomplete="email" placeholder="Email" required aria-label="Email">
    <div class="err" id="aerr"></div><button class="btn" type="submit" style="height:48px">Send reset link</button>
    <button class="lnk" type="button" id="fback" style="text-align:center">Back to sign in</button></form>`;
  $('#fback').onclick=()=>renderAuth('in');
  const send=email=>sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/?reset=1'});
  const msg=e=>/rate|seconds|too many/i.test(e.message)?'Too many tries. Wait a minute and try again.':e.message;
  $('#ff').onsubmit=async ev=>{ev.preventDefault();const email=new FormData(ev.target).get('email').trim(),err=$('#aerr'),b=ev.target.querySelector('[type=submit]');
    err.textContent='';b.disabled=true;b.textContent='Sending…';
    const {error}=await send(email);
    if(error){b.disabled=false;b.textContent='Send reset link';err.textContent=msg(error);return}
    const form=ev.target;
    form.innerHTML=`<div class="fp-ok"><b>Check your email</b><span>If <b>${esc(email)}</b> has a Walue account, a reset link is on its way. Open it on this phone and you'll be asked for a new password. Check spam if it doesn't show up in a couple of minutes.</span></div>
      <button class="btn ghost" type="button" id="fresend" style="height:44px" disabled>Resend email in 30s</button>
      <div class="err" id="aerr" role="status" aria-live="polite"></div>
      <button class="lnk" type="button" id="fback" style="text-align:center">Back to sign in</button>`;
    $('#fback').onclick=()=>{clearInterval(form._t);renderAuth('in')};
    const rb=$('#fresend');
    const wait=()=>{let n=30;rb.disabled=true;rb.textContent=`Resend email in ${n}s`;clearInterval(form._t);
      form._t=setInterval(()=>{if(!document.body.contains(rb)){clearInterval(form._t);return}
        n--;if(n>0){rb.textContent=`Resend email in ${n}s`;return}clearInterval(form._t);rb.disabled=false;rb.textContent="Didn't get it? Resend email"},1000)};
    wait();
    rb.onclick=async()=>{const e2=$('#aerr');e2.textContent='';rb.disabled=true;rb.textContent='Sending…';
      const {error}=await send(email);
      if(error){e2.textContent=msg(error);rb.disabled=false;rb.textContent="Didn't get it? Resend email";return}
      toast('Sent another reset link');wait()};
  };
}

/* New password sheet: after a reset link, or from the Me sheet */
function setPw(fromLink){
  if($('#pwsheet'))return;
  const d=document.createElement('div');d.className='scrim';d.id='pwsheet';
  d.innerHTML=`<div class="sheet" role="dialog" aria-label="Set a new password"><h2>${fromLink?'Set a new password':'Change password'}</h2>
    <p class="cl-p">${fromLink?"You're in. Pick a new password so you can sign in next time.":'Pick a new password for '+esc(S.user?.email||'your account')+'.'}</p>
    <label for="pw1">New password</label><input class="txt" id="pw1" type="password" autocomplete="new-password" minlength="6" placeholder="At least 6 characters">
    <label for="pw2">Type it again</label><input class="txt" id="pw2" type="password" autocomplete="new-password" minlength="6">
    <div class="err" id="pwE" style="color:#A3332A;font-size:13px;min-height:18px;margin-top:8px"></div>
    <div class="acts"><button class="btn ghost" id="pwX">${fromLink?'Later':'Cancel'}</button><button class="btn" id="pwGo">Save password</button></div></div>`;
  $('#app').appendChild(d);setTimeout(()=>$('#pw1').focus(),60);
  d.addEventListener('click',e=>{if(e.target===d&&!fromLink||e.target.id==='pwX')d.remove()});
  $('#pwGo').onclick=async()=>{const a=$('#pw1').value,b=$('#pw2').value,E=$('#pwE'),g=$('#pwGo');E.textContent='';
    if(a.length<6){E.textContent='Use at least 6 characters.';return}
    if(a!==b){E.textContent="Those two don't match.";return}
    g.disabled=true;g.textContent='Saving…';
    const {error}=await sb.auth.updateUser({password:a});
    if(error){g.disabled=false;g.textContent='Save password';E.textContent=/different|same/i.test(error.message)?"That's your current password. Pick a new one.":error.message;return}
    d.remove();toast('Password updated')};
}
/* once the app has loaded after a reset link, ask for the new password */
const iv=setInterval(()=>{if(!recovery)return;
  if(S.user&&$('#app').querySelector('.hbtns,.fbody,.home,.paper')){clearInterval(iv);recovery=false;clean();setPw(true)}},300);
setTimeout(()=>{if(!recovery)clearInterval(iv)},20000);

/* "Change password" in the Me sheet */
new MutationObserver(()=>{const out=document.querySelector('#meout');if(out&&!document.querySelector('#mepw')){
  const b=document.createElement('button');b.className='btn ghost';b.id='mepw';b.textContent='Change password';
  b.onclick=()=>{const s=b.closest('.scrim');if(s)s.querySelector('#medone')?.click();setTimeout(()=>setPw(false),50)};
  out.parentNode.insertBefore(b,out)}}).observe(document.documentElement,{childList:true,subtree:true});
window.walueSetPassword=setPw;
})();
