import type { User } from '@supabase/supabase-js'
import type {
  BackendMode,
  CollabDocument,
  LocalGuestSession,
  Profile,
  Project,
  ProjectFile
} from '~/types/database'
import {
  deleteLocalFileBlob,
  deleteLocalFileBlobs,
  getLocalFileBlob,
  saveLocalFileBlob
} from '~/utils/localFileStore'
import { hasValidSupabaseConfig } from '~/utils/backend'

const GUEST_SESSION_KEY = 'collabnote-local-guest-session-v1'
const GUEST_DEVICE_KEY = 'collabnote-local-guest-device-v1'
const WORKSPACE_KEY_PREFIX = 'collabnote-local-workspace-v1:'
const LOCAL_DATA_VERSION = 1

interface LocalWorkspaceData {
  version: number
  ownerId: string
  seeded: boolean
  projects: Project[]
  documents: CollabDocument[]
  files: ProjectFile[]
  updatedAt: string
}

let storageListenerRegistered = false

function isBrowser() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function cloneValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function createId() {
  const availableCrypto = typeof globalThis.crypto !== 'undefined' ? globalThis.crypto : null
  if (availableCrypto?.randomUUID) return availableCrypto.randomUUID()

  const randomNibble = () => Math.floor(Math.random() * 16)
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const random = randomNibble()
    const value = character === 'x' ? random : (random & 0x3) | 0x8
    return value.toString(16)
  })
}

function normalizeDisplayName(value?: string | null) {
  const clean = String(value || '').trim().replace(/\s+/g, ' ')
  return clean ? clean.slice(0, 80) : 'Guest'
}

function workspaceStorageKey(ownerId: string) {
  return `${WORKSPACE_KEY_PREFIX}${ownerId}`
}

function readStoredGuestSession(storageKey: string): LocalGuestSession | null {
  if (!isBrowser()) return null

  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || typeof parsed.id !== 'string' || typeof parsed.created_at !== 'string') {
      return null
    }

    return {
      id: parsed.id,
      display_name: normalizeDisplayName(typeof parsed.display_name === 'string' ? parsed.display_name : null),
      created_at: parsed.created_at
    }
  } catch (error) {
    console.warn('[CollabNote local] Could not restore the guest session:', error)
    return null
  }
}

function readGuestSession() {
  return readStoredGuestSession(GUEST_SESSION_KEY)
}

function readRememberedGuestSession() {
  return readStoredGuestSession(GUEST_DEVICE_KEY)
}

function readWorkspace(ownerId: string): LocalWorkspaceData | null {
  if (!isBrowser()) return null

  try {
    const raw = window.localStorage.getItem(workspaceStorageKey(ownerId))
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.ownerId !== ownerId) return null

    return {
      version: LOCAL_DATA_VERSION,
      ownerId,
      seeded: parsed.seeded === true,
      projects: Array.isArray(parsed.projects) ? (parsed.projects as Project[]) : [],
      documents: Array.isArray(parsed.documents) ? (parsed.documents as CollabDocument[]) : [],
      files: Array.isArray(parsed.files) ? (parsed.files as ProjectFile[]) : [],
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString()
    }
  } catch (error) {
    console.warn('[CollabNote local] Could not read the local workspace:', error)
    return null
  }
}

function createEmptyWorkspace(ownerId: string): LocalWorkspaceData {
  return {
    version: LOCAL_DATA_VERSION,
    ownerId,
    seeded: false,
    projects: [],
    documents: [],
    files: [],
    updatedAt: new Date().toISOString()
  }
}

function writeWorkspace(value: LocalWorkspaceData) {
  if (!isBrowser()) throw new Error('Local workspaces are only available in the browser.')

  try {
    window.localStorage.setItem(workspaceStorageKey(value.ownerId), JSON.stringify(value))
  } catch (error) {
    console.error('[CollabNote local] Could not save the local workspace:', error)
    throw new Error('The local workspace could not be saved. Browser storage may be full or disabled.')
  }
}

function getStarterContent(): Record<string, unknown> {
  return {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 1 },
        content: [{ type: 'text', text: 'Welcome to your quiet workspace' }]
      },
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: 'CollabNote keeps this guest workspace on your device. Start writing, make it yours, and return whenever inspiration arrives.'
          }
        ]
      },
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: 'A gentle place to begin' }]
      },
      {
        type: 'bulletList',
        content: [
          {
            type: 'listItem',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Capture a thought before it disappears.' }] }]
          },
          {
            type: 'listItem',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Create another document for each idea.' }] }]
          },
          {
            type: 'listItem',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Attach reference files to your project.' }] }]
          }
        ]
      }
    ]
  }
}

