<template>
  <div class="min-h-screen">
    <header class="sticky top-0 z-30 border-b px-4 py-3 backdrop-blur-2xl sm:px-6 lg:px-8" :style="headerStyle">
      <div class="mx-auto flex max-w-6xl items-center gap-3">
        <NuxtLink class="icon-btn" to="/app" :aria-label="t('backToDashboard')"><AppIcon name="arrow-left" :size="17" /></NuxtLink>
        <div class="min-w-0 flex-1">
          <input v-model="title" class="title-input py-1 text-xl sm:text-2xl" :placeholder="t('untitled')" @blur="flushTitleSave" />
          <div class="mt-0.5 flex flex-wrap items-center gap-2 px-2">
            <span class="inline-flex items-center gap-1.5 text-[10px] font-semibold" :style="saveStatusStyle">
              <span class="h-1.5 w-1.5 rounded-full" :class="saveStatus === 'saving' ? 'animate-pulse' : ''" :style="{ background: saveStatusColor }" />
              {{ saveStatusLabel }}
            </span>
            <span class="text-[10px]" style="color: var(--ink-soft)">·</span>
            <span class="inline-flex items-center gap-1 text-[10px]" style="color: var(--ink-soft)">
              <AppIcon :name="isLocalMode ? 'local' : 'cloud'" :size="11" />
              {{ isLocalMode ? t('savedOnDevice') : realtimeStatusLabel }}
            </span>
          </div>
        </div>

        <div class="flex items-center gap-1.5 sm:gap-2">
          <PresenceBar v-if="!isLocalMode" class="hidden xl:flex" :users="activeUsers" />
          <button v-if="!isLocalMode" class="btn-secondary hidden min-h-10 rounded-xl px-3 sm:inline-flex" type="button" @click="shareOpen = true">
            <AppIcon name="users" :size="15" />{{ t('invite') }}
          </button>
          <button class="icon-btn" style="color: var(--danger)" type="button" :title="t('delete')" @click="handleDelete"><AppIcon name="trash" :size="16" /></button>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-9 lg:px-8">
      <div class="mb-3 flex items-center justify-between px-2 sm:px-4">
        <p class="section-label">{{ t('document') }}</p>
        <p class="text-[10px]" style="color: var(--ink-soft)">{{ t('slashHint') }}</p>
      </div>
      <div class="editor-card mx-auto max-w-[860px] px-5 py-8 sm:min-h-[680px] sm:px-14 sm:py-12">
        <LoadingSpinner v-if="!editor" />
        <template v-else>
          <EditorBubbleMenu :editor="editor" />
          <SlashCommandMenu :editor="editor" />
          <EditorContent :editor="editor" />
        </template>
      </div>
    </main>

    <ShareModal v-if="!isLocalMode" :open="shareOpen" :project-id="document.project_id" @close="shareOpen = false" @invited="handleInvited" />
  </div>
</template>

<script setup lang="ts">
import { EditorContent } from '@tiptap/vue-3'
import type { User } from '@supabase/supabase-js'
import type { CollabDocument, Profile } from '~/types/database'
import { debounce } from '~/utils/debounce'

const props = defineProps<{ document: CollabDocument; currentUser: User; profile: Profile | null }>()
const emit = defineEmits<{ 'document-updated': [document: CollabDocument] }>()
const router = useRouter()
const { t } = useLocale()
const { showToast } = useToast()
const { renameDocument, deleteDocument, isLocalMode } = useDocuments()
const { editor, activeUsers, saveStatus, realtimeStatus, initializeEditor, destroyEditor, saveNow } = useRealtimeEditor()

const title = ref(props.document.title || t('untitled'))
const shareOpen = ref(false)
const headerStyle = { borderColor: 'var(--line)', background: 'color-mix(in srgb, var(--surface-solid) 82%, transparent)' }

const saveStatusLabel = computed(() => {
  if (saveStatus.value === 'saving') return t('saving')
  if (saveStatus.value === 'failed') return t('saveFailed')
  if (saveStatus.value === 'offline') return t('offline')
  return t('saved')
})

const saveStatusColor = computed(() => {
  if (saveStatus.value === 'failed') return 'var(--danger)'
  if (saveStatus.value === 'saving') return 'var(--accent)'
  if (saveStatus.value === 'offline') return '#b57932'
  return 'var(--brand)'
})
const saveStatusStyle = computed(() => ({ color: saveStatusColor.value }))

const realtimeStatusLabel = computed(() => {
  if (realtimeStatus.value === 'connected') return t('realtimeConnected')
  if (realtimeStatus.value === 'connecting') return t('realtimeConnecting')
  return t('realtimeUnavailable')
})

const saveTitle = async () => {
  const cleanTitle = title.value.trim() || t('untitled')
  if (cleanTitle === props.document.title) return
  try {
    const updatedDocument = await renameDocument(props.document.id, cleanTitle)
    if (updatedDocument) emit('document-updated', updatedDocument)
  } catch (error) {
    showToast({ type: 'error', title: t('saveFailed'), message: error instanceof Error ? error.message : undefined })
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
    showToast({ type: 'error', title: t('actionFailed'), message: error instanceof Error ? error.message : undefined })
  }
}

const handleInvited = () => showToast({ type: 'success', title: t('invitationSent') })

onBeforeUnmount(() => {
  debouncedTitleSave.cancel()
  void saveNow()
  destroyEditor()
})
</script>
