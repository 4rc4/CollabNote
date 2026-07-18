import type { RealtimeChannel, User } from '@supabase/supabase-js'
import type { Editor as TipTapEditor, JSONContent } from '@tiptap/vue-3'
import type * as Y from 'yjs'
import type { Awareness } from 'y-protocols/awareness'
import type { CollabDocument, Profile } from '~/types/database'
import type { EditorUser, RealtimeStatus, SaveStatus } from '~/types/editor'
import { base64ToUint8Array, uint8ArrayToBase64 } from '~/utils/base64'
import { debounce, type DebouncedFunction } from '~/utils/debounce'
import { getDefaultDocumentContent, isValidTipTapDocument } from '~/utils/documentDefaults'

interface InitializeEditorOptions {
  document: CollabDocument
  currentUser: User
  profile: Profile | null
  placeholder: string
  onSaved?: (document: CollabDocument) => void
}

type ExtensionFactory = {
  configure?: (options?: unknown) => unknown
}

type BroadcastPayload = {
  senderId?: string
  documentId?: string
  updateBase64?: string
}

type SupabaseBroadcastResponse = {
  payload?: BroadcastPayload
}

type PresenceState = {
  user?: EditorUser
  documentId?: string
  tabId?: string
  onlineAt?: string
}

type AwarenessUpdateEvent = {
  added: number[]
  updated: number[]
  removed: number[]
}

type MinimalCollaborationProvider = {
  awareness: Awareness
}

function resolveExtension(moduleValue: unknown, namedExport: string): ExtensionFactory {
  const exportsMap = moduleValue as Record<string, unknown>
  return (exportsMap.default || exportsMap[namedExport]) as ExtensionFactory
}

function getUserName(user: User, profile: Profile | null): string {
  const profileName = profile?.display_name?.trim()
  if (profileName) return profileName

  const metadataName = String(user.user_metadata?.display_name || '').trim()
  if (metadataName) return metadataName

  return user.email?.split('@')[0] || 'User'
}

function normalizeContent(value: unknown): JSONContent {
  if (isValidTipTapDocument(value)) {
    return value as JSONContent
  }
  return getDefaultDocumentContent() as JSONContent
}

function getRealtimeChannelName(documentId: string) {
  return `collabnote-document-${documentId}`
}


function getUserInitial(name: string) {
  const trimmed = String(name || '').trim()
  return (trimmed.charAt(0) || '?').toUpperCase()
}

function buildCaretBadge(user: EditorUser) {
  const container = document.createElement('span')
  container.classList.add('collaboration-caret__caret', 'collaboration-caret--line-badge')
  container.style.color = user.color

  const label = document.createElement('span')
  label.classList.add('collaboration-caret__label', 'collaboration-caret__line-badge')
  label.style.setProperty('--collab-user-color', user.color)

  const avatar = document.createElement('span')
  avatar.classList.add('collaboration-caret__avatar')
  avatar.style.backgroundColor = user.color
  avatar.textContent = getUserInitial(user.name)

  const name = document.createElement('span')
  name.classList.add('collaboration-caret__name')
  name.textContent = user.name

  label.appendChild(avatar)
  label.appendChild(name)
  container.appendChild(label)
  return container
}

