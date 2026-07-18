<template>
  <div class="app-shell min-h-screen lg:flex">
    <DashboardSidebar
      :projects="safeProjects"
      :documents="safeDocuments"
      :invitations="safeInvitations"
      :active-project-id="activeProjectId"
      :projects-loading="projectsLoading"
      @project-selected="handleProjectSelected"
      @refresh="refreshAll"
    />

    <main class="min-w-0 flex-1 px-4 pb-10 pt-6 sm:px-6 lg:px-8 lg:pt-8 xl:px-10">
      <div class="mx-auto max-w-[1280px] animate-page-in">
        <header class="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <div class="mb-3 flex flex-wrap items-center gap-2">
              <span class="soft-badge">
                <AppIcon :name="isLocalMode ? 'local' : 'cloud'" :size="14" />
                {{ isLocalMode ? t('localMode') : t('cloudMode') }}
              </span>
              <span v-if="isGuest" class="soft-badge-accent"><AppIcon name="guest" :size="13" />{{ t('guestWorkspace') }}</span>
            </div>
            <p class="text-sm font-medium" style="color: var(--ink-soft)">{{ greeting }}, {{ displayName }}</p>
            <h1 class="mt-1 text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">
              {{ activeProject?.name || t('yourWorkspace') }}
            </h1>
            <p class="mt-2 max-w-2xl text-sm leading-6" style="color: var(--ink-soft)">
              {{ activeProject ? t('dashboardSubtitle') : t('noProjectsDescription') }}
            </p>
          </div>

          <div class="flex flex-wrap gap-2">
            <button v-if="!isLocalMode" class="btn-secondary" type="button" :disabled="!activeProjectId" @click="shareOpen = true">
              <AppIcon name="users" :size="17" />{{ t('inviteUser') }}
            </button>
            <button v-if="activeProjectId" class="btn-primary" type="button" :disabled="creatingDocument" @click="openDocumentModal">
              <AppIcon name="plus" :size="17" />{{ creatingDocument ? t('loading') : t('newDocument') }}
            </button>
            <button v-else class="btn-primary" type="button" :disabled="creatingProject" @click="openProjectModal">
              <AppIcon name="plus" :size="17" />{{ creatingProject ? t('loading') : t('createProject') }}
            </button>
          </div>
        </header>

        <section v-if="safeProjects.length > 0" class="stagger-children mt-8 grid gap-3 sm:grid-cols-3">
          <article v-for="stat in stats" :key="stat.label" class="modern-card flex items-center gap-4 p-4 sm:p-5">
            <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" :style="stat.style"><AppIcon :name="stat.icon" :size="20" /></span>
            <div>
              <p class="text-2xl font-semibold tracking-[-0.04em]">{{ stat.value }}</p>
              <p class="mt-0.5 text-xs" style="color: var(--ink-soft)">{{ stat.label }}</p>
            </div>
          </article>
        </section>

        <section v-if="isLocalMode" class="mt-5 flex flex-col gap-3 rounded-[22px] border p-4 sm:flex-row sm:items-center sm:justify-between" :style="localNoticeStyle">
          <div class="flex items-start gap-3">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style="background: var(--accent-soft); color: var(--accent)"><AppIcon name="shield" :size="18" /></span>
            <div>
              <p class="text-sm font-semibold">{{ t('localDataTitle') }}</p>
              <p class="mt-1 text-xs leading-5" style="color: var(--ink-soft)">{{ t('localDataDescription') }}</p>
            </div>
          </div>
          <span class="soft-badge-accent shrink-0"><span class="h-1.5 w-1.5 rounded-full bg-violet-500" />{{ t('savedOnDevice') }}</span>
        </section>

        <EmptyState v-if="!projectsLoading && safeProjects.length === 0" class="mt-8" :title="t('noProjects')" :description="t('noProjectsDescription')">
          <button class="btn-primary" type="button" :disabled="creatingProject" @click="openProjectModal">
            <AppIcon name="plus" :size="17" />{{ creatingProject ? t('loading') : t('createProject') }}
          </button>
        </EmptyState>

        <div v-else class="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.75fr)]">
          <section class="modern-card min-w-0 p-4 sm:p-6">
            <div class="mb-5 flex items-center justify-between gap-4">
              <div>
                <p class="section-label mb-1.5">{{ t('recentWork') }}</p>
                <h2 class="text-xl font-semibold tracking-[-0.03em]">{{ t('documents') }}</h2>
              </div>
              <span class="soft-badge px-2.5 py-1">{{ activeDocuments.length }}</span>
            </div>

            <LoadingSpinner v-if="documentsLoading" />
            <EmptyState v-else-if="activeDocuments.length === 0" compact :title="t('noDocuments')" :description="t('noDocumentsDescription')">
              <button class="btn-primary" type="button" :disabled="!activeProjectId" @click="openDocumentModal"><AppIcon name="plus" :size="16" />{{ t('newDocument') }}</button>
            </EmptyState>
            <div v-else class="grid gap-3 sm:grid-cols-2">
              <DocumentCard v-for="document in activeDocuments" :key="document.id" :document="document" />
              <button class="group flex min-h-[132px] items-center justify-center gap-2 rounded-[24px] border border-dashed p-5 text-sm font-semibold transition duration-300 hover:-translate-y-1" :style="newDocumentStyle" type="button" @click="openDocumentModal">
                <span class="flex h-9 w-9 items-center justify-center rounded-xl transition group-hover:scale-110" style="background: var(--brand-soft); color: var(--brand-strong)"><AppIcon name="plus" :size="17" /></span>
                {{ t('newDocument') }}
              </button>
            </div>
          </section>

          <div class="space-y-5">
            <section v-if="!isLocalMode && safeInvitations.length > 0" class="modern-card p-5">
              <div class="flex items-center justify-between">
                <div>
                  <p class="section-label mb-1.5">{{ t('collaboration') }}</p>
                  <h2 class="text-lg font-semibold">{{ t('pendingInvitations') }}</h2>
                </div>
                <span class="soft-badge-accent px-2.5 py-1">{{ safeInvitations.length }}</span>
              </div>
              <div class="mt-4 space-y-3">
                <div v-for="invitation in safeInvitations" :key="invitation.id" class="rounded-2xl border p-3" style="border-color: var(--line)">
                  <div class="text-sm font-semibold">{{ invitation.project?.name || t('project') }}</div>
                  <div class="mt-3 flex gap-2">
                    <button class="btn-primary min-h-9 flex-1 rounded-xl px-3 py-1.5 text-xs" type="button" @click="handleInvitation(invitation.id, true)">{{ t('accept') }}</button>
                    <button class="btn-ghost min-h-9 flex-1 px-3 py-1.5 text-xs" type="button" @click="handleInvitation(invitation.id, false)">{{ t('decline') }}</button>
                  </div>
                </div>
              </div>
            </section>

            <ProjectFilePanel :project-id="activeProjectId" :files="safeProjectFiles" :loading="filesLoading" @refresh="refreshFiles" />
          </div>
        </div>
      </div>
    </main>

    <ShareModal v-if="!isLocalMode" :open="shareOpen" :project-id="activeProjectId" @close="shareOpen = false" @invited="handleInvited" />
    <TextInputModal
      :open="createModal.open"
      :title="createModal.kind === 'project' ? t('createProject') : t('createDocument')"
      :label="createModal.kind === 'project' ? t('projectName') : t('documentName')"
      :placeholder="createModal.kind === 'project' ? t('projectNamePlaceholder') : t('documentNamePlaceholder')"
      :confirm-label="t('create')"
      :cancel-label="t('cancel')"
      :close-label="t('cancel')"
      :eyebrow="createModal.kind === 'project' ? t('newProject') : t('newDocument')"
      @close="createModal.open = false"
      @submit="handleCreate"
    />
  </div>
