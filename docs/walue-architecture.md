# How Walue's code fits together

Walue is plain JavaScript with no build step. `index.html` loads the scripts in this order:

```
errs.js  →  supabase-js (CDN)  →  art.js  sam.js  →  app.js  →  sync.js  starter.js  wm.js  ext.js  files.js
bin.js  share.js  yt.js  pw.js  player.js  li.js  tabs.js  voice.js  lock.js  acct.js  emo.js  friends.js  music.js  back.js  welcome.js
```

## The pattern: each feature wraps the one before it

`app.js` defines the core functions as globals. Each feature file after it saves the current version and
replaces it with one that adds its own bit, then calls the saved one. So **load order matters**: the last
file to wrap a function runs first.

Who wraps what (besides `app.js`, which defines them):

| Function | What it does | Wrapped by |
|---|---|---|
| `load` | Fetch folders and pages | sync, files, lock, emo, friends |
| `flush`, `queueSave` | Save edits | sync |
| `run` | Start-up after sign-in | sync, ext |
| `renderHome` | Draw the folder stack | share, player, lock, friends, music |
| `renderView` | Draw an open folder | wm, files, bin, tabs, lock, friends |
| `openFolder` | Open a folder | ext, lock |
| `editor` | Draw a page's editor | ext, files, yt, player, li, voice, lock, emo, friends |
| `list` | Draw a list page | ext, files, bin, yt, player, li, tabs, lock, emo |
| `renderAuth` | Sign-in screen | sync, wm, pw, welcome |

## Adding a feature

1. Make a new file, e.g. `thing.js`, with a comment at the top saying what it does.
2. Wrap only the functions you need, and always call the saved original.
3. Add it to `index.html` (after the files it depends on) and to the file list in `sw.js`, then bump the cache name in `sw.js`.

## Server side

- `api/mcp.js`: the MCP server Claude connects to. Tools: `about_me`, `list_folders`, `search_pages`, `read_pages`, `get_attachment`, `add_page`, `append_to_page`. Locked or encrypted pages are hidden unless a page is marked OK for Claude.
- `api/oauth.js`: sign-in for MCP clients (discovery, registration, tokens). Tokens are stored in `walue_mcp_tokens`.
- `api/share-target.js`: receives things shared from the phone's share sheet.
- `api/yt.js`: reads YouTube playlists for import.

## Later

The wrapping pattern works but gets hard to follow as features grow. A future clean-up could give each feature
a small hook (e.g. `onEditor(fn)`) instead of replacing globals. Not done yet, because it touches every file and
the current setup is tested and working.