function getTabId(userId: string, documentId: string) {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${userId}-${documentId}-${crypto.randomUUID()}`
  }
  return `${userId}-${documentId}-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function useRealtimeEditor() {
  const ydoc = shallowRef<Y.Doc | null>(null)
  const provider = shallowRef<MinimalCollaborationProvider | null>(null)
  const editor = shallowRef<TipTapEditor | null>(null)
  const activeUsers = ref<EditorUser[]>([])
  const saveStatus = ref<SaveStatus>('saved')
  const realtimeStatus = ref<RealtimeStatus>('disconnected')
  const realtimeWarning = ref<string | null>(null)

  const { saveDocumentState, isLocalMode } = useDocuments()

  let currentDocumentId: string | null = null
  let currentOnSaved: ((document: CollabDocument) => void) | null = null
  let currentTabId: string | null = null
  let yjsModule: typeof import('yjs') | null = null
  let awarenessModule: typeof import('y-protocols/awareness') | null = null
  let awareness: Awareness | null = null
  let broadcastChannel: RealtimeChannel | null = null
  let debouncedAutosave: DebouncedFunction<[]> | null = null
  let debouncedFullSync: DebouncedFunction<[]> | null = null
  let ydocUpdateHandler: ((update: Uint8Array, origin: unknown) => void) | null = null
  let awarenessUpdateHandler: ((update: AwarenessUpdateEvent, origin: unknown) => void) | null = null
  const broadcastOrigin = { source: 'supabase-realtime-broadcast' }

  const updateActiveUsers = () => {
    const currentAwareness = awareness
    if (!currentAwareness) {
      activeUsers.value = []
      return
    }

    try {
      const states = Array.from(currentAwareness.getStates().values()) as PresenceState[]
      const users = states
        .map((state) => state?.user)
        .filter((candidate): candidate is EditorUser => Boolean(candidate?.id && candidate?.name && candidate?.color))

      const uniqueUsers = new Map<string, EditorUser>()
      for (const activeUser of users) {
        uniqueUsers.set(activeUser.id, activeUser)
      }

      activeUsers.value = Array.from(uniqueUsers.values())
    } catch (error) {
      console.warn('[CollabNote realtime] Could not update awareness users:', error)
      activeUsers.value = []
    }
  }

  const sendBroadcast = async (event: string, payload: BroadcastPayload) => {
    if (!broadcastChannel || !currentTabId) return

    try {
      await broadcastChannel.send({
        type: 'broadcast',
        event,
        payload: {
          ...payload,
          senderId: currentTabId,
          documentId: currentDocumentId || payload.documentId
        }
      })
    } catch (error) {
      console.warn(`[CollabNote realtime] Could not send ${event}:`, error)
    }
  }

  const broadcastYjsUpdate = (update: Uint8Array) => {
    if (!update.byteLength) return
    void sendBroadcast('yjs-update', {
      updateBase64: uint8ArrayToBase64(update)
    })
  }

  const broadcastFullState = () => {
    const currentYdoc = ydoc.value
    if (!currentYdoc || !yjsModule) return
    const fullState = yjsModule.encodeStateAsUpdate(currentYdoc)
    broadcastYjsUpdate(fullState)
  }

  const broadcastAwarenessUpdate = (changedClients: number[]) => {
    if (!awareness || !awarenessModule || !changedClients.length) return

    try {
      const encodedAwareness = awarenessModule.encodeAwarenessUpdate(awareness, changedClients)
      void sendBroadcast('awareness-update', {
        updateBase64: uint8ArrayToBase64(encodedAwareness)
      })
    } catch (error) {
      console.warn('[CollabNote realtime] Could not broadcast awareness update:', error)
    }
  }

  const saveNow = async () => {
    const currentYdoc = ydoc.value
    const currentEditor = editor.value

    if (!currentDocumentId || !currentYdoc || !currentEditor || !yjsModule) {
      return null
    }

    if (!isLocalMode.value && process.client && typeof navigator !== 'undefined' && !navigator.onLine) {
      saveStatus.value = 'offline'
      return null
    }

    saveStatus.value = 'saving'

    try {
      const encodedState = yjsModule.encodeStateAsUpdate(currentYdoc)
      const stateBase64 = uint8ArrayToBase64(encodedState)
      const contentJson = currentEditor.getJSON() as Record<string, unknown>
      const savedDocument = await saveDocumentState(currentDocumentId, stateBase64, contentJson)

      if (savedDocument && currentOnSaved) {
        currentOnSaved(savedDocument)
      }

      saveStatus.value = 'saved'
      return savedDocument
    } catch (error) {
      console.error('[CollabNote autosave] Save failed:', error)
      saveStatus.value = 'failed'
      return null
    }
  }

  const destroyEditor = () => {
    debouncedAutosave?.cancel()
    debouncedAutosave = null
    debouncedFullSync?.cancel()
    debouncedFullSync = null

    if (ydoc.value && ydocUpdateHandler) {
      try {
        ydoc.value.off('update', ydocUpdateHandler)
      } catch (error) {
        console.warn('[CollabNote realtime] Could not detach Yjs update handler:', error)
      }
    }
    ydocUpdateHandler = null

    if (awareness && awarenessUpdateHandler) {
      try {
        awareness.off('update', awarenessUpdateHandler)
      } catch (error) {
        console.warn('[CollabNote realtime] Could not detach awareness handler:', error)
      }
    }
    awarenessUpdateHandler = null

    if (broadcastChannel) {
      try {
        void broadcastChannel.untrack()
        void broadcastChannel.unsubscribe()
      } catch (error) {
        console.warn('[CollabNote realtime] Could not unsubscribe broadcast channel:', error)
      }
      broadcastChannel = null
    }

    if (editor.value) {
      editor.value.destroy()
      editor.value = null
    }

    if (awareness) {
      try {
        awareness.destroy()
      } catch (error) {
        console.warn('[CollabNote realtime] Could not destroy awareness:', error)
      }
      awareness = null
    }

    provider.value = null

    if (ydoc.value) {
      ydoc.value.destroy()
      ydoc.value = null
    }

    activeUsers.value = []
    currentDocumentId = null
    currentOnSaved = null
    currentTabId = null
    realtimeStatus.value = 'disconnected'
  }

  const initializeEditor = async (options: InitializeEditorOptions) => {
    if (!process.client) {
      return null
    }

    destroyEditor()

    currentDocumentId = options.document.id
    currentOnSaved = options.onSaved || null
    currentTabId = getTabId(options.currentUser.id, options.document.id)
    saveStatus.value = 'saved'
    realtimeStatus.value = 'connecting'
    realtimeWarning.value = null

    const [
      yjs,
      yAwareness,
      tiptapVue,
      starterKitModule,
      placeholderModule,
      linkModule,
      taskListModule,
      taskItemModule,
      collaborationModule,
      collaborationCaretModule
    ] = await Promise.all([
      import('yjs'),
      import('y-protocols/awareness'),
      import('@tiptap/vue-3'),
      import('@tiptap/starter-kit'),
      import('@tiptap/extension-placeholder'),
      import('@tiptap/extension-link'),
      import('@tiptap/extension-task-list'),
      import('@tiptap/extension-task-item'),
      import('@tiptap/extension-collaboration'),
      import('@tiptap/extension-collaboration-caret')
    ])

    yjsModule = yjs
    awarenessModule = yAwareness

    const nextYdoc = new yjs.Doc()
    ydoc.value = nextYdoc

    let shouldInitializeFromJson = true
    const savedState = options.document.ydoc_state_base64?.trim()

    if (savedState) {
      try {
        const update = base64ToUint8Array(savedState)
        if (update.byteLength > 0) {
          yjs.applyUpdate(nextYdoc, update)
          shouldInitializeFromJson = false
        }
      } catch (error) {
        console.warn('[CollabNote realtime] Malformed saved Yjs state. Falling back to JSON content:', error)
        shouldInitializeFromJson = true
      }
    }

    const userColor = options.profile?.color || useUserColor().generateUserColor(options.currentUser.id)
    const editorUser: EditorUser = {
      id: options.currentUser.id,
      name: getUserName(options.currentUser, options.profile),
      color: userColor
    }

    const nextAwareness = new yAwareness.Awareness(nextYdoc)
    const collaborationProvider: MinimalCollaborationProvider = { awareness: nextAwareness }
    awareness = nextAwareness
    provider.value = collaborationProvider
    nextAwareness.setLocalStateField('user', editorUser)

    awarenessUpdateHandler = (event: AwarenessUpdateEvent, origin: unknown) => {
      updateActiveUsers()
      if (origin === broadcastOrigin) return
      const changedClients = [...event.added, ...event.updated, ...event.removed]
      broadcastAwarenessUpdate(changedClients)
    }
    nextAwareness.on('update', awarenessUpdateHandler)
    updateActiveUsers()

    const StarterKit = resolveExtension(starterKitModule, 'StarterKit')
    const Placeholder = resolveExtension(placeholderModule, 'Placeholder')
    const Link = resolveExtension(linkModule, 'Link')
    const TaskList = resolveExtension(taskListModule, 'TaskList')
    const TaskItem = resolveExtension(taskItemModule, 'TaskItem')
    const Collaboration = resolveExtension(collaborationModule, 'Collaboration')
    const CollaborationCaret = resolveExtension(collaborationCaretModule, 'CollaborationCaret')

    const extensions: unknown[] = [
      StarterKit.configure?.({
        history: false,
        link: false
      }),
      Placeholder.configure?.({
        placeholder: options.placeholder
      }),
      Link.configure?.({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        HTMLAttributes: {
          rel: 'noopener noreferrer nofollow',
          target: '_blank'
        }
      }),
      TaskList.configure?.({}),
      TaskItem.configure?.({
        nested: true
      }),
      Collaboration.configure?.({
        document: nextYdoc
      }),
      CollaborationCaret.configure?.({
        provider: collaborationProvider,
        user: editorUser,
        render: buildCaretBadge,
        selectionRender: () => {
          const selection = document.createElement('span')
          selection.classList.add('collaboration-caret__selection')
          return selection
        }
      })
    ].filter(Boolean)

    const nextEditor = new tiptapVue.Editor({
      extensions: extensions as any,
      autofocus: 'end',
      editorProps: {
        attributes: {
          class: 'collab-editor'
        }
      }
    })

    editor.value = nextEditor

    if (shouldInitializeFromJson) {
      const content = normalizeContent(options.document.content_json)
      try {
        nextEditor.commands.setContent(content, { emitUpdate: false })
      } catch (error) {
        console.warn('[CollabNote editor] Saved JSON content could not be loaded. Using empty document:', error)
        nextEditor.commands.setContent(getDefaultDocumentContent() as JSONContent, { emitUpdate: false })
      }
    }

    debouncedAutosave = debounce(() => {
      void saveNow()
    }, 1200)

    debouncedFullSync = debounce(() => {
      broadcastFullState()
    }, 350)

    ydocUpdateHandler = (update: Uint8Array, origin: unknown) => {
      if (origin !== broadcastOrigin) {
        broadcastYjsUpdate(update)
      }
      debouncedAutosave?.()
    }

    nextYdoc.on('update', ydocUpdateHandler)

    const { $supabase } = useNuxtApp()

    if (isLocalMode.value) {
      realtimeStatus.value = 'disconnected'
      realtimeWarning.value = null
      return nextEditor
    }

    if (!$supabase) {
      realtimeStatus.value = 'unavailable'
      realtimeWarning.value = 'Realtime unavailable: Supabase client is not configured.'
      return nextEditor
    }

    const tabId = currentTabId

    if (!tabId) {
      realtimeStatus.value = 'unavailable'
      realtimeWarning.value = 'Realtime unavailable: tab id could not be created.'
      return nextEditor
    }

    const channel = $supabase.channel(getRealtimeChannelName(options.document.id), {
      config: {
        broadcast: { self: false },
        presence: { key: tabId }
      }
    })

    broadcastChannel = channel

    channel.on('broadcast', { event: 'yjs-update' }, (message: SupabaseBroadcastResponse) => {
      const payload = message.payload
      if (!payload?.updateBase64 || payload.senderId === currentTabId || payload.documentId !== currentDocumentId) return

      try {
        const update = base64ToUint8Array(payload.updateBase64)
        if (update.byteLength > 0) {
          yjs.applyUpdate(nextYdoc, update, broadcastOrigin)
        }
      } catch (error) {
        console.warn('[CollabNote realtime] Could not apply remote Yjs update:', error)
      }
    })

    channel.on('broadcast', { event: 'awareness-update' }, (message: SupabaseBroadcastResponse) => {
      const payload = message.payload
      if (!payload?.updateBase64 || payload.senderId === currentTabId || payload.documentId !== currentDocumentId) return

      try {
        const update = base64ToUint8Array(payload.updateBase64)
        yAwareness.applyAwarenessUpdate(nextAwareness, update, broadcastOrigin)
        updateActiveUsers()
      } catch (error) {
        console.warn('[CollabNote realtime] Could not apply remote awareness update:', error)
      }
    })

    channel.on('presence', { event: 'sync' }, () => {
      updateActiveUsers()
    })

    channel.on('presence', { event: 'join' }, () => {
      debouncedFullSync?.()
      broadcastAwarenessUpdate([nextYdoc.clientID])
    })

    channel.on('presence', { event: 'leave' }, () => {
      updateActiveUsers()
    })

    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        realtimeStatus.value = 'connected'
        realtimeWarning.value = null

        void channel.track({
          user: editorUser,
          documentId: options.document.id,
          tabId,
          onlineAt: new Date().toISOString()
        }).catch((error: unknown) => {
          console.warn('[CollabNote realtime] Could not track presence:', error)
        })

        broadcastFullState()
        broadcastAwarenessUpdate([nextYdoc.clientID])
        updateActiveUsers()
        return
      }

      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        realtimeStatus.value = 'unavailable'
        realtimeWarning.value = 'Realtime connection unavailable. Autosave still works.'
      }
    })

    return nextEditor
  }

  return {
    ydoc,
    provider,
    editor,
    activeUsers,
    saveStatus,
    realtimeStatus,
    realtimeWarning,
    initializeEditor,
    destroyEditor,
    saveNow
  }
}
