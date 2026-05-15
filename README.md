# CollabNote

CollabNote is a Nuxt 3 + Supabase collaborative workspace MVP. It supports projects, project documents, realtime rich-text collaboration, project file uploads, project invitation requests, English/Turkish UI, and light/dark themes.

## Features

- Supabase email/password authentication
- Project dashboard
- Create, rename and delete projects
- Create, rename and delete documents inside projects
- TipTap rich-text editor
- Slash command menu with mouse, Enter and Tab selection
- Bubble formatting menu
- Markdown shortcuts through TipTap StarterKit
- Yjs + Supabase Realtime Broadcast collaborative document editing
- Multiplayer cursor/caret labels showing collaborator names near the editing line
- Autosave to Supabase with RPC
- Project file upload, download and delete using Supabase Storage
- Project invitation requests; users join only after accepting
- Realtime dashboard refresh for projects, documents, files and invitations
- Turkish and English UI
- Light/dark theme
- Vercel-ready Nuxt app

## Tech stack

- Nuxt 3
- Vue 3 Composition API
- TypeScript
- Tailwind CSS
- Supabase Auth
- Supabase PostgreSQL
- Supabase Storage
- Supabase RLS and RPC functions
- TipTap
- Yjs
- Supabase Realtime Broadcast

## Install

```bash
npm install
```

## Environment variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Example `.env`:

```env
NUXT_PUBLIC_SUPABASE_URL=https://useurjpsclahwyeidetb.supabase.co
NUXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_or_publishable_key
```

Do not put a service role key in the frontend.

## Supabase setup

1. Open Supabase.
2. Create/open your project.
3. Go to **SQL Editor**.
4. Paste the complete contents of `supabase/schema.sql`.
5. Run the SQL.
6. Go to **Authentication → Providers**.
7. Enable email/password auth.
8. For local testing, you may turn email confirmation OFF.
9. Go to **Authentication → URL Configuration**.
10. Set Site URL:

```text
http://localhost:3000
```

11. Add Redirect URLs:

```text
http://localhost:3000/**
https://your-vercel-domain.vercel.app/**
```

The SQL also creates the private Supabase Storage bucket:

```text
project-files
```

## Run locally

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## Build

```bash
npm run build
npm run preview
```

## Vercel deployment

1. Push the project to GitHub.
2. Import the repository in Vercel.
3. Add these environment variables in Vercel:

```env
NUXT_PUBLIC_SUPABASE_URL=https://useurjpsclahwyeidetb.supabase.co
NUXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_or_publishable_key
```

4. Deploy.
5. Add your Vercel URL to Supabase Auth redirect URLs.

## Database notes

The schema uses RPC functions for critical mutations:

- `create_project`
- `rename_project`
- `soft_delete_project`
- `create_document`
- `rename_document`
- `soft_delete_document`
- `update_document_state`
- `invite_project_by_email`
- `respond_project_invitation`
- `create_project_file`
- `soft_delete_project_file`

The frontend does not use direct document inserts/updates for critical document mutations.

## Tables

- `profiles`
- `projects`
- `project_members`
- `project_invitations`
- `documents`
- `project_files`

## Realtime

The dashboard subscribes to Supabase realtime table changes for:

- projects
- documents
- project files
- project invitations

The editor uses Yjs updates transported over Supabase Realtime Broadcast for live rich-text collaboration. This avoids depending on public y-webrtc signaling servers.

## Known limitations

- This is still an MVP.
- Existing document-only data is not migrated into projects.
- Supabase Realtime Broadcast public signaling can fail on some networks.
- File uploads use Supabase Storage and are limited by your Supabase project limits.
- Invitation requests only work for already registered users.
- Line-level author names are shown through live collaboration caret labels, not permanent per-line history.
- No comments, version history, nested pages, public links, or advanced permissions yet.

## Future improvements

- Workspaces
- Nested pages
- Version history
- Comments
- File previews
- Better permission roles
- Dedicated websocket server instead of Supabase Realtime Broadcast
- Offline IndexedDB persistence
- Export to Markdown/PDF
- Public share links
