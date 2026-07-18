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

    <main class="min-w-0 flex-1">
      <div v-if="loading" class="flex min-h-[60vh] items-center justify-center p-8"><LoadingSpinner /></div>

      <div v-else-if="errorMessage" class="p-8">
        <div class="modern-card mx-auto max-w-xl p-7 text-center">
          <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-200"><AppIcon name="document" :size="21" /></span>
          <p class="mt-4 font-semibold">{{ errorMessage }}</p>
          <NuxtLink to="/app" class="btn-secondary mt-5"><AppIcon name="arrow-left" :size="16" />{{ t('backToDashboard') }}</NuxtLink>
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
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { CollabDocument } from '~/types/database'

definePageMeta({ layout: 'app', middleware: 'auth' })

const route = useRoute()
const router = useRouter()
const { t } = useLocale()
const { $supabaseReady, $supabase } = useNuxtApp()
const { user, profile, getCurrentUser, ensureProfile, isLocalMode } = useAuth()
const { safeDocuments, fetchDocuments, fetchDocumentById } = useDocuments()
const { safeProjects, safeInvitations, activeProjectId, loading: projectsLoading, setActiveProjectId, fetchProjects, fetchInvitations } = useProjects()

const documentId = computed(() => String(route.params.id || ''))
const document = ref<CollabDocument | null>(null)
const loading = ref(true)
const errorMessage = ref<string | null>(null)
let realtimeChannel: RealtimeChannel | null = null

const refreshSidebar = async () => {
  await Promise.all([fetchProjects(), fetchInvitations(), fetchDocuments(document.value?.project_id || activeProjectId.value)])
}

const setupDocumentRealtime = () => {
  if (isLocalMode.value || !$supabaseReady || !$supabase || !document.value) return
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
