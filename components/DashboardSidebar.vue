<template>
  <aside class="glass-sidebar flex h-full min-h-screen w-full flex-col border-r border-slate-200/70 p-4 dark:border-slate-800/80 lg:w-80">
    <div class="flex items-center justify-between gap-3">
      <NuxtLink to="/app" class="group flex items-center gap-3 font-semibold text-slate-950 dark:text-white">
        <span class="brand-mark">C</span>
        <span>{{ t('appName') }}</span>
      </NuxtLink>
      <div class="flex items-center gap-2">
        <button class="icon-btn" type="button" :title="t('theme')" @click="toggleTheme">
          {{ theme === 'dark' ? '☀' : '☾' }}
        </button>
        <button class="icon-btn text-xs font-bold" type="button" :title="t('language')" @click="toggleLocale">
          {{ locale.toUpperCase() }}
        </button>
      </div>
    </div>

    <div class="mt-6 grid grid-cols-2 gap-2">
      <button class="btn-primary w-full" type="button" :disabled="creatingProject" @click="handleCreateProject">
        + {{ t('newProject') }}
      </button>
      <button class="btn-secondary w-full" type="button" :disabled="!activeProjectId || creatingDocument" @click="handleCreateDocument">
        + {{ t('newDocument') }}
      </button>
    </div>

    <div class="mt-5 rounded-2xl border border-slate-200/70 bg-white/65 p-3 text-xs text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-950/45 dark:text-slate-400">
      {{ t('realtimeHint') }}
    </div>

    <div class="mt-5 flex-1 overflow-y-auto pr-1">
      <div class="mb-2 flex items-center justify-between">
        <div class="section-label">{{ t('projects') }}</div>
        <span v-if="safeInvitations.length > 0" class="rounded-full bg-blue-600 px-2 py-0.5 text-xs font-bold text-white">{{ safeInvitations.length }}</span>
      </div>

      <LoadingSpinner v-if="projectsLoading" />
      <div v-else-if="safeProjects.length === 0" class="empty-mini">{{ t('noProjectsDescription') }}</div>

      <nav v-else class="space-y-3">
        <div
          v-for="project in safeProjects"
          :key="project.id"
          class="sidebar-project"
          :class="project.id === activeProjectId ? 'sidebar-project-active' : ''"
        >
          <div class="flex items-center gap-2">
            <button class="min-w-0 flex-1 text-left" type="button" @click="selectProject(project.id)">
              <div class="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{{ project.name }}</div>
              <div class="text-xs text-slate-400">{{ formatDate(project.updated_at) }}</div>
            </button>
            <div class="relative">
              <button class="three-dot" type="button" @click.stop="toggleProjectMenu(project.id)">⋯</button>
              <div v-if="openProjectMenuId === project.id" class="floating-menu right-0 top-8">
                <button type="button" @click="handleRenameProject(project)">{{ t('renameProject') }}</button>
                <button class="danger" type="button" @click="handleDeleteProject(project)">{{ t('deleteProject') }}</button>
              </div>
            </div>
          </div>

          <div v-if="project.id === activeProjectId" class="mt-2 space-y-1 border-t border-slate-200/70 pt-2 dark:border-slate-800">
            <div class="section-label mb-1">{{ t('documents') }}</div>
            <div v-if="safeActiveDocuments.length === 0" class="px-2 py-2 text-xs text-slate-400">{{ t('noDocuments') }}</div>
            <NuxtLink
              v-for="document in safeActiveDocuments"
              :key="document.id"
              :to="`/app/document/${document.id}`"
              class="doc-link group"
              :class="document.id === activeDocumentId ? 'doc-link-active' : ''"
            >
              <span>{{ document.icon || '📄' }}</span>
              <span class="min-w-0 flex-1 truncate">{{ document.title || t('untitled') }}</span>
              <button class="three-dot opacity-0 group-hover:opacity-100" type="button" @click.prevent.stop="toggleDocumentMenu(document.id)">⋯</button>
              <div v-if="openDocumentMenuId === document.id" class="floating-menu right-0 top-8">
                <button type="button" @click.prevent.stop="handleRenameDocument(document)">{{ t('renameDocument') }}</button>
                <button class="danger" type="button" @click.prevent.stop="handleDeleteDocument(document)">{{ t('deleteDocument') }}</button>
              </div>
            </NuxtLink>
          </div>
        </div>
      </nav>

      <div class="mt-6">
        <div class="section-label mb-2">{{ t('invitations') }}</div>
        <div v-if="safeInvitations.length === 0" class="empty-mini">{{ t('noInvitations') }}</div>
        <div v-else class="space-y-2">
          <div v-for="invitation in safeInvitations" :key="invitation.id" class="invite-card">
            <div class="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              {{ invitation.project?.name || t('project') }}
            </div>
            <div class="mt-2 flex gap-2">
              <button class="btn-primary flex-1 py-1.5 text-xs" type="button" @click="handleRespondInvitation(invitation.id, true)">{{ t('accept') }}</button>
              <button class="btn-secondary flex-1 py-1.5 text-xs" type="button" @click="handleRespondInvitation(invitation.id, false)">{{ t('decline') }}</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="mt-6 rounded-3xl border border-slate-200/80 bg-white/75 p-3 shadow-sm dark:border-slate-800 dark:bg-slate-950/60">
      <div class="flex items-center gap-3">
        <span class="flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold text-white shadow-sm" :style="{ backgroundColor: profile?.color || '#2563eb' }">
          {{ displayInitial }}
        </span>
        <div class="min-w-0 flex-1">
          <div class="truncate text-sm font-semibold text-slate-950 dark:text-white">{{ displayName }}</div>
          <div class="truncate text-xs text-slate-500 dark:text-slate-400">{{ user?.email || '' }}</div>
        </div>
      </div>
      <button class="btn-secondary mt-3 w-full" type="button" @click="logout">{{ t('signOut') }}</button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import type { CollabDocument, Project, ProjectInvitation } from '~/types/database'

