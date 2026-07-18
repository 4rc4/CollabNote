<template>
  <NuxtLink :to="`/app/document/${document.id}`" class="modern-card modern-card-interactive group relative block min-h-[132px] overflow-hidden p-4 sm:p-5">
    <div class="absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-0 blur-2xl transition duration-500 group-hover:opacity-70" style="background: var(--brand-soft)" />
    <div class="relative flex h-full flex-col justify-between gap-5">
      <div class="flex items-start justify-between gap-3">
        <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl" style="background: var(--surface-subtle); color: var(--brand-strong)">
          <span v-if="document.icon" class="text-lg">{{ document.icon }}</span>
          <AppIcon v-else name="document" :size="18" />
        </span>
        <span class="flex h-8 w-8 translate-x-1 items-center justify-center rounded-xl opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100" style="background: var(--brand-soft); color: var(--brand-strong)">
          <AppIcon name="arrow-right" :size="15" />
        </span>
      </div>
      <div>
        <h3 class="truncate text-[15px] font-semibold tracking-[-0.02em]">{{ document.title || t('untitled') }}</h3>
        <p class="mt-1.5 flex items-center gap-1.5 text-[11px]" style="color: var(--ink-soft)">
          <span class="h-1.5 w-1.5 rounded-full" style="background: var(--brand)" />
          {{ t('updated') }} {{ formattedDate }}
        </p>
      </div>
    </div>
  </NuxtLink>
</template>

<script setup lang="ts">
import type { CollabDocument } from '~/types/database'

const props = defineProps<{ document: CollabDocument }>()
const { t, locale } = useLocale()
const formattedDate = computed(() => {
  try {
    return new Intl.DateTimeFormat(locale.value === 'tr' ? 'tr-TR' : 'en-US', { month: 'short', day: 'numeric' }).format(new Date(props.document.updated_at))
  } catch {
    return ''
  }
})
</script>
