# CollabNote Patch 2

This patch changes CollabNote from a simple document-only MVP into a project-based collaboration MVP.

## Important

This patch changes the database schema. After copying files, run `supabase/schema.sql` again in Supabase SQL Editor.

The schema reset is destructive for CollabNote public tables:

- projects
- project_members
- project_invitations
- documents
- project_files
- profiles

It does not drop `auth.users`.

## What changed

- Added light/dark theme toggle.
- Redesigned the UI with modern glass cards, smoother hover states, page animations and dark mode.
- Added projects.
- Documents now belong to projects.
- Added file upload/download/delete per project using Supabase Storage bucket `project-files`.
- Added project invitation requests.
- Users are added to a project only after accepting the invitation.
- Added realtime refresh subscriptions for projects, documents, files and invitations.
- Added Turkish translations for slash commands and remaining UI text.
- Slash command menu now supports Enter and Tab selection, not just mouse click.
- Projects/documents can be renamed.
- Projects/documents/files can be deleted.
- Document collaborator cursor names are shown through TipTap CollaborationCaret near the editing line.

## After copying the patch

```bash
npm install
npm run dev
```

Then run the new SQL:

```text
supabase/schema.sql
```

## Supabase Storage

The SQL creates a private Supabase Storage bucket named:

```text
project-files
```

It also creates storage RLS policies so project members can read/download files and project editors can upload/delete files.

## Notes

- Existing old documents are not migrated because this patch intentionally rebuilds the data model around projects.
- Supabase Realtime must be enabled for the automatic table refresh behavior to work. The SQL attempts to add the new tables to `supabase_realtime` publication.
- y-webrtc still handles live editor content collaboration and cursor labels.
