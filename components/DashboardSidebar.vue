<template>
  <div class="lg:contents">
    <div class="sticky top-0 z-40 flex items-center justify-between border-b px-4 py-3 backdrop-blur-2xl lg:hidden" :style="mobileHeaderStyle">
      <NuxtLink to="/app" class="flex items-center gap-2.5">
        <AppLogo class="scale-90" />
        <span class="text-sm font-bold">CollabNote</span>
      </NuxtLink>
      <div class="flex items-center gap-2">
        <span class="soft-badge px-2.5 py-1 text-[10px]"><AppIcon :name="isLocalMode ? 'local' : 'cloud'" :size="12" />{{ isLocalMode ? t('local') : t('cloud') }}</span>
        <button class="icon-btn" type="button" :aria-label="t('openMenu')" @click="mobileOpen = true"><AppIcon name="menu" :size="18" /></button>
      </div>
    </div>

    <Transition name="fade">
      <button v-if="mobileOpen" class="fixed inset-0 z-[60] bg-[#101713]/40 backdrop-blur-sm lg:hidden" type="button" :aria-label="t('closeMenu')" @click="mobileOpen = false" />
    </Transition>

    <aside class="workspace-sidebar-panel glass-sidebar flex h-screen w-[300px] shrink-0 flex-col border-r p-4 lg:sticky lg:top-0 lg:z-30 lg:translate-x-0" :class="mobileOpen ? 'is-open' : ''">
      <div class="flex items-center justify-between gap-3 px-1">
        <NuxtLink to="/app" class="group flex items-center gap-3 font-semibold" @click="mobileOpen = false">
          <AppLogo />
          <div>
            <span class="block text-sm font-bold tracking-[-0.02em]">CollabNote</span>
            <span class="block text-[10px]" style="color: var(--ink-soft)">{{ t('workspace') }}</span>
          </div>
        </NuxtLink>
        <div class="flex items-center gap-1.5">
          <button class="icon-btn h-9 w-9" type="button" :title="t('theme')" @click="toggleTheme">
            <AppIcon :name="theme === 'dark' ? 'sun' : 'moon'" :size="15" />
          </button>
          <button class="icon-btn h-9 w-9 text-[10px] font-bold" type="button" :title="t('language')" @click="toggleLocale">{{ locale.toUpperCase() }}</button>
          <button class="icon-btn h-9 w-9 lg:hidden" type="button" :aria-label="t('closeMenu')" @click="mobileOpen = false"><AppIcon name="close" :size="15" /></button>
        </div>
      </div>

      <div class="mt-5 grid grid-cols-[1fr_auto] gap-2">
        <button class="btn-primary min-h-10 rounded-xl px-3" type="button" :disabled="creatingProject" @click="openCreateProject">
          <AppIcon name="plus" :size="16" />
          {{ t('newProject') }}
        </button>
        <button class="icon-btn" type="button" :disabled="!activeProjectId || creatingDocument" :title="t('newDocument')" @click="openCreateDocument">
          <AppIcon name="document" :size="17" />
        </button>
      </div>

      <div class="mt-4 rounded-2xl border p-3" :style="modeCardStyle">
        <div class="flex items-center gap-2 text-xs font-semibold">
          <span class="flex h-7 w-7 items-center justify-center rounded-lg" :style="modeIconStyle"><AppIcon :name="isLocalMode ? 'local' : 'cloud'" :size="14" /></span>
          {{ isLocalMode ? t('localMode') : t('cloudMode') }}
        </div>
        <p class="mt-2 text-[11px] leading-5" style="color: var(--ink-soft)">{{ isLocalMode ? t('localModeHint') : t('cloudModeHint') }}</p>
      </div>

      <div class="mt-5 flex-1 overflow-y-auto pr-1">
        <div class="mb-2 flex items-center justify-between px-1">
          <div class="section-label">{{ t('projects') }}</div>
          <span class="text-[10px] font-semibold" style="color: var(--ink-soft)">{{ safeProjects.length }}</span>
        </div>

        <LoadingSpinner v-if="projectsLoading" />
        <div v-else-if="safeProjects.length === 0" class="empty-mini">{{ t('noProjectsDescription') }}</div>

        <nav v-else class="space-y-2">
          <div v-for="project in safeProjects" :key="project.id" class="sidebar-project" :class="project.id === activeProjectId ? 'sidebar-project-active' : ''">
            <div class="flex items-center gap-1.5">
              <button class="flex min-w-0 flex-1 items-center gap-2.5 text-left" type="button" @click="selectProject(project.id)">
                <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" :style="project.id === activeProjectId ? activeFolderStyle : folderStyle">
                  <AppIcon name="folder" :size="15" />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-[13px] font-semibold">{{ project.name }}</span>
                  <span class="block text-[10px]" style="color: var(--ink-soft)">{{ formatDate(project.updated_at) }}</span>
                </span>
              </button>
              <div class="relative">
                <button class="three-dot" type="button" :aria-label="t('more')" @click.stop="toggleProjectMenu(project.id)"><AppIcon name="more" :size="17" /></button>
                <div v-if="openProjectMenuId === project.id" class="floating-menu right-0 top-9">
                  <button type="button" @click="openRenameProject(project)"><AppIcon name="edit" :size="14" />{{ t('renameProject') }}</button>
                  <button class="danger" type="button" @click="handleDeleteProject(project)"><AppIcon name="trash" :size="14" />{{ t('deleteProject') }}</button>
                </div>
              </div>
            </div>

            <div v-if="project.id === activeProjectId" class="mt-2 space-y-1 border-t pt-2" style="border-color: var(--line)">
              <div v-if="safeActiveDocuments.length === 0" class="px-2 py-2 text-[11px]" style="color: var(--ink-soft)">{{ t('noDocuments') }}</div>
              <NuxtLink
                v-for="document in safeActiveDocuments"
                :key="document.id"
                :to="`/app/document/${document.id}`"
                class="doc-link group"
                :class="document.id === activeDocumentId ? 'doc-link-active' : ''"
                @click="mobileOpen = false"
              >
                <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg" style="background: var(--surface-subtle)">
                  <span v-if="document.icon" class="text-xs">{{ document.icon }}</span>
                  <AppIcon v-else name="document" :size="12" />
                </span>
                <span class="min-w-0 flex-1 truncate text-[12px]">{{ document.title || t('untitled') }}</span>
                <button class="three-dot h-7 w-7 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100" type="button" :aria-label="t('more')" @click.prevent.stop="toggleDocumentMenu(document.id)"><AppIcon name="more" :size="14" /></button>
                <div v-if="openDocumentMenuId === document.id" class="floating-menu right-0 top-8">
                  <button type="button" @click.prevent.stop="openRenameDocument(document)"><AppIcon name="edit" :size="14" />{{ t('renameDocument') }}</button>
                  <button class="danger" type="button" @click.prevent.stop="handleDeleteDocument(document)"><AppIcon name="trash" :size="14" />{{ t('deleteDocument') }}</button>
                </div>
              </NuxtLink>
            </div>
          </div>
        </nav>

        <div v-if="!isLocalMode && safeInvitations.length > 0" class="mt-6">
          <div class="section-label mb-2 px-1">{{ t('invitations') }}</div>
          <div class="space-y-2">
            <div v-for="invitation in safeInvitations" :key="invitation.id" class="invite-card">
              <div class="truncate text-xs font-semibold">{{ invitation.project?.name || t('project') }}</div>
              <div class="mt-2 flex gap-2">
                <button class="btn-primary min-h-8 flex-1 rounded-xl px-2 py-1 text-[10px]" type="button" @click="handleRespondInvitation(invitation.id, true)">{{ t('accept') }}</button>
                <button class="btn-ghost min-h-8 flex-1 px-2 py-1 text-[10px]" type="button" @click="handleRespondInvitation(invitation.id, false)">{{ t('decline') }}</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-4 rounded-2xl border p-2.5" style="border-color: var(--line); background: var(--surface)">
        <div class="flex items-center gap-2.5">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white" :style="{ backgroundColor: profile?.color || '#547663' }">{{ displayInitial }}</span>
          <div class="min-w-0 flex-1">
            <div class="truncate text-xs font-semibold">{{ displayName }}</div>
            <div class="truncate text-[10px]" style="color: var(--ink-soft)">{{ isGuest ? t('guestAccount') : user?.email || t('cloudAccount') }}</div>
          </div>
          <button class="icon-btn h-9 w-9" type="button" :title="t('signOut')" @click="logout"><AppIcon name="logout" :size="15" /></button>
        </div>
      </div>
    </aside>

    <TextInputModal
      :open="textModal.open"
      :title="textModal.title"
      :label="textModal.label"
      :placeholder="textModal.placeholder"
      :initial-value="textModal.initialValue"
      :confirm-label="textModal.confirmLabel"
      :cancel-label="t('cancel')"
      :close-label="t('cancel')"
      :eyebrow="textModal.eyebrow"
      @close="closeTextModal"
      @submit="handleTextModalSubmit"
    />
  </div>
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