function seedWorkspace(value: LocalWorkspaceData) {
  if (value.seeded) return value

  const timestamp = new Date().toISOString()
  const projectId = createId()
  const documentId = createId()
  value.projects.push({
    id: projectId,
    owner_id: value.ownerId,
    name: 'My calm corner',
    description: 'A private, local place for notes and ideas.',
    is_deleted: false,
    created_at: timestamp,
    updated_at: timestamp
  })
  value.documents.push({
    id: documentId,
    project_id: projectId,
    owner_id: value.ownerId,
    title: 'Start here',
    icon: '✨',
    content_json: getStarterContent(),
    ydoc_state_base64: null,
    is_deleted: false,
    created_at: timestamp,
    updated_at: timestamp
  })
  value.seeded = true
  value.updatedAt = timestamp
  return value
}

export function useLocalWorkspace() {
  const config = useRuntimeConfig()
  const supabaseUrl = String(config.public.supabaseUrl || '').trim()
  const supabaseAnonKey = String(config.public.supabaseAnonKey || '').trim()
  const cloudConfigured = hasValidSupabaseConfig(supabaseUrl, supabaseAnonKey)
  const guestSession = useState<LocalGuestSession | null>('collabnote-local-guest-session', () => readGuestSession())
  const workspace = useState<LocalWorkspaceData | null>('collabnote-local-workspace', () => {
    const session = readGuestSession()
    return session ? readWorkspace(session.id) : null
  })

  const restoreGuestSession = () => {
    const restored = readGuestSession()
    guestSession.value = restored
    workspace.value = restored ? readWorkspace(restored.id) : null
    return restored
  }

  if (isBrowser() && !guestSession.value) {
    restoreGuestSession()
  }

  if (isBrowser() && !storageListenerRegistered) {
    window.addEventListener('storage', (event) => {
      if (event.key === GUEST_SESSION_KEY) {
        restoreGuestSession()
        return
      }

      const currentSession = guestSession.value
      if (currentSession && event.key === workspaceStorageKey(currentSession.id)) {
        workspace.value = readWorkspace(currentSession.id)
      }
    })
    storageListenerRegistered = true
  }

  const isGuest = computed(() => Boolean(guestSession.value))
  const isLocalMode = computed(() => isGuest.value || !cloudConfigured)
  const backendMode = computed<BackendMode>(() => (isLocalMode.value ? 'local' : 'supabase'))

  const requireGuestSession = () => {
    const session = guestSession.value || restoreGuestSession()
    if (!session) {
      throw new Error('Continue as a guest before using a local workspace.')
    }
    return session
  }

  const ensureWorkspace = (withStarter = false) => {
    const session = requireGuestSession()
    const stored = readWorkspace(session.id)
    let current = stored || createEmptyWorkspace(session.id)
    let shouldWrite = !stored
    if (withStarter && !current.seeded) {
      current = seedWorkspace(current)
      shouldWrite = true
    }
    if (shouldWrite) writeWorkspace(current)
    workspace.value = cloneValue(current)
    return current
  }

  const updateWorkspace = <T>(mutator: (draft: LocalWorkspaceData) => T): T => {
    const current = ensureWorkspace(false)
    const draft = cloneValue(current)
    const result = mutator(draft)
    draft.version = LOCAL_DATA_VERSION
    draft.updatedAt = new Date().toISOString()
    writeWorkspace(draft)
    workspace.value = cloneValue(draft)
    return cloneValue(result)
  }

  const continueAsGuest = (displayName?: string | null) => {
    if (!isBrowser()) throw new Error('Guest access is only available in the browser.')

    const existing = guestSession.value || readGuestSession() || readRememberedGuestSession()
    const session: LocalGuestSession = {
      id: existing?.id || createId(),
      display_name: normalizeDisplayName(displayName || existing?.display_name),
      created_at: existing?.created_at || new Date().toISOString()
    }

    try {
      const serializedSession = JSON.stringify(session)
      window.localStorage.setItem(GUEST_SESSION_KEY, serializedSession)
      window.localStorage.setItem(GUEST_DEVICE_KEY, serializedSession)
    } catch (error) {
      console.error('[CollabNote local] Could not save the guest session:', error)
      throw new Error('Guest access requires browser storage to be enabled.')
    }

    guestSession.value = session
    ensureWorkspace(true)
    return cloneValue(session)
  }

  const updateGuestDisplayName = (displayName: string) => {
    const current = requireGuestSession()
    const nextSession: LocalGuestSession = {
      ...current,
      display_name: normalizeDisplayName(displayName)
    }
    const serializedSession = JSON.stringify(nextSession)
    window.localStorage.setItem(GUEST_SESSION_KEY, serializedSession)
    window.localStorage.setItem(GUEST_DEVICE_KEY, serializedSession)
    guestSession.value = nextSession
    return cloneValue(nextSession)
  }

  const clearGuestSession = () => {
    if (isBrowser()) window.localStorage.removeItem(GUEST_SESSION_KEY)
    guestSession.value = null
    workspace.value = null
  }

  const getGuestUser = (): User | null => {
    const session = guestSession.value || restoreGuestSession()
    if (!session) return null

    return {
      id: session.id,
      app_metadata: { provider: 'guest', providers: ['guest'] },
      user_metadata: { display_name: session.display_name, is_guest: true },
      aud: 'authenticated',
      role: 'authenticated',
      created_at: session.created_at,
      updated_at: session.created_at,
      last_sign_in_at: session.created_at,
      identities: [],
      is_anonymous: true
    }
  }

  const getGuestProfile = (): Profile | null => {
    const session = guestSession.value || restoreGuestSession()
    if (!session) return null
    const timestamp = session.created_at
    return {
      id: session.id,
      email: null,
      display_name: session.display_name,
      avatar_url: null,
      color: useUserColor().generateUserColor(session.id),
      created_at: timestamp,
      updated_at: timestamp
    }
  }

  const listProjects = () => {
    const current = ensureWorkspace(false)
    return cloneValue(
      current.projects
        .filter((project) => !project.is_deleted)
        .sort((left, right) => right.updated_at.localeCompare(left.updated_at))
    )
  }

  const getProject = (projectId: string) => {
    const current = ensureWorkspace(false)
    const project = current.projects.find((item) => item.id === projectId && !item.is_deleted)
    return project ? cloneValue(project) : null
  }

  const createProject = (name: string) => {
    const session = requireGuestSession()
    const timestamp = new Date().toISOString()
    return updateWorkspace((draft) => {
      const project: Project = {
        id: createId(),
        owner_id: session.id,
        name,
        description: null,
        is_deleted: false,
        created_at: timestamp,
        updated_at: timestamp
      }
      draft.projects.push(project)
      return project
    })
  }

  const renameProject = (projectId: string, name: string) => {
    return updateWorkspace((draft) => {
      const project = draft.projects.find((item) => item.id === projectId && !item.is_deleted)
      if (!project) throw new Error('Project not found.')
      project.name = name
      project.updated_at = new Date().toISOString()
      return project
    })
  }

  const deleteProject = async (projectId: string) => {
    const current = ensureWorkspace(false)
    const fileIds = current.files
      .filter((file) => file.project_id === projectId && !file.is_deleted)
      .map((file) => file.id)

    const deletedProject = updateWorkspace((draft) => {
      const project = draft.projects.find((item) => item.id === projectId && !item.is_deleted)
      if (!project) throw new Error('Project not found.')
      const timestamp = new Date().toISOString()
      project.is_deleted = true
      project.updated_at = timestamp
      for (const document of draft.documents) {
        if (document.project_id === projectId) {
          document.is_deleted = true
          document.updated_at = timestamp
        }
      }
      for (const file of draft.files) {
        if (file.project_id === projectId) {
          file.is_deleted = true
          file.updated_at = timestamp
        }
      }
      return project
    })

    await deleteLocalFileBlobs(fileIds).catch((error: unknown) => {
      console.warn('[CollabNote local] Could not remove every project blob:', error)
    })
    return deletedProject
  }

  const listDocuments = (projectId?: string | null) => {
    const current = ensureWorkspace(false)
    return cloneValue(
      current.documents
        .filter((document) => !document.is_deleted && (!projectId || document.project_id === projectId))
        .sort((left, right) => right.updated_at.localeCompare(left.updated_at))
    )
  }

  const getDocument = (documentId: string) => {
    const current = ensureWorkspace(false)
    const document = current.documents.find((item) => item.id === documentId && !item.is_deleted)
    return document ? cloneValue(document) : null
  }

  const createDocument = (projectId: string, title: string) => {
    const session = requireGuestSession()
    const timestamp = new Date().toISOString()
    return updateWorkspace((draft) => {
      const project = draft.projects.find((item) => item.id === projectId && !item.is_deleted)
      if (!project) throw new Error('Project not found.')
      const document: CollabDocument = {
        id: createId(),
        project_id: projectId,
        owner_id: session.id,
        title,
        icon: '📄',
        content_json: { type: 'doc', content: [{ type: 'paragraph' }] },
        ydoc_state_base64: null,
        is_deleted: false,
        created_at: timestamp,
        updated_at: timestamp
      }
      draft.documents.push(document)
      project.updated_at = timestamp
      return document
    })
  }

  const renameDocument = (documentId: string, title: string) => {
    return updateWorkspace((draft) => {
      const document = draft.documents.find((item) => item.id === documentId && !item.is_deleted)
      if (!document) throw new Error('Document not found.')
      const timestamp = new Date().toISOString()
      document.title = title
      document.updated_at = timestamp
      const project = draft.projects.find((item) => item.id === document.project_id && !item.is_deleted)
      if (project) project.updated_at = timestamp
      return document
    })
  }

  const deleteDocument = (documentId: string) => {
    return updateWorkspace((draft) => {
      const document = draft.documents.find((item) => item.id === documentId && !item.is_deleted)
      if (!document) throw new Error('Document not found.')
      const timestamp = new Date().toISOString()
      document.is_deleted = true
      document.updated_at = timestamp
      const project = draft.projects.find((item) => item.id === document.project_id && !item.is_deleted)
      if (project) project.updated_at = timestamp
      return document
    })
  }

  const saveDocument = (
    documentId: string,
    ydocStateBase64: string | null,
    contentJson: Record<string, unknown>
  ) => {
    return updateWorkspace((draft) => {
      const document = draft.documents.find((item) => item.id === documentId && !item.is_deleted)
      if (!document) throw new Error('Document not found.')
      const timestamp = new Date().toISOString()
      document.ydoc_state_base64 = ydocStateBase64
      document.content_json = cloneValue(contentJson)
      document.updated_at = timestamp
      const project = draft.projects.find((item) => item.id === document.project_id && !item.is_deleted)
      if (project) project.updated_at = timestamp
      return document
    })
  }

  const listProjectFiles = (projectId: string) => {
    const current = ensureWorkspace(false)
    return cloneValue(
      current.files
        .filter((file) => file.project_id === projectId && !file.is_deleted)
        .sort((left, right) => right.created_at.localeCompare(left.created_at))
    )
  }

  const createProjectFile = async (projectId: string, file: File) => {
    const session = requireGuestSession()
    const current = ensureWorkspace(false)
    if (!current.projects.some((project) => project.id === projectId && !project.is_deleted)) {
      throw new Error('Project not found.')
    }

    const timestamp = new Date().toISOString()
    const fileId = createId()
    const metadata: ProjectFile = {
      id: fileId,
      project_id: projectId,
      owner_id: session.id,
      name: file.name || 'file',
      storage_path: `local://${fileId}`,
      mime_type: file.type || null,
      size_bytes: file.size,
      is_deleted: false,
      created_at: timestamp,
      updated_at: timestamp
    }

    await saveLocalFileBlob(fileId, file)
    try {
      return updateWorkspace((draft) => {
        draft.files.push(metadata)
        const project = draft.projects.find((item) => item.id === projectId && !item.is_deleted)
        if (project) project.updated_at = timestamp
        return metadata
      })
    } catch (error) {
      await deleteLocalFileBlob(fileId).catch(() => undefined)
      throw error
    }
  }

  const getProjectFileBlob = async (fileId: string) => {
    const current = ensureWorkspace(false)
    const metadata = current.files.find((file) => file.id === fileId && !file.is_deleted)
    if (!metadata) throw new Error('File not found.')
    return getLocalFileBlob(fileId)
  }

  const deleteProjectFile = async (fileId: string) => {
    const deletedFile = updateWorkspace((draft) => {
      const file = draft.files.find((item) => item.id === fileId && !item.is_deleted)
      if (!file) throw new Error('File not found.')
      const timestamp = new Date().toISOString()
      file.is_deleted = true
      file.updated_at = timestamp
      const project = draft.projects.find((item) => item.id === file.project_id && !item.is_deleted)
      if (project) project.updated_at = timestamp
      return file
    })

    await deleteLocalFileBlob(fileId).catch((error: unknown) => {
      console.warn('[CollabNote local] Could not remove the stored file blob:', error)
    })
    return deletedFile
  }

  return {
    guestSession,
    workspace,
    isGuest,
    isLocalMode,
    backendMode,
    continueAsGuest,
    updateGuestDisplayName,
    clearGuestSession,
    restoreGuestSession,
    getGuestUser,
    getGuestProfile,
    listProjects,
    getProject,
    createProject,
    renameProject,
    deleteProject,
    listDocuments,
    getDocument,
    createDocument,
    renameDocument,
    deleteDocument,
    saveDocument,
    listProjectFiles,
    createProjectFile,
    getProjectFileBlob,
    deleteProjectFile
  }
}
