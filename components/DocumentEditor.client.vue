<template>
  <div class="min-h-screen">
    <div class="sticky top-0 z-30 border-b border-slate-200/70 bg-white/75 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/70">
      <div class="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <input
            v-model="title"
            class="title-input"
            :placeholder="t('untitled')"
            @blur="flushTitleSave"
          />

          <div class="flex flex-wrap items-center gap-2">
            <span class="rounded-full px-3 py-1 text-xs font-bold" :class="saveStatusClass">{{ saveStatusLabel }}</span>
            <span v-if="realtimeStatus !== 'connected'" class="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 dark:bg-amber-950/50 dark:text-amber-200">
              {{ realtimeStatusLabel }}
            </span>
            <button class="btn-secondary" type="button" @click="shareOpen = true">{{ t('invite') }}</button>
            <button class="btn-secondary text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40" type="button" @click="handleDelete">{{ t('delete') }}</button>
          </div>
        </div>

        <PresenceBar :users="activeUsers" />
      </div>
    </div>

    <main class="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div class="editor-card mx-auto max-w-[820px] px-5 py-8 sm:px-12">
        <LoadingSpinner v-if="!editor" />
        <template v-else>
          <EditorBubbleMenu :editor="editor" />
          <SlashCommandMenu :editor="editor" />
          <EditorContent :editor="editor" />
        </template>
      </div>
    </main>

    <ShareModal :open="shareOpen" :project-id="document.project_id" @close="shareOpen = false" @invited="handleInvited" />
  </div>
</template>

<script setup lang="ts">
import { EditorContent } from '@tiptap/vue-3'
import type { User } from '@supabase/supabase-js'
import type { CollabDocument, Profile } from '~/types/database'
import { debounce } from '~/utils/debounce'

const props = defineProps<{
  document: CollabDocument
  currentUser: User
  profile: Profile | null
}>()

const emit = defineEmits<{ 'document-updated': [document: CollabDocument] }>()

const router = useRouter()
const { t } = useLocale()
const { showToast } = useToast()
const { renameDocument, deleteDocument } = useDocuments()
const { editor, activeUsers, saveStatus, realtimeStatus, initializeEditor, destroyEditor, saveNow } = useRealtimeEditor()

const title = ref(props.document.title || t('untitled'))
const shareOpen = ref(false)

const saveStatusLabel = computed(() => {
  if (saveStatus.value === 'saving') return t('saving')
  if (saveStatus.value === 'failed') return t('saveFailed')
  if (saveStatus.value === 'offline') return t('offline')
  return t('saved')
})

const saveStatusClass = computed(() => {
  if (saveStatus.value === 'saving') return 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-200'
  if (saveStatus.value === 'failed') return 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-200'
  if (saveStatus.value === 'offline') return 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-200'
  return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200'
})

const realtimeStatusLabel = computed(() => {
  if (realtimeStatus.value === 'connecting') return t('realtimeConnecting')
  if (realtimeStatus.value === 'unavailable') return t('realtimeUnavailable')
  return t('realtimeUnavailable')
})

const saveTitle = async () => {
  const cleanTitle = title.value.trim() || t('untitled')
  if (cleanTitle === props.document.title) return
  try {
    const updatedDocument = await renameDocument(props.document.id, cleanTitle)
    if (updatedDocument) emit('document-updated', updatedDocument)
  } catch (error) {
    console.error('[CollabNote document] Rename failed:', error)
    showToast({ type: 'error', title: t('saveFailed') })
  }
}

const debouncedTitleSave = debounce(() => void saveTitle(), 700)
const flushTitleSave = () => debouncedTitleSave.flush()
watch(title, () => debouncedTitleSave())

watch(
  () => props.document.id,
  async () => {
    title.value = props.document.title || t('untitled')
    await initializeEditor({
      document: props.document,
      currentUser: props.currentUser,
      profile: props.profile,
      placeholder: t('typeSlash'),
      onSaved: (savedDocument) => emit('document-updated', savedDocument)
    })
  },
  { immediate: true }
)

const handleDelete = async () => {
  if (process.client && !window.confirm(t('deleteConfirm'))) return
  try {
    await deleteDocument(props.document.id)
    await router.push('/app')
  } catch (error) {
    console.error('[CollabNote document] Delete failed:', error)
    showToast({ type: 'error', title: t('saveFailed') })
  }
}

const handleInvited = () => showToast({ type: 'success', title: t('invitationSent') })

onBeforeUnmount(() => {
  debouncedTitleSave.cancel()
  void saveNow()
  destroyEditor()
})
</script>