type TextAction = 'create-project' | 'create-document' | 'rename-project' | 'rename-document'

const { t, locale, toggleLocale } = useLocale()
const { theme, toggleTheme } = useTheme()
const { user, profile, logout, isGuest, isLocalMode } = useAuth()
const { showToast } = useToast()
const { createDocument, renameDocument, deleteDocument } = useDocuments()
const { createProject, renameProject, deleteProject, respondInvitation, fetchInvitations, fetchProjects } = useProjects()
const router = useRouter()
const route = useRoute()

const creatingProject = ref(false)
const creatingDocument = ref(false)
const mobileOpen = ref(false)
const openProjectMenuId = ref<string | null>(null)
const openDocumentMenuId = ref<string | null>(null)
const actionTargetId = ref<string | null>(null)
const textAction = ref<TextAction>('create-project')
const textModal = reactive({ open: false, title: '', label: '', placeholder: '', initialValue: '', confirmLabel: '', eyebrow: '' })

const safeProjects = computed(() => (Array.isArray(props.projects) ? props.projects : []))
const safeDocuments = computed(() => (Array.isArray(props.documents) ? props.documents : []))
const safeInvitations = computed(() => (Array.isArray(props.invitations) ? props.invitations : []))
const activeProjectId = computed(() => props.activeProjectId || null)
const safeActiveDocuments = computed(() => safeDocuments.value.filter((document) => document.project_id === activeProjectId.value))
const displayName = computed(() => profile.value?.display_name || user.value?.email?.split('@')[0] || t('guest'))
const displayInitial = computed(() => displayName.value.slice(0, 1).toUpperCase())

