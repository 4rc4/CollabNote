<template>
  <div class="flex flex-col items-center justify-center text-center" :class="compact ? 'rounded-[22px] border border-dashed p-7' : 'modern-card p-10 sm:p-14'" :style="compact ? compactStyle : undefined">
    <div class="mb-4 flex items-center justify-center rounded-2xl" :class="compact ? 'h-11 w-11' : 'h-14 w-14'" style="background: var(--brand-soft); color: var(--brand-strong)">
      <AppIcon name="sparkles" :size="compact ? 19 : 23" />
    </div>
    <h2 :class="compact ? 'text-base' : 'text-xl'" class="font-semibold tracking-[-0.03em]">{{ title }}</h2>
    <p class="mt-2 max-w-md text-sm leading-6" style="color: var(--ink-soft)">{{ description }}</p>
    <div v-if="$slots.default" class="mt-5"><slot /></div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ title: string; description: string; compact?: boolean }>()
const compactStyle = { borderColor: 'var(--line-strong)', background: 'var(--surface-subtle)' }
</script>