const props = defineProps<{
  projects: Project[]
  documents: CollabDocument[]
  invitations?: ProjectInvitation[]
  activeProjectId?: string | null
  activeDocumentId?: string | null
  projectsLoading?: boolean
}>()

const emit = defineEmits<{
  'project-selected': [projectId: string]
  refresh: []
}>()

const { t, locale, toggleLocale } = useLocale()
const { theme, toggleTheme } = useTheme()
const { user, profile, logout } = useAuth()
const { createDocument, renameDocument, deleteDocument } = useDocuments()
const { createProject, renameProject, deleteProject, respondInvitation, fetchInvitations, fetchProjects } = useProjects()
const router = useRouter()
const route = useRoute()

const creatingProject = ref(false)
const creatingDocument = ref(false)
const openProjectMenuId = ref<string | null>(null)
const openDocumentMenuId = ref<string | null>(null)

const safeProjects = computed(() => (Array.isArray(props.projects) ? props.projects : []))
const safeDocuments = computed(() => (Array.isArray(props.documents) ? props.documents : []))
const safeInvitations = computed(() => (Array.isArray(props.invitations) ? props.invitations : []))
const activeProjectId = computed(() => props.activeProjectId || null)
const safeActiveDocuments = computed(() => safeDocuments.value.filter((document) => document.project_id === activeProjectId.value))
const displayName = computed(() => profile.value?.display_name || user.value?.email?.split('@')[0] || 'User')
const displayInitial = computed(() => displayName.value.slice(0, 1).toUpperCase())

const selectProject = (projectId: string) => emit('project-selected', projectId)
const toggleProjectMenu = (projectId: string) => {
  openProjectMenuId.value = openProjectMenuId.value === projectId ? null : projectId
  openDocumentMenuId.value = null
}
const toggleDocumentMenu = (documentId: string) => {
  openDocumentMenuId.value = openDocumentMenuId.value === documentId ? null : documentId
  openProjectMenuId.value = null
}

const formatDate = (value: string) => {
  try {
    return new Intl.DateTimeFormat(locale.value === 'tr' ? 'tr-TR' : 'en-US', { dateStyle: 'medium' }).format(new Date(value))
  } catch {
    return ''
  }
}

const handleCreateProject = async () => {
  const name = process.client ? window.prompt(t('projectName'), t('newProject')) : t('newProject')
  if (name === null) return
  creatingProject.value = true
  try {
    const project = await createProject(name || t('newProject'))
    emit('project-selected', project.id)
    emit('refresh')
  } catch (error) {
    console.error('[CollabNote sidebar] Create project failed:', error)
  } finally {
    creatingProject.value = false
  }
}

const handleCreateDocument = async () => {
  if (!activeProjectId.value) return
  const title = process.client ? window.prompt(t('documentName'), t('untitled')) : t('untitled')
  if (title === null) return
  creatingDocument.value = true
  try {
    const document = await createDocument(activeProjectId.value, title || t('untitled'))
    emit('refresh')
    await router.push(`/app/document/${document.id}`)
  } catch (error) {
    console.error('[CollabNote sidebar] Create document failed:', error)
  } finally {
    creatingDocument.value = false
  }
}

const handleRenameProject = async (project: Project) => {
  openProjectMenuId.value = null
  const name = process.client ? window.prompt(t('projectName'), project.name) : project.name
  if (name === null) return
  await renameProject(project.id, name)
  emit('refresh')
}

const handleDeleteProject = async (project: Project) => {
  openProjectMenuId.value = null
  if (process.client && !window.confirm(t('deleteProjectConfirm'))) return
  await deleteProject(project.id)
  emit('refresh')
  if (route.path.startsWith('/app/document/')) await router.push('/app')
}

const handleRenameDocument = async (document: CollabDocument) => {
  openDocumentMenuId.value = null
  const title = process.client ? window.prompt(t('documentName'), document.title || t('untitled')) : document.title
  if (title === null) return
  await renameDocument(document.id, title)
  emit('refresh')
}

const handleDeleteDocument = async (document: CollabDocument) => {
  openDocumentMenuId.value = null
  if (process.client && !window.confirm(t('deleteConfirm'))) return
  await deleteDocument(document.id)
  emit('refresh')
  if (props.activeDocumentId === document.id) await router.push('/app')
}

const handleRespondInvitation = async (invitationId: string, accept: boolean) => {
  await respondInvitation(invitationId, accept)
  await Promise.all([fetchInvitations(), fetchProjects()])
  emit('refresh')
}
</script>
