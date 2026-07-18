<template>
  <section class="modern-card p-5">
    <div class="flex items-center justify-between gap-3">
      <div>
        <p class="section-label mb-1.5">{{ t('resources') }}</p>
        <h2 class="text-lg font-semibold tracking-[-0.02em]">{{ t('projectFiles') }}</h2>
      </div>
      <label class="icon-btn cursor-pointer" :class="!projectId || uploading ? 'pointer-events-none opacity-50' : ''" :title="t('uploadFile')">
        <input class="hidden" type="file" :disabled="!projectId || uploading" @change="handleUpload" />
        <AppIcon :name="uploading ? 'more' : 'upload'" :size="17" :class="uploading ? 'animate-pulse' : ''" />
      </label>
    </div>

    <div class="mt-4">
      <LoadingSpinner v-if="loading" />
      <div v-else-if="safeFiles.length === 0" class="rounded-2xl border border-dashed p-5 text-center" style="border-color: var(--line-strong); background: var(--surface-subtle)">
        <span class="mx-auto flex h-10 w-10 items-center justify-center rounded-xl" style="background: var(--accent-soft); color: var(--accent)"><AppIcon name="upload" :size="18" /></span>
        <p class="mt-3 text-xs font-semibold">{{ t('noFiles') }}</p>
        <p class="mt-1 text-[11px] leading-5" style="color: var(--ink-soft)">{{ t('noFilesDescription') }}</p>
        <label v-if="projectId" class="btn-ghost mt-2 cursor-pointer text-xs">
          <input class="hidden" type="file" :disabled="uploading" @change="handleUpload" />
          <AppIcon name="plus" :size="14" />{{ t('uploadFile') }}
        </label>
      </div>
      <div v-else class="space-y-2">
        <div v-for="file in safeFiles" :key="file.id" class="file-row group">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style="background: var(--accent-soft); color: var(--accent)"><AppIcon name="document" :size="16" /></span>
          <div class="min-w-0 flex-1">
            <div class="truncate text-xs font-semibold">{{ file.name }}</div>
            <div class="mt-1 text-[10px]" style="color: var(--ink-soft)">{{ formatSize(file.size_bytes) }} · {{ formatDate(file.created_at) }}</div>
          </div>
          <div class="flex gap-1 opacity-80 transition group-hover:opacity-100">
            <button class="icon-btn h-8 w-8" type="button" :title="t('download')" @click="handleDownload(file)"><AppIcon name="download" :size="14" /></button>
            <button class="icon-btn h-8 w-8" style="color: var(--danger)" type="button" :title="t('delete')" @click="handleDelete(file)"><AppIcon name="trash" :size="14" /></button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { ProjectFile } from '~/types/database'

const props = defineProps<{ projectId: string | null; files: ProjectFile[]; loading?: boolean }>()
const emit = defineEmits<{ refresh: [] }>()
const { t, locale } = useLocale()
const { showToast } = useToast()
const { uploadProjectFile, downloadProjectFile, deleteProjectFile } = useProjects()
const uploading = ref(false)
const safeFiles = computed(() => (Array.isArray(props.files) ? props.files : []))

const formatSize = (bytes: number | null) => {
  if (!bytes || bytes <= 0) return '0 KB'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

const formatDate = (value: string) => {
  try {
    return new Intl.DateTimeFormat(locale.value === 'tr' ? 'tr-TR' : 'en-US', { month: 'short', day: 'numeric' }).format(new Date(value))
  } catch {
    return ''
  }
}

const handleUpload = async (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!props.projectId || !file) return

  uploading.value = true
  try {
    await uploadProjectFile(props.projectId, file)
    showToast({ type: 'success', title: t('fileUploaded') })
    emit('refresh')
  } catch (error) {
    showToast({ type: 'error', title: t('fileUploadFailed'), message: error instanceof Error ? error.message : undefined })
  } finally {
    uploading.value = false
  }
}

const handleDownload = async (file: ProjectFile) => {
  try {
    await downloadProjectFile(file)
  } catch (error) {
    showToast({ type: 'error', title: t('downloadFailed'), message: error instanceof Error ? error.message : undefined })
  }
}

const handleDelete = async (file: ProjectFile) => {
  if (process.client && !window.confirm(`${t('delete')}: ${file.name}?`)) return
  try {
    await deleteProjectFile(file)
    showToast({ type: 'success', title: t('fileDeleted') })
    emit('refresh')
  } catch (error) {
    showToast({ type: 'error', title: t('actionFailed'), message: error instanceof Error ? error.message : undefined })
  }
}
</script>
