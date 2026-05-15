<template>
  <div class="fixed bottom-4 right-4 z-[90] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
    <div v-for="toast in safeToasts" :key="toast.id" class="modal-card p-4 animate-page-in" :class="toastClass(toast.type)">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="text-sm font-bold text-slate-950 dark:text-white">{{ toast.title }}</p>
          <p v-if="toast.message" class="mt-1 text-sm text-slate-500 dark:text-slate-400">{{ toast.message }}</p>
        </div>
        <button class="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200" type="button" @click="removeToast(toast.id)">✕</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ToastType } from '~/composables/useToast'

const { toasts, removeToast } = useToast()
const safeToasts = computed(() => (Array.isArray(toasts.value) ? toasts.value : []))
const toastClass = (type: ToastType) => {
  if (type === 'success') return 'border-emerald-100 dark:border-emerald-900'
  if (type === 'error') return 'border-red-100 dark:border-red-900'
  return 'border-slate-200 dark:border-slate-800'
}
</script>
