// Walue OAuth for MCP clients: discovery metadata, client registration and token exchange.
const {baseOf,rpc,cors,body}=require('./_lib');
module.exports=async(req,res)=>{
  const BASE=baseOf(req);cors(res);if(req.method==='OPTIONS'){res.statusCode=204;return res.end()}
  const op=(req.query&&req.query.op)||'';
  const json=(code,obj)=>{res.statusCode=code;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(obj))};
  try{
    if(op==='prm')return json(200,{resource:BASE+'/mcp',authorization_servers:[BASE],bearer_methods_supported:['header'],scopes_supported:['walue'],resource_name:'Walue'});
    if(op==='meta')return json(200,{issuer:BASE,authorization_endpoint:BASE+'/authorize',token_endpoint:BASE+'/token',registration_endpoint:BASE+'/register',
      response_types_supported:['code'],grant_types_supported:['authorization_code','refresh_token'],code_challenge_methods_supported:['S256'],
      token_endpoint_auth_methods_supported:['none'],scopes_supported:['walue'],service_documentation:BASE});
    if(op==='register'){
      if(req.method!=='POST')return json(405,{error:'invalid_request'});
      const b=body(req);const uris=Array.isArray(b.redirect_uris)?b.redirect_uris.map(String):[];
      let id;try{id=await rpc('walue_mcp_register',{p_name:String(b.client_name||'MCP client'),p_uris:uris})}
      catch(e){return json(400,{error:'invalid_redirect_uri',error_description:'redirect_uris must be https (or http://localhost)'})}
      return json(201,{client_id:id,client_id_issued_at:Math.floor(Date.now()/1000),client_name:b.client_name||'MCP client',redirect_uris:uris,
        grant_types:['authorization_code','refresh_token'],response_types:['code'],token_endpoint_auth_method:'none',scope:'walue'});
    }
    if(op==='token'){
      if(req.method!=='POST')return json(405,{error:'invalid_request'});
      const b=body(req);let cid=b.client_id||null;
      const ah=req.headers.authorization||'';if(!cid&&/^Basic /i.test(ah)){try{cid=decodeURIComponent(Buffer.from(ah.slice(6),'base64').toString().split(':')[0])}catch{}}
      try{
        if(b.grant_type==='authorization_code')return json(200,await rpc('walue_mcp_exchange',{p_code:String(b.code||''),p_verifier:String(b.code_verifier||''),p_client:cid,p_redirect:b.redirect_uri||null}));
        if(b.grant_type==='refresh_token')return json(200,await rpc('walue_mcp_refresh',{p_refresh:String(b.refresh_token||''),p_client:cid}));
        return json(400,{error:'unsupported_grant_type'});
      }catch(e){return json(400,{error:'invalid_grant',error_description:'The code or refresh token is invalid or expired.'})}
    }
    return json(404,{error:'not_found'});
  }catch(e){return json(500,{error:'server_error'})}
};
