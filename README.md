# Walue

A notes app at [walue.in](https://walue.in). Folders of notes with tabs and dated pages, made for students.

## Features

- A welcome screen for new visitors, and sign-in with email or **Continue with Google**
- Everyone picks an @username when they join
- Folders with covers, tabs, and pages that are plain text, lists or checklists
- Works offline; edits wait on the phone and sync later, and never silently overwrite each other
- PIN lock for folders and pages, with real encryption on the device
- Profiles (photo, name, @username, one line), friends in groups, sharing a page or tab with people or a whole group
- Attachments (photos, PDFs), emotes like `:pog:`, voice typing
- **Music (on laptops)**: a ♫ button on the home screen shows your playlists as covers with a mini player; import playlists from YouTube Music or Spotify; the player can be dragged anywhere
- Recycle bin (30 days), backups, password reset
- **Claude can read it**: an MCP server (`api/mcp.js`) lets Claude search and add notes. Locked pages are never shown to AI.

## Files

| File | What it does |
|---|---|
| `index.html` | The page; loads every script below in order |
| `app.js` | The core: folders, tabs, pages, the editor, sign-in |
| `sync.js` | Offline saving and conflict warnings |
| `ext.js` | Search, the Me sheet, import, formatted pages |
| `friends.js` | Profiles, friends, groups and sharing |
| `lock.js` | PIN lock and encryption |
| `files.js`, `emo.js`, `voice.js`, `player.js`, `yt.js`, `music.js`, `li.js`, `tabs.js`, `bin.js`, `acct.js`, `pw.js`, `share.js`, `starter.js` | One feature each (see the comment at the top of each file) |
| `welcome.js` | The welcome screen and Continue with Google |
| `delete-account.html` | Public page explaining how to delete your account (walue.in/delete-account), for the Play Store |
| `back.js` | The phone's back button closes the open sheet instead of leaving the app |
| `art.js`, `sam.js`, `wm.js` | Drawings: folder covers, stickers, the logo |
| `errs.js` | Sends errors to Walue's own database so bugs show up early |
| `sw.js` | Offline helper (cache name `walue-vNN`; bump it when files change) |
| `api/` | Vercel functions: the MCP server, OAuth, share target, YouTube and Spotify import |

How the scripts build on each other is in [`docs/walue-architecture.md`](docs/walue-architecture.md).

## Running it locally

It's static files, so any local server works:

```
npx serve .
```

The `api/` functions need `vercel dev` and the env var `YOUTUBE_API_KEY` (only for playlist import).

## Database

The database layout (tables, functions, row-level security) is in [`supabase/`](supabase).

## Secrets

No secrets are in this repo. API keys live in Vercel environment variables. The Supabase URL and "publishable" key in the code are public by design; the data is protected by row-level security.

## Licence

All rights reserved. You're welcome to read the code; please don't reuse it without asking.
