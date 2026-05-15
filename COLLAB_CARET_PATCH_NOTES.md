Collab caret UI patch

This patch changes the collaborator indicator from the default colored top label/highlight into a small inline badge placed to the right end of the active typing position.

Files included:
- collabnote/composables/useRealtimeEditor.ts
- collabnote/assets/css/main.css

After copying these files over your existing project, restart Nuxt:

  npm install
  Remove-Item -Recurse -Force .nuxt,node_modules\.cache\vite -ErrorAction SilentlyContinue
  npm run dev