const mobileHeaderStyle = { borderColor: 'var(--line)', background: 'color-mix(in srgb, var(--surface-solid) 82%, transparent)' }
const modeCardStyle = { borderColor: 'var(--line)', background: 'var(--surface-subtle)' }
const modeIconStyle = { background: isLocalMode.value ? 'var(--accent-soft)' : 'var(--brand-soft)', color: isLocalMode.value ? 'var(--accent)' : 'var(--brand-strong)' }
const folderStyle = { background: 'var(--surface-subtle)', color: 'var(--ink-soft)' }
const activeFolderStyle = { background: 'var(--surface-solid)', color: 'var(--brand-strong)' }

const selectProject = (projectId: string) => {
  emit('project-selected', projectId)
  mobileOpen.value = false
}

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
    return new Intl.DateTimeFormat(locale.value === 'tr' ? 'tr-TR' : 'en-US', { month: 'short', day: 'numeric' }).format(new Date(value))
  } catch {
    return ''
  }
}

const configureModal = (action: TextAction, options: { title: string; label: string; placeholder: string; initialValue?: string; confirmLabel: string; eyebrow: string }, targetId?: string) => {
  textAction.value = action
  actionTargetId.value = targetId || null
  Object.assign(textModal, { open: true, initialValue: '', ...options })
  openProjectMenuId.value = null
  openDocumentMenuId.value = null
}

const openCreateProject = () => configureModal('create-project', { title: t('createProject'), label: t('projectName'), placeholder: t('projectNamePlaceholder'), confirmLabel: t('create'), eyebrow: t('newProject') })
const openCreateDocument = () => configureModal('create-document', { title: t('createDocument'), label: t('documentName'), placeholder: t('documentNamePlaceholder'), confirmLabel: t('create'), eyebrow: t('newDocument') })
const openRenameProject = (project: Project) => configureModal('rename-project', { title: t('renameProject'), label: t('projectName'), placeholder: t('projectNamePlaceholder'), initialValue: project.name, confirmLabel: t('save'), eyebrow: t('project') }, project.id)
const openRenameDocument = (document: CollabDocument) => configureModal('rename-document', { title: t('renameDocument'), label: t('documentName'), placeholder: t('documentNamePlaceholder'), initialValue: document.title, confirmLabel: t('save'), eyebrow: t('documents') }, document.id)
const closeTextModal = () => { textModal.open = false }

const handleTextModalSubmit = async (value: string) => {
  closeTextModal()
  try {
    if (textAction.value === 'create-project') {
      creatingProject.value = true
      const project = await createProject(value)
      selectProject(project.id)
    } else if (textAction.value === 'create-document' && activeProjectId.value) {
      creatingDocument.value = true
      const document = await createDocument(activeProjectId.value, value)
      await router.push(`/app/document/${document.id}`)
    } else if (textAction.value === 'rename-project' && actionTargetId.value) {
      await renameProject(actionTargetId.value, value)
    } else if (textAction.value === 'rename-document' && actionTargetId.value) {
      await renameDocument(actionTargetId.value, value)
    }
    emit('refresh')
  } catch (error) {
    showToast({ type: 'error', title: t('actionFailed'), message: error instanceof Error ? error.message : undefined })
  } finally {
    creatingProject.value = false
    creatingDocument.value = false
  }
}

const handleDeleteProject = async (project: Project) => {
  openProjectMenuId.value = null
  if (process.client && !window.confirm(t('deleteProjectConfirm'))) return
  try {
    await deleteProject(project.id)
    emit('refresh')
    if (route.path.startsWith('/app/document/')) await router.push('/app')
  } catch (error) {
    showToast({ type: 'error', title: t('actionFailed'), message: error instanceof Error ? error.message : undefined })
  }
}

const handleDeleteDocument = async (document: CollabDocument) => {
  openDocumentMenuId.value = null
  if (process.client && !window.confirm(t('deleteConfirm'))) return
  try {
    await deleteDocument(document.id)
    emit('refresh')
    if (props.activeDocumentId === document.id) await router.push('/app')
  } catch (error) {
    showToast({ type: 'error', title: t('actionFailed'), message: error instanceof Error ? error.message : undefined })
  }
}

const handleRespondInvitation = async (invitationId: string, accept: boolean) => {
  await respondInvitation(invitationId, accept)
  await Promise.all([fetchInvitations(), fetchProjects()])
  emit('refresh')
}

watch(() => route.fullPath, () => {
  mobileOpen.value = false
  openProjectMenuId.value = null
  openDocumentMenuId.value = null
})
</script>