</template>

<script setup lang="ts">
import type { RealtimeChannel } from '@supabase/supabase-js'

definePageMeta({ layout: 'app', middleware: 'auth' })

const { t, locale } = useLocale()
const { showToast } = useToast()
const { $supabaseReady, $supabase } = useNuxtApp()
const { user, profile, getCurrentUser, ensureProfile, isGuest, isLocalMode } = useAuth()
const { safeDocuments, loading: documentsLoading, fetchDocuments, createDocument } = useDocuments()
const {
  safeProjects,
  activeProjectId,
  activeProject,
  safeInvitations,
  safeProjectFiles,
  loading: projectsLoading,
  filesLoading,
  setActiveProjectId,
  fetchProjects,
  createProject,
  fetchInvitations,
  respondInvitation,
  fetchProjectFiles
} = useProjects()

const creatingProject = ref(false)
const creatingDocument = ref(false)
const shareOpen = ref(false)
const createModal = reactive<{ open: boolean; kind: 'project' | 'document' }>({ open: false, kind: 'project' })
const activeDocuments = computed(() => safeDocuments.value.filter((document) => document.project_id === activeProjectId.value))
const displayName = computed(() => profile.value?.display_name || user.value?.email?.split('@')[0] || t('guest'))
const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 12) return t('goodMorning')
  if (hour < 18) return t('goodAfternoon')
  return t('goodEvening')
})
const stats = computed(() => [
  { icon: 'document', value: activeDocuments.value.length, label: t('documents'), style: 'background: var(--brand-soft); color: var(--brand-strong)' },
  { icon: 'upload', value: safeProjectFiles.value.length, label: t('projectFiles'), style: 'background: var(--accent-soft); color: var(--accent)' },
  { icon: isLocalMode.value ? 'local' : 'users', value: isLocalMode.value ? t('thisDevice') : t('live'), label: isLocalMode.value ? t('storage') : t('collaboration'), style: 'background: #fff0dc; color: #a26a34' }
])
const localNoticeStyle = { borderColor: 'var(--line)', background: 'linear-gradient(120deg, var(--surface), color-mix(in srgb, var(--accent-soft) 42%, var(--surface)))' }
const newDocumentStyle = { borderColor: 'var(--line-strong)', color: 'var(--ink-soft)', background: 'var(--surface-subtle)' }
let realtimeChannel: RealtimeChannel | null = null

