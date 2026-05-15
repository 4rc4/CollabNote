<template>
  <section class="modern-card p-5">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 class="text-lg font-bold text-slate-950 dark:text-white">{{ t('projectFiles') }}</h2>
        <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">{{ t('uploadFile') }} / {{ t('download') }} / {{ t('delete') }}</p>
      </div>
      <label class="btn-primary cursor-pointer">
        <input class="hidden" type="file" :disabled="!projectId || uploading" @change="handleUpload" />
        {{ uploading ? t('uploading') : `+ ${t('uploadFile')}` }}
      </label>
    </div>

    <div class="mt-4">
      <LoadingSpinner v-if="loading" />
      <div v-else-if="safeFiles.length === 0" class="rounded-2xl border border-dashed border-slate-200 p-5 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
        {{ t('projectFiles') }}: 0
      </div>
      <div v-else class="grid gap-3">
        <div v-for="file in safeFiles" :key="file.id" class="file-row">
          <div class="min-w-0 flex-1">
            <div class="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{{ file.name }}</div>
            <div class="text-xs text-slate-500 dark:text-slate-400">{{ formatSize(file.size_bytes) }} · {{ formatDate(file.created_at) }}</div>
          </div>
          <button class="btn-secondary px-3 py-1.5 text-xs" type="button" @click="downloadProjectFile(file)">{{ t('download') }}</button>
          <button class="btn-secondary px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40" type="button" @click="handleDelete(file)">{{ t('delete') }}</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { ProjectFile } from '~/types/database'

const props = defineProps<{
  projectId: string | null
  files: ProjectFile[]
  loading?: boolean
}>()

const emit = defineEmits<{ refresh: [] }>()
const { t, locale } = useLocale()
const { showToast } = useToast()
const { uploadProjectFile, downloadProjectFile, deleteProjectFile } = useProjects()
const uploading = ref(false)
const safeFiles = computed(() => (Array.isArray(props.files) ? props.files : []))

const formatSize = (bytes: number | null) => {
  if (!bytes || bytes <= 0) return '0 KB'
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

const formatDate = (value: string) => {
  try {
    return new Intl.DateTimeFormat(locale.value === 'tr' ? 'tr-TR' : 'en-US', { dateStyle: 'medium' }).format(new Date(value))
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
    emit('refresh')
  } catch (error) {
    console.error('[CollabNote files] Upload failed:', error)
    showToast({ type: 'error', title: t('fileUploadFailed') })
  } finally {
    uploading.value = false
  }
}

const handleDelete = async (file: ProjectFile) => {
  if (process.client && !window.confirm(`${t('delete')}: ${file.name}?`)) return
  await deleteProjectFile(file)
  showToast({ type: 'success', title: t('fileDeleted') })
  emit('refresh')
}
</script>
