// Walue MCP server: lets Claude read and add notes (about_me, list_folders, search_pages, read_pages, get_attachment, add_page, append_to_page).
// Locked and encrypted pages are never shown.
const {baseOf,rpc,cors,body}=require('./_lib');
const INSTRUCTIONS="Walue is the user's personal notes app: folders (Journal, Ideas, Music, etc.), each with tabs, each tab holding dated pages. A page can be a list (e.g. a playlist), so a name the user mentions may be a page title rather than a tab. Call about_me at the start of a conversation to learn who the user is. Use list_folders to see what exists, search_pages to find pages by words (typos are tolerated), folder or date range, and read_pages for full text (it also lists each page's attachments: photos, PDFs, Word, PowerPoint, Excel and other files). Use get_attachment to look at a photo or read the text of a PDF, Word doc, slide deck, spreadsheet or text file. When the user asks you to catch up on their notes or journal, search by date range with include_text. Only write when the user asks: add_page for a new page, append_to_page to add lines to an existing one. Text uses simple markdown: '- ' bullets, '- [ ] ' checkboxes, '**bold**', '# ' headings.";
const TOOLS=[
 {name:'about_me',title:'About the user',description:'The user\'s own "About me" note from Walue: who they are, what they\'re working on and how they like answers. Read this first in a new conversation.',
  inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,openWorldHint:false}},
 {name:'list_folders',title:'List Walue folders',description:'List all of the user\'s Walue folders with their tabs, page counts and when each was last edited.',
  inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,openWorldHint:false}},
 {name:'search_pages',title:'Search Walue pages',description:'Find pages in Walue, including words inside attached PDFs, docs, slides and sheets. Every word in query must appear in the title or text, with small typos tolerated (leave query empty to list pages). Filter by folder name and by date range (YYYY-MM-DD, inclusive). Best matches first, then newest. Returns a short snippet of each page unless include_text is true, which returns the full text (up to 20,000 characters per page).',
  inputSchema:{type:'object',properties:{query:{type:'string',description:'Words to look for. Empty lists everything.'},folder:{type:'string',description:'Folder name, e.g. Journal'},from:{type:'string',description:'Earliest page date, YYYY-MM-DD'},to:{type:'string',description:'Latest page date, YYYY-MM-DD'},limit:{type:'integer',minimum:1,maximum:50,description:'Max pages (default 20)'},include_text:{type:'boolean',description:'Return full page text instead of a snippet'}},additionalProperties:false},
  annotations:{readOnlyHint:true,openWorldHint:false}},
 {name:'read_pages',title:'Read Walue pages',description:'Read the full text of up to 20 pages by id (ids come from search_pages), plus a list of each page\'s attachments.',
  inputSchema:{type:'object',properties:{ids:{type:'array',items:{type:'string'},minItems:1,maxItems:20}},required:['ids'],additionalProperties:false},
  annotations:{readOnlyHint:true,openWorldHint:false}},
 {name:'get_attachment',title:'Open a Walue attachment',description:'Open a file attached to a Walue page (attachment ids come from read_pages or search_pages). Photos come back as images you can see; PDFs, Word docs, PowerPoint decks (slide by slide, with speaker notes), Excel sheets and text files come back as their text (up to 60,000 characters).',
  inputSchema:{type:'object',properties:{id:{type:'string',description:'Attachment id'}},required:['id'],additionalProperties:false},
  annotations:{readOnlyHint:true,openWorldHint:false}},
 {name:'add_page',title:'Add a page to Walue',description:'Create a new page in one of the user\'s folders. Only use when the user asks to save something. If the tab doesn\'t exist it is created; with no tab the folder\'s first tab is used. Never edits or deletes existing pages.',
  inputSchema:{type:'object',properties:{folder:{type:'string',description:'Folder name, e.g. Journal'},tab:{type:'string',description:'Tab name (optional)'},title:{type:'string'},text:{type:'string',description:'Page text'},date:{type:'string',description:'Page date YYYY-MM-DD (default today)'}},required:['folder','title','text'],additionalProperties:false},
  annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:false,openWorldHint:false}},
 {name:'append_to_page',title:'Add to a Walue page',description:'Add lines to the end of an existing page (e.g. a new song on a playlist or a new item on a list). Only use when the user asks. Match the page\'s existing format (e.g. "Song by Artist" per line). Never removes or changes what is already there.',
  inputSchema:{type:'object',properties:{id:{type:'string',description:'Page id from search_pages'},text:{type:'string',description:'Text to add on new line(s) at the end'}},required:['id','text'],additionalProperties:false},
  annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:false,openWorldHint:false}}
];
const isDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function callTool(tok,name,a){
  a=a||{};
  if(name==='about_me'){const r=await rpc('walue_mcp_about',{p_token:tok});return r.about_me?r:{about_me:'',note:'The user has not written an About me note yet. They can add one in the Walue app (Me button on the home screen).'}}
  if(name==='append_to_page'){if(!UUID.test(String(a.id||'')))throw new Error('Give a page id from search_pages');return await rpc('walue_mcp_append',{p_token:tok,p_id:a.id,p_text:String(a.text||'')})}
  if(name==='list_folders')return await rpc('walue_mcp_folders',{p_token:tok});
  if(name==='search_pages')return await rpc('walue_mcp_search',{p_token:tok,p_query:a.query||'',p_folder:a.folder||null,p_from:isDate(a.from)?a.from:null,p_to:isDate(a.to)?a.to:null,p_limit:a.limit||20,p_full:!!a.include_text});
  if(name==='read_pages'){const ids=(Array.isArray(a.ids)?a.ids:[]).filter(x=>UUID.test(String(x))).slice(0,20);if(!ids.length)throw new Error('Give page ids from search_pages');return await rpc('walue_mcp_read',{p_token:tok,p_ids:ids})}
  if(name==='add_page'){if(!a.folder)throw new Error('folder is required');return await rpc('walue_mcp_add',{p_token:tok,p_folder:String(a.folder),p_tab:a.tab?String(a.tab):null,p_title:String(a.title||''),p_body:String(a.text||''),p_date:isDate(a.date)?a.date:null})}
  const e=new Error('Unknown tool: '+name);e.code=-32602;throw e;
}
async function getAttachment(tok,id){
  if(!UUID.test(String(id||'')))throw new Error('Give an attachment id from read_pages');
  const r=await fetch('https://wdndkcajtaahqiywbxva.supabase.co/functions/v1/walue-file',{method:'POST',headers:{'Content-Type':'application/json',apikey:'sb_publishable_H2f7abhoQpX8J_Ky_MWdVg_2xObnQ7X'},body:JSON.stringify({token:tok,id})});
  const f=await r.json().catch(()=>({}));
  if(!r.ok||!f||f.error)throw new Error(f&&f.error==='not_found'?'No attachment with that id':'Could not open that attachment');
  const KN={pdf:'PDF',word:'Word document',slides:'slide deck',sheet:'spreadsheet',text:'text file',audio:'audio file',video:'video',zip:'archive',file:'file',image:'photo'};const unit=f.kind==='slides'?' slides':f.kind==='sheet'?' sheets':' pages';
  const meta=`${f.name} (${KN[f.kind]||f.kind}${f.pages?', '+f.pages+unit:''}, ${Math.round((f.size||0)/1024)} KB) on page "${f.page||'Untitled'}"`;
  if(f.kind==='image'){
    if(f.data)return [{type:'text',text:meta},{type:'image',data:f.data,mimeType:f.data_mime||'image/jpeg'}];
    return [{type:'text',text:meta+'. '+(f.note||'The image could not be loaded.')}];
  }
  if(f.text)return [{type:'text',text:meta+(f.text_length>60000?' (text cut at 60,000 of '+f.text_length+' characters)':'')+':\n\n'+f.text}];
  return [{type:'text',text:meta+'. '+(f.kind==='pdf'?'No text could be read from this PDF (it may be scanned).':['word','slides','sheet','text'].includes(f.kind)?'No text could be read from this file (older .doc/.ppt/.xls formats are stored but not read).':'This kind of file is stored in Walue but has no text Claude can read.')}];
}
async function handle(tok,m,BASE){
  const id=m.id;const ok=result=>({jsonrpc:'2.0',id,result});const err=(code,message)=>({jsonrpc:'2.0',id,error:{code,message}});
  if(id===undefined||id===null)return null; // notification
  switch(m.method){
    case 'initialize':{let ins=INSTRUCTIONS;try{const r=await rpc('walue_mcp_about',{p_token:tok});if(r&&r.about_me)ins+='\n\nThe user\'s About me note:\n'+String(r.about_me).slice(0,4000)}catch{}
      return ok({protocolVersion:(m.params&&m.params.protocolVersion)||'2025-06-18',capabilities:{tools:{listChanged:true}},serverInfo:{name:'walue',title:'Walue',version:'1.3.0',websiteUrl:BASE},instructions:ins})}
    case 'ping':return ok({});
    case 'tools/list':return ok({tools:TOOLS});
    case 'tools/call':{
      const p=m.params||{};
      if(p.name==='get_attachment'){try{return ok({content:await getAttachment(tok,(p.arguments||{}).id),isError:false})}catch(e){return ok({content:[{type:'text',text:'Error: '+e.message}],isError:true})}}
      try{const data=await callTool(tok,p.name,p.arguments);return ok({content:[{type:'text',text:JSON.stringify(data,null,1)}],isError:false})}
      catch(e){if(e.code===-32602)return err(-32602,e.message);return ok({content:[{type:'text',text:'Error: '+e.message}],isError:true})}
    }
    case 'resources/list':return ok({resources:[]});
    case 'prompts/list':return ok({prompts:[]});
    default:return err(-32601,'Method not found: '+m.method);
  }
}
module.exports=async(req,res)=>{
  const BASE=baseOf(req);
  cors(res);if(req.method==='OPTIONS'){res.statusCode=204;return res.end()}
  const unauth=()=>{res.statusCode=401;res.setHeader('WWW-Authenticate',`Bearer resource_metadata="${BASE}/.well-known/oauth-protected-resource", scope="walue"`);res.setHeader('Content-Type','application/json');res.end(JSON.stringify({error:'invalid_token',error_description:'Sign in to Walue to connect.'}))};
  const m=(req.headers.authorization||'').match(/^Bearer\s+(.+)$/i);const tok=m&&m[1].trim();
  if(!tok)return unauth();
  let valid=false;try{valid=await rpc('walue_mcp_check',{p_token:tok})}catch{}
  if(!valid)return unauth();
  if(req.method!=='POST'){res.statusCode=405;res.setHeader('Allow','POST');return res.end()}
  const b=body(req);const msgs=Array.isArray(b)?b:[b];
  const out=(await Promise.all(msgs.map(x=>handle(tok,x,BASE)))).filter(Boolean);
  if(!out.length){res.statusCode=202;return res.end()}
  res.statusCode=200;res.setHeader('Content-Type','application/json');
  res.end(JSON.stringify(Array.isArray(b)?out:out[0]));
};
