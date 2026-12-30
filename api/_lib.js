// Shared helpers for Walue's server functions: Supabase calls, CORS and request bodies.
// The key below is Supabase's public "publishable" key (safe in the browser); secrets live in Vercel env vars.
const SB='https://wdndkcajtaahqiywbxva.supabase.co',KEY='sb_publishable_H2f7abhoQpX8J_Ky_MWdVg_2xObnQ7X';
exports.BASE='https://walue.in';
/* serve the OAuth + MCP addresses for whichever domain was used (walue.in, or the old walue.vercel.app for people who connected before) */
exports.baseOf=function(req){const h=String((req.headers&&(req.headers['x-forwarded-host']||req.headers.host))||'').split(',')[0].trim().toLowerCase();return ['walue.in','walue.vercel.app'].includes(h)?'https://'+h:'https://walue.in'};
exports.rpc=async function(fn,args){
  const r=await fetch(SB+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json'},body:JSON.stringify(args)});
  const t=await r.text();let j;try{j=t?JSON.parse(t):null}catch{j=t}
  if(!r.ok){const e=new Error((j&&j.message)||('rpc '+r.status));e.status=r.status;throw e}
  return j;
};
exports.cors=function(res){
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Methods','GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id, Last-Event-ID');
  res.setHeader('Access-Control-Expose-Headers','WWW-Authenticate, Mcp-Session-Id');
};
exports.body=function(req){
  let b=req.body;
  if(typeof b==='string'){try{b=JSON.parse(b)}catch{b=Object.fromEntries(new URLSearchParams(b))}}
  return b||{};
};
