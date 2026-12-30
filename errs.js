/* Walue error reports: anything that breaks is sent to Walue's own database (one table, write-only), so bugs show up before people report them. */
(function(){
const URL_='https://wdndkcajtaahqiywbxva.supabase.co/rest/v1/walue_errors',KEY='sb_publishable_H2f7abhoQpX8J_Ky_MWdVg_2xObnQ7X',VER='2026-12-25';
const seen=new Set();let sent=0;
function token(){try{const s=JSON.parse(localStorage.getItem('sb-wdndkcajtaahqiywbxva-auth-token')||'null');return s&&s.access_token&&s.expires_at*1000>Date.now()?s:null}catch(e){return null}}
function report(kind,err,extra){
  try{
    const msg=String((err&&(err.message||err.msg||err.error_description))||err||'').slice(0,900)+(extra?' | '+String(extra).slice(0,90):'');
    if(!msg||/ResizeObserver loop|Script error\.?$/i.test(msg))return;
    const sig=kind+msg;if(seen.has(sig)||sent>=25)return;seen.add(sig);sent++;
    const s=token();const body={kind:String(kind).slice(0,40),msg,stack:String((err&&err.stack)||'').slice(0,3800),url:location.pathname.slice(0,400),ua:navigator.userAgent.slice(0,290),ver:VER};
    if(s&&s.user)body.user_id=s.user.id;
    fetch(URL_,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',apikey:KEY,Authorization:'Bearer '+(s?s.access_token:KEY),Prefer:'return=minimal'},body:JSON.stringify(body)}).catch(()=>{});
  }catch(e){}
}
addEventListener('error',e=>{if(e&&e.error)report('crash',e.error);else if(e&&e.message)report('crash',e.message,(e.filename||'')+':'+(e.lineno||''))});
addEventListener('unhandledrejection',e=>{const r=e&&e.reason;if(r&&/Failed to fetch|NetworkError|Load failed|network/i.test(String(r.message||r)))return;report('promise',r)});
window.walueReport=report;
})();
