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

    <main class="flex-1 p-4 sm:p-6 lg:p-8">
      <div class="mx-auto max-w-6xl animate-page-in">
        <div class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p class="mb-2 text-sm font-semibold uppercase tracking-[0.25em] text-blue-600 dark:text-blue-300">{{ t('projectOverview') }}</p>
            <h1 class="text-3xl font-black tracking-tight text-slate-950 dark:text-white sm:text-4xl">
              {{ activeProject?.name || t('selectProject') }}
            </h1>
            <p class="mt-2 max-w-2xl text-slate-500 dark:text-slate-400">{{ activeProject ? t('realtimeHint') : t('noProjectsDescription') }}</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button class="btn-secondary" type="button" :disabled="!activeProjectId" @click="shareOpen = true">{{ t('inviteUser') }}</button>
            <button class="btn-primary" type="button" :disabled="!activeProjectId || creatingDocument" @click="handleCreateDocument">
              {{ creatingDocument ? t('loading') : `+ ${t('newDocument')}` }}
            </button>
          </div>
        </div>

        <div v-if="setupWarning" class="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
          {{ t('setupMissing') }}
        </div>

        <EmptyState v-if="!projectsLoading && safeProjects.length === 0" :title="t('noProjects')" :description="t('noProjectsDescription')">
          <button class="btn-primary" type="button" :disabled="creatingProject" @click="handleCreateProject">
            {{ creatingProject ? t('loading') : t('createProject') }}
          </button>
        </EmptyState>

        <template v-else>
          <div class="grid gap-5 xl:grid-cols-[1fr_380px]">
            <section class="modern-card p-5">
              <div class="mb-4 flex items-center justify-between">
                <h2 class="text-lg font-bold text-slate-950 dark:text-white">{{ t('documents') }}</h2>
                <span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{{ activeDocuments.length }}</span>
              </div>

              <LoadingSpinner v-if="documentsLoading" />
              <EmptyState v-else-if="activeDocuments.length === 0" :title="t('noDocuments')" :description="t('noDocumentsDescription')">
                <button class="btn-primary" type="button" :disabled="!activeProjectId" @click="handleCreateDocument">{{ t('newDocument') }}</button>
              </EmptyState>
              <div v-else class="grid gap-4 sm:grid-cols-2">
                <DocumentCard v-for="document in activeDocuments" :key="document.id" :document="document" />
              </div>
            </section>

            <div class="space-y-5">
              <section class="modern-card p-5">
                <div class="flex items-center justify-between">
                  <h2 class="text-lg font-bold text-slate-950 dark:text-white">{{ t('pendingInvitations') }}</h2>
                  <span class="rounded-full bg-blue-600 px-2 py-0.5 text-xs font-bold text-white">{{ safeInvitations.length }}</span>
                </div>
                <div v-if="safeInvitations.length === 0" class="mt-4 text-sm text-slate-500 dark:text-slate-400">{{ t('noInvitations') }}</div>
                <div v-else class="mt-4 space-y-3">
                  <div v-for="invitation in safeInvitations" :key="invitation.id" class="rounded-2xl border border-slate-200 p-3 dark:border-slate-800">
                    <div class="font-semibold text-slate-900 dark:text-slate-100">{{ invitation.project?.name || t('project') }}</div>
                    <div class="mt-3 flex gap-2">
                      <button class="btn-primary flex-1 py-1.5 text-xs" type="button" @click="handleInvitation(invitation.id, true)">{{ t('accept') }}</button>
                      <button class="btn-secondary flex-1 py-1.5 text-xs" type="button" @click="handleInvitation(invitation.id, false)">{{ t('decline') }}</button>
                    </div>
                  </div>
                </div>
              </section>

              <ProjectFilePanel
                :project-id="activeProjectId"
                :files="safeProjectFiles"
                :loading="filesLoading"
                @refresh="refreshFiles"
              />
            </div>
          </div>
        </template>
      </div>
    </main>

    <ShareModal :open="shareOpen" :project-id="activeProjectId" @close="shareOpen = false" @invited="handleInvited" />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'app', middleware: 'auth' })

const { t } = useLocale()
const { showToast } = useToast()
const { $supabaseReady, $supabase } = useNuxtApp()
const { user, profile, getCurrentUser, ensureProfile } = useAuth()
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
const setupWarning = computed(() => !$supabaseReady)
const activeDocuments = computed(() => safeDocuments.value.filter((document) => document.project_id === activeProjectId.value))
let realtimeChannel: { unsubscribe?: () => void } | null = null

const refreshFiles = async () => {
  await fetchProjectFiles(activeProjectId.value)
}

const refreshAll = async () => {
  await Promise.all([fetchProjects(), fetchInvitations()])
  await Promise.all([fetchDocuments(activeProjectId.value), refreshFiles()])
}

const handleProjectSelected = async (projectId: string) => {
  setActiveProjectId(projectId)
  await Promise.all([fetchDocuments(projectId), fetchProjectFiles(projectId)])
}

const handleCreateProject = async () => {
  const name = process.client ? window.prompt(t('projectName'), t('newProject')) : t('newProject')
  if (name === null) return
  creatingProject.value = true
  try {
    const project = await createProject(name || t('newProject'))
    await handleProjectSelected(project.id)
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
    await navigateTo(`/app/document/${document.id}`)
  } catch (error) {
    console.error('[CollabNote dashboard] Create document failed:', error)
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
  if (!$supabaseReady || !$supabase) return
  if (realtimeChannel) $supabase.removeChannel(realtimeChannel)
  realtimeChannel = $supabase
    .channel('collabnote-dashboard-realtime')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => void refreshAll())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'documents' }, () => void fetchDocuments(activeProjectId.value))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'project_files' }, () => void refreshFiles())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'project_invitations' }, () => void fetchInvitations())
    .subscribe()
}

watch(activeProjectId, async (id) => {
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
