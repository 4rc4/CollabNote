<template>
  <div class="app-shell min-h-screen lg:flex">
    <DashboardSidebar
      :projects="safeProjects"
      :documents="safeDocuments"
      :invitations="safeInvitations"
      :active-project-id="document?.project_id || activeProjectId"
      :active-document-id="documentId"
      :projects-loading="projectsLoading"
      @project-selected="handleProjectSelected"
      @refresh="refreshSidebar"
    />

    <main class="flex-1">
      <div v-if="loading" class="p-8"><LoadingSpinner /></div>

      <div v-else-if="errorMessage" class="p-8">
        <div class="mx-auto max-w-2xl rounded-3xl border border-red-100 bg-red-50 p-6 text-red-700 shadow-sm dark:border-red-900 dark:bg-red-950/40 dark:text-red-100">
          <p class="font-semibold">{{ errorMessage }}</p>
          <NuxtLink to="/app" class="mt-4 inline-flex text-sm font-medium underline">{{ t('backToDashboard') }}</NuxtLink>
        </div>
      </div>

      <ClientOnly v-else-if="document && user">
        <DocumentEditor :document="document" :current-user="user" :profile="profile" @document-updated="handleDocumentUpdated" />
        <template #fallback><div class="p-8"><LoadingSpinner /></div></template>
      </ClientOnly>
    </main>
  </div>
</template>

<script setup lang="ts">
import type { CollabDocument } from '~/types/database'

definePageMeta({ layout: 'app', middleware: 'auth' })

const route = useRoute()
const router = useRouter()
const { t } = useLocale()
const { $supabaseReady, $supabase } = useNuxtApp()
const { user, profile, getCurrentUser, ensureProfile } = useAuth()
const { safeDocuments, fetchDocuments, fetchDocumentById } = useDocuments()
const { safeProjects, safeInvitations, activeProjectId, loading: projectsLoading, setActiveProjectId, fetchProjects, fetchInvitations } = useProjects()

const documentId = computed(() => String(route.params.id || ''))
const document = ref<CollabDocument | null>(null)
const loading = ref(true)
const errorMessage = ref<string | null>(null)
let realtimeChannel: { unsubscribe?: () => void } | null = null

const refreshSidebar = async () => {
  await Promise.all([fetchProjects(), fetchInvitations(), fetchDocuments(document.value?.project_id || activeProjectId.value)])
}

const setupDocumentRealtime = () => {
  if (!$supabaseReady || !$supabase || !document.value) return
  if (realtimeChannel) $supabase.removeChannel(realtimeChannel)
  realtimeChannel = $supabase
    .channel(`collabnote-document-page-${document.value.project_id}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'documents', filter: `project_id=eq.${document.value.project_id}` }, async () => {
      await fetchDocuments(document.value?.project_id || activeProjectId.value)
      const latest = await fetchDocumentById(documentId.value)
      if (latest) document.value = latest
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'project_invitations' }, () => void fetchInvitations())
    .subscribe()
}

const loadDocument = async () => {
  loading.value = true
  errorMessage.value = null
  try {
    if (!user.value) await getCurrentUser()
    if (user.value && !profile.value) await ensureProfile()
    await Promise.all([fetchProjects(), fetchInvitations()])
    const data = await fetchDocumentById(documentId.value)
    if (!data) {
      errorMessage.value = t('documentNotFound')
      return
    }
    document.value = data
    setActiveProjectId(data.project_id)
    await fetchDocuments(data.project_id)
    setupDocumentRealtime()
  } catch (error) {
    console.error('[CollabNote document page] Load failed:', error)
    errorMessage.value = t('documentNotFound')
  } finally {
    loading.value = false
  }
}

const handleProjectSelected = async (projectId: string) => {
  setActiveProjectId(projectId)
  await router.push('/app')
}

const handleDocumentUpdated = (updatedDocument: CollabDocument) => {
  document.value = updatedDocument
}

watch(documentId, () => void loadDocument())
onMounted(() => void loadDocument())
onBeforeUnmount(() => {
  if (realtimeChannel && $supabase) $supabase.removeChannel(realtimeChannel)
})
</script>
