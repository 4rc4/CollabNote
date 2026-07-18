<template>
  <div class="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 sm:w-full">
    <TransitionGroup name="modal">
      <div v-for="toast in safeToasts" :key="toast.id" class="modal-card pointer-events-auto p-3.5">
        <div class="flex items-start gap-3">
          <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" :style="toastIconStyle(toast.type)">
            <AppIcon :name="toast.type === 'success' ? 'check' : toast.type === 'error' ? 'close' : 'sparkles'" :size="15" />
          </span>
          <div class="min-w-0 flex-1 pt-0.5">
            <p class="text-sm font-semibold">{{ toast.title }}</p>
            <p v-if="toast.message" class="mt-1 text-xs leading-5" style="color: var(--ink-soft)">{{ toast.message }}</p>
          </div>
          <button class="three-dot" type="button" :aria-label="t('dismiss')" @click="removeToast(toast.id)"><AppIcon name="close" :size="14" /></button>
        </div>
      </div>
    </TransitionGroup>
  </div>
</template>

<script setup lang="ts">
import type { ToastType } from '~/composables/useToast'

const { t } = useLocale()
const { toasts, removeToast } = useToast()
const safeToasts = computed(() => (Array.isArray(toasts.value) ? toasts.value : []))
const toastIconStyle = (type: ToastType) => {
  if (type === 'success') return { background: 'var(--brand-soft)', color: 'var(--brand-strong)' }
  if (type === 'error') return { background: '#fbe9e9', color: 'var(--danger)' }
  return { background: 'var(--accent-soft)', color: 'var(--accent)' }
}
</script>
