/* Voice typing: speak into a page and the words appear where your cursor is */
(function(){
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const LANGS=[['en-IN','EN'],['hi-IN','हिं']];
let lang=(()=>{try{return localStorage.getItem('walue-voice')||'en-IN'}catch(e){return 'en-IN'}})();
let rec=null,on=false,interim='';
const MIC='<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

/* mic + language chip in the formatting bar */
const _ed=editor;editor=function(){const h=_ed();if(!SR||h.indexOf('<div class="fmt"')<0)return h;
  const L=LANGS.find(x=>x[0]===lang)||LANGS[0];
  const btn=`<button class="vmic${on?' on':''}" data-mic="go" aria-pressed="${on}" aria-label="${on?'Stop voice typing':'Start voice typing'}">${MIC}<span>${on?'Stop':'Speak'}</span></button><button class="vlang" data-mic="lang" aria-label="Voice language: ${L[0]==='hi-IN'?'Hindi':'English'}. Tap to switch" title="Switch voice language">${L[1]}</button>`;
  return h.replace('<span style="flex:1"></span>',btn+'<span style="flex:1"></span>').replace('<textarea class="bodyta"','<div class="vlive" aria-live="polite"></div><textarea class="bodyta"')};

['pointerdown','mousedown'].forEach(ev=>document.addEventListener(ev,e=>{if(e.target.closest('[data-mic]'))e.preventDefault()},true));
document.addEventListener('click',e=>{const b=e.target.closest('[data-mic]');if(!b)return;e.preventDefault();e.stopPropagation();
  if(b.dataset.mic==='lang'){const i=LANGS.findIndex(x=>x[0]===lang);lang=LANGS[(i+1)%LANGS.length][0];try{localStorage.setItem('walue-voice',lang)}catch(e){}
    const was=on;if(was)stop(true);paintBtn();toast(lang==='hi-IN'?'Voice typing: Hindi':'Voice typing: English');if(was)start();return}
  on?stop():start()},true);
/* "Done" or leaving the page stops listening */
document.addEventListener('click',e=>{if(on&&e.target.closest('[data-fmt="done"],[data-act="list"],[data-act="close"]'))stop()},true);

function paintBtn(){const b=$('.vmic'),l=$('.vlang');const L=LANGS.find(x=>x[0]===lang)||LANGS[0];
  if(b){b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'Stop voice typing':'Start voice typing');b.querySelector('span').textContent=on?'Stop':'Speak'}
  if(l)l.textContent=L[1];const v=$('.vlive');if(v){v.textContent=on?(interim||'Listening…'):'';v.classList.toggle('show',on)}}

function start(){
  if(!SR){toast("This browser can't do voice typing. Use the mic on your keyboard instead.");return}
  const t=$('.bodyta');if(!t)return;t.focus();
  rec=new SR();rec.lang=lang;rec.continuous=true;rec.interimResults=true;rec.maxAlternatives=1;
  rec.onresult=ev=>{let fin='';interim='';
    for(let i=ev.resultIndex;i<ev.results.length;i++){const r=ev.results[i];if(r.isFinal)fin+=r[0].transcript;else interim+=r[0].transcript}
    if(fin)insert(fin);paintBtn()};
  rec.onerror=ev=>{if(ev.error==='not-allowed'||ev.error==='service-not-allowed'){stop();toast('Allow microphone access for Walue to use voice typing')}
    else if(ev.error==='network'){stop();toast('Voice typing needs an internet connection')}
    else if(ev.error==='audio-capture'){stop();toast("Couldn't find a microphone")}};
  rec.onend=()=>{if(on&&$('.bodyta')){try{rec.start()}catch(e){}}else if(on)stop(true)};  /* phones stop after a pause, so keep going until you tap Stop */
  try{rec.start();on=true;interim='';paintBtn()}catch(e){toast("Couldn't start voice typing")}
}
function stop(quiet){on=false;interim='';if(rec){rec.onend=null;try{rec.stop()}catch(e){}}rec=null;paintBtn()}

/* spoken words → text at the cursor, with a few spoken commands */
function tidy(s){return s.replace(/\s*\b(new line|next line|nayi line)\b\s*/gi,'\n').replace(/\s*\bnew paragraph\b\s*/gi,'\n\n')
  .replace(/\s*\b(full stop|period)\b/gi,'.').replace(/\s*\bcomma\b/gi,',').replace(/\s*\bquestion mark\b/gi,'?').replace(/\s*\bexclamation mark\b/gi,'!')
  .replace(/\s*\bnew bullet\b\s*/gi,'\n- ').replace(/\s*\bnew checkbox\b\s*/gi,'\n- [ ] ')}
function insert(raw){const t=$('.bodyta');if(!t){stop(true);return}
  let s=tidy(raw.trim());if(!s)return;
  const v=t.value,a=t.selectionStart??v.length,b=t.selectionEnd??v.length,before=v.slice(0,a);
  const startOfLine=!before||/\n$/.test(before),afterStop=/[.!?]\s*$/.test(before);
  if(!startOfLine&&!/^[\n.,?!]/.test(s)&&!/\s$/.test(before))s=' '+s;
  if(startOfLine||afterStop||!before.trim())s=s.replace(/^(\s*(?:- \[ \] |- )?)([a-z])/,(m,p,c)=>p+c.toUpperCase());
  s=s.replace(/(\n(?:- \[ \] |- )?|[.!?] )([a-z])/g,(m,p,c)=>p+c.toUpperCase());
  t.value=before+s+v.slice(b);const c=a+s.length;t.setSelectionRange(c,c);
  t.dispatchEvent(new Event('input',{bubbles:true}));
}
window.walueVoice={start,stop,get on(){return on}};
})();
