/* Starter folders for new people: made for students, with a few example pages */
(function(){
const STARTER=[
  ['Classes','tennis',['Notes','Assignments','Exams']],
  ['Journal','basketball',['Daily','Thoughts']],
  ['To-do','track',['This week','Someday']],
  ['Ideas','tabletennis',['Projects','Random']],
  ['Music','badminton',['Playlists','Notes']],
  ['Files','golf',['Docs','Photos']]];
const PAGES={
  'Journal/Daily':['Welcome to Walue 👋',`Walue keeps your notes in folders, and each folder has tabs.

# Try these
- [ ] Open a folder and add a tab with +
- [ ] Make a page with + New page
- [ ] Tick this box (tap it)
- [ ] Import a playlist in Music → ♫ Playlist
- [ ] Add a PDF or photo to a page in Files
- [ ] Tap ✦ Use with AI on the home screen so Claude or ChatGPT can read your notes

Rename a folder with the pencil. Tap the tab you're on to rename it. Deleted stuff goes to the Recycle bin in the Me menu for 30 days.`],
  'Classes/Assignments':['Example: assignment tracker',`Make one page per subject, or one for the whole term. Tick things off as you go.

- [ ] Physics lab report · due Mon
- [ ] Read chapter 4 · before Wed's class
- [x] Submit maths worksheet

Tip: a dash and a space makes a bullet, and the ☐ Check button makes a checkbox.`],
  'Music/Playlists':['How playlists work',`Tap ♫ Playlist at the top of this tab and paste a YouTube Music or YouTube playlist link (Share → Copy link). Walue saves every song on one page.

Then tap ▶ next to any song to play it right here, or tap the song name to open it in YouTube Music. Tap ↻ Sync songs on the page any time to pull in new songs.

The playlist needs to be Public or Unlisted.`],
  'Files/Docs':['Put files here',`Open any page and tap ＋ Add file to add PDFs, Word docs, slides, spreadsheets or photos. They sync to every device you sign in on, and Claude or ChatGPT can read them too.`]
};
window.seed=seed=async function(){
  const {data:fs,error}=await sb.from('walue_folders').insert(STARTER.map(([name,sport],i)=>({name,sport,position:i}))).select();
  if(error)throw error;
  const tabRows=[];fs.forEach(f=>{const d=STARTER.find(x=>x[0]===f.name);d[2].forEach((n,i)=>tabRows.push({folder_id:f.id,name:n,position:i}))});
  const {data:ts,error:e2}=await sb.from('walue_tabs').insert(tabRows).select();if(e2)throw e2;
  const rows=Object.entries(PAGES).map(([k,[title,body]])=>{const [fn,tn]=k.split('/');const f=fs.find(x=>x.name===fn),t=ts.find(x=>x.folder_id===f.id&&x.name===tn);return {folder_id:f.id,tab_id:t.id,title,body,entry_date:today()}});
  const {data:pg}=await sb.from('walue_pages').insert(rows).select();
  S.folders=fs;S.tabs=ts;S.pages=pg||[];
};
})();
