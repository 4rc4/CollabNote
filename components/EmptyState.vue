<template>
  <div class="modern-card flex flex-col items-center justify-center p-10 text-center">
    <div class="mb-4 flex h-14 w-14 items-center justify-center rounded-3xl bg-blue-50 text-2xl text-blue-700 dark:bg-blue-950/50 dark:text-blue-200">＋</div>
    <h2 class="text-xl font-black text-slate-950 dark:text-white">{{ title }}</h2>
    <p class="mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">{{ description }}</p>
    <div v-if="$slots.default" class="mt-5"><slot /></div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ title: string; description: string }>()
</script>
