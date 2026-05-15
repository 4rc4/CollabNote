<template>
  <NuxtLink :to="`/app/document/${document.id}`" class="modern-card group block p-5 transition hover:-translate-y-1 hover:shadow-xl">
    <div class="flex items-start justify-between gap-3">
      <div class="flex min-w-0 items-center gap-3">
        <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-xl dark:bg-slate-800">{{ document.icon || '📄' }}</span>
        <div class="min-w-0">
          <h3 class="truncate text-base font-bold text-slate-950 dark:text-white">{{ document.title || t('untitled') }}</h3>
          <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">{{ t('updated') }} {{ formattedDate }}</p>
        </div>
      </div>
      <span class="rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700 opacity-0 transition group-hover:opacity-100 dark:bg-blue-950/50 dark:text-blue-200">{{ t('open') }}</span>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
import type { CollabDocument } from '~/types/database'

const props = defineProps<{
  document: CollabDocument
}>()

const { t, locale } = useLocale()
const formattedDate = computed(() => {
  try {
    return new Intl.DateTimeFormat(locale.value === 'tr' ? 'tr-TR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(props.document.updated_at))
  } catch {
    return ''
  }
})
</script>
