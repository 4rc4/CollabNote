<template>
  <div class="flex items-center gap-3 py-2 text-sm" style="color: var(--ink-soft)" role="status">
    <span class="relative h-5 w-5 rounded-full border-2" style="border-color: var(--line-strong)">
      <span class="absolute inset-[-2px] animate-spin rounded-full border-2 border-transparent border-t-current" style="color: var(--brand)" />
    </span>
    <span>{{ t('loading') }}</span>
  </div>
</template>

<script setup lang="ts">
const { t } = useLocale()
</script>
