<template>
  <div class="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
    <span class="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600 dark:border-slate-700 dark:border-t-blue-300" />
    <span>{{ t('loading') }}</span>
  </div>
</template>

<script setup lang="ts">
const { t } = useLocale()
</script>
