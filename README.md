# CollabNote

CollabNote is a Nuxt 3 + Supabase collaborative workspace MVP. It supports projects, project documents, realtime rich-text collaboration, project file uploads and project invitation requests themes.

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
