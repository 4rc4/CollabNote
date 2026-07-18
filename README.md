# CollabNote

CollabNote is a calm, local-first workspace for projects, rich-text documents, and reference files. It runs without external services in guest mode and can optionally connect to Supabase for authenticated cloud collaboration.

## What works without Supabase

- One-click guest access with a persistent device workspace
- Project and document create, rename, and delete flows
- TipTap rich-text editor, slash commands, task lists, and autosave
- File upload, download, and delete using IndexedDB
- Turkish and English UI
- Responsive light/dark interface with reduced-motion support

Guest project and document metadata is stored in `localStorage`; uploaded file blobs are stored in IndexedDB. Signing out does not delete the device workspace, but clearing browser data does.

## Optional Supabase cloud mode

When both variables below are present, CollabNote keeps the existing Supabase-backed account, database, storage, invitations, presence, and realtime editor flows:

```bash
NUXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NUXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

Apply [supabase/schema.sql](./supabase/schema.sql) to a new Supabase project before using cloud mode. When the variables are missing, the application automatically presents local guest mode instead of failing.

## Development

```bash
npm install
npm run dev
```

Quality checks:

```bash
npm run typecheck
npm run build
npm audit
```

## Stack

- Nuxt 3 and Vue 3
- TypeScript and Tailwind CSS
- TipTap and Yjs
- LocalStorage and IndexedDB fallback
- Optional Supabase Auth, PostgreSQL, Realtime, and Storage
