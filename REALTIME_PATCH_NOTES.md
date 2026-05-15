# CollabNote Realtime Patch

This patch removes the dependency on the failing public y-webrtc signaling server and moves live editor synchronization to Supabase Realtime Broadcast.

## Changed

- `composables/useRealtimeEditor.ts`
  - Uses Yjs updates over Supabase Realtime Broadcast.
  - Uses `y-protocols/awareness` for collaborative cursor awareness.
  - Keeps autosave through the existing RPC `update_document_state`.
  - Avoids `wss://y-webrtc-eu.fly.dev` entirely.
  - Broadcasts full Yjs state when a collaborator joins.
  - Fixes duplicate TipTap `link` extension warning by disabling `link` inside StarterKit.

- `package.json`
  - Removed `y-webrtc`.
  - Added `y-protocols`.

## After copying patch files

Run:

```powershell
npm install
Remove-Item -Recurse -Force .nuxt,node_modules\.cache\vite -ErrorAction SilentlyContinue
npm run dev
```

No new SQL is required for this patch.