const openProjectModal = () => Object.assign(createModal, { open: true, kind: 'project' as const })
const openDocumentModal = () => {
  if (!activeProjectId.value) return
  Object.assign(createModal, { open: true, kind: 'document' as const })
}

const refreshFiles = async () => fetchProjectFiles(activeProjectId.value)

const refreshAll = async () => {
  await Promise.all([fetchProjects(), fetchInvitations()])
  await Promise.all([fetchDocuments(activeProjectId.value), refreshFiles()])
}

const handleProjectSelected = (projectId: string) => setActiveProjectId(projectId)

const handleCreate = async (value: string) => {
  createModal.open = false
  if (createModal.kind === 'project') {
    creatingProject.value = true
    try {
      const project = await createProject(value)
      setActiveProjectId(project.id)
      await refreshAll()
    } catch (error) {
      showToast({ type: 'error', title: t('actionFailed'), message: error instanceof Error ? error.message : undefined })
    } finally {
      creatingProject.value = false
    }
    return
  }

  if (!activeProjectId.value) return
  creatingDocument.value = true
  try {
    const document = await createDocument(activeProjectId.value, value)
    await navigateTo(`/app/document/${document.id}`)
  } catch (error) {
    showToast({ type: 'error', title: t('actionFailed'), message: error instanceof Error ? error.message : undefined })
  } finally {
    creatingDocument.value = false
  }
}

const handleInvitation = async (invitationId: string, accept: boolean) => {
  await respondInvitation(invitationId, accept)
  showToast({ type: 'success', title: accept ? t('invitationAccepted') : t('invitationDeclined') })
  await refreshAll()
}

const handleInvited = () => showToast({ type: 'success', title: t('invitationSent') })

const setupRealtime = () => {
  if (isLocalMode.value || !$supabaseReady || !$supabase) return
  if (realtimeChannel) $supabase.removeChannel(realtimeChannel)
  realtimeChannel = $supabase
    .channel('collabnote-dashboard-realtime')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => void refreshAll())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'documents' }, () => void fetchDocuments(activeProjectId.value))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'project_files' }, () => void refreshFiles())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'project_invitations' }, () => void fetchInvitations())
    .subscribe()
}

watch(activeProjectId, async (id, previousId) => {
  if (id === previousId) return
  await Promise.all([fetchDocuments(id), fetchProjectFiles(id)])
})

onMounted(async () => {
  if (!user.value) await getCurrentUser()
  if (!profile.value && user.value) await ensureProfile()
  await refreshAll()
  setupRealtime()
})

onBeforeUnmount(() => {
  if (realtimeChannel && $supabase) $supabase.removeChannel(realtimeChannel)
})
</script>
