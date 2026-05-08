# SyncNote

A lightweight floating notepad + todo app that lives in your system tray and syncs across devices in real time using Supabase.

---

## Features

- 🗒️ **Notes** — Freeform plain-text notes with inline editing, pin, and delete
- ✅ **Todos** — Simple checklist with pin, done state, and optional due date
- 🔍 **Search** — Instant client-side filtering in each tab
- 🔄 **Real-time sync** — Supabase Realtime keeps all devices in sync
- 📦 **Offline-first** — Local SQLite cache; queued writes flush on reconnect
- 🔒 **Auth** — Email + password via Supabase Auth
- 🖥️ **System tray** — No taskbar icon; lives quietly in the tray
- ⌨️ **Global shortcut** — `Ctrl+Shift+N` (or `Cmd+Shift+N` on Mac) to toggle

---

## Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [Rust](https://rustup.rs/) (latest stable)
- [Tauri CLI v2](https://tauri.app/start/prerequisites/)
- A [Supabase](https://supabase.com/) account

---

## Setup

### 1. Clone and install dependencies

```bash
git clone <repo>
cd syncnote
npm install
```

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Open the SQL Editor and run the contents of `supabase/schema.sql`
3. Go to **Database → Replication** and enable Realtime for the `notes` and `todos` tables

### 3. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env`:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Find these in your Supabase project under **Settings → API**.

### 4. Add tray icon

Place your tray icon at `src-tauri/icons/tray.png` (a 32×32 or 64×64 PNG works well).

### 5. Run in development

```bash
npm run tauri dev
```

### 6. Build for production

```bash
npm run tauri build
```

---

## Project structure

```
syncnote/
├── src-tauri/
│   ├── src/
│   │   ├── main.rs        # App init, tray, global shortcut
│   │   ├── commands.rs    # Tauri commands (SQLite ops, window control)
│   │   └── db.rs          # SQLite schema + CRUD
│   ├── capabilities/
│   │   └── default.json   # Tauri v2 permissions
│   └── tauri.conf.json
├── src/
│   ├── main.tsx
│   ├── App.tsx            # Auth gate
│   ├── styles.css         # Global styles + CSS variables
│   ├── types.ts           # Shared TypeScript types
│   ├── windows/
│   │   ├── MainPanel.tsx  # The floating panel
│   │   └── AuthWindow.tsx # Login / sign-up
│   ├── components/
│   │   ├── NoteItem.tsx
│   │   ├── TodoItem.tsx
│   │   ├── QuickAdd.tsx
│   │   └── SearchBar.tsx
│   ├── store/
│   │   ├── notesStore.ts  # Zustand notes store
│   │   └── todosStore.ts  # Zustand todos store
│   └── lib/
│       ├── supabase.ts    # Supabase client
│       ├── sync.ts        # Realtime + offline queue
│       └── db.ts          # Tauri command helpers
├── supabase/
│   └── schema.sql         # Full DB schema + RLS
└── .env.example
```

---

## Architecture

### Sync flow

```
User action
    │
    ▼
Optimistic UI update (Zustand store)
    │
    ├──▶ Write to local SQLite (immediate, via Tauri command)
    │
    └──▶ Upsert to Supabase (async, best-effort)
              │
              ▼
         Supabase Realtime broadcasts to other devices
              │
              ▼
         Remote device: update SQLite + Zustand store
```

### Duplicate prevention

When a local write echoes back via Realtime, `sync.ts` checks the ID against a `localWriteIds` set and skips it — preventing double-applies.

### Offline support

- Notes written offline have `synced_at = null` in SQLite
- On reconnect, unsynced records are flushed to Supabase
- Zustand remains the source of truth for UI; SQLite is the durable cache

---

## Keyboard shortcut

| Platform | Shortcut |
|----------|----------|
| Windows / Linux | `Ctrl + Shift + N` |
| macOS | `Cmd + Shift + N` |

Pressing the shortcut toggles the panel open/closed from anywhere on your desktop.

---

## Tray menu

- **Open SyncNote** — shows the floating panel
- **Sign out** — clears session and shows auth screen  
- **Quit** — exits the app

---

## License

MIT
