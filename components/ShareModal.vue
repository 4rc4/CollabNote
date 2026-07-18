<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="fixed inset-0 z-[85] flex items-center justify-center bg-[#101713]/45 p-4 backdrop-blur-sm" @mousedown.self="$emit('close')">
        <form class="modal-card w-full max-w-md p-5 sm:p-6" @submit.prevent="handleSubmit">
          <div class="flex items-start justify-between gap-4">
            <div class="flex items-start gap-3">
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl" style="background: var(--brand-soft); color: var(--brand-strong)"><AppIcon name="users" :size="19" /></span>
              <div>
                <h2 class="text-lg font-semibold tracking-[-0.025em]">{{ t('inviteToProject') }}</h2>
                <p class="mt-1 text-xs leading-5" style="color: var(--ink-soft)">{{ t('inviteHelp') }}</p>
              </div>
            </div>
            <button class="icon-btn h-9 w-9" type="button" :aria-label="t('cancel')" @click="$emit('close')"><AppIcon name="close" :size="15" /></button>
          </div>

          <label class="mt-6 block text-sm font-semibold" for="invite-email">{{ t('collaboratorEmail') }}</label>
          <input id="invite-email" v-model="email" class="input-field mt-2" type="email" autocomplete="email" required placeholder="name@example.com" />

          <div v-if="errorMessage" class="mt-3 rounded-2xl bg-red-50 px-3.5 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">{{ errorMessage }}</div>

          <div class="mt-6 flex justify-end gap-2">
            <button class="btn-ghost" type="button" @click="$emit('close')">{{ t('cancel') }}</button>
            <button class="btn-primary" type="submit" :disabled="loading || !projectId">
              <AppIcon name="users" :size="16" />{{ loading ? t('loading') : t('invite') }}
            </button>
          </div>
        </form>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{ open: boolean; projectId: string | null }>()
const emit = defineEmits<{ close: []; invited: [] }>()
const { t } = useLocale()
const { inviteToProject } = useProjects()
const email = ref('')
const loading = ref(false)
const errorMessage = ref<string | null>(null)

const handleSubmit = async () => {
  if (!props.projectId) return
  loading.value = true
  errorMessage.value = null
  try {
    await inviteToProject(props.projectId, email.value)
    email.value = ''
    emit('invited')
    emit('close')
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('actionFailed')
  } finally {
    loading.value = false
  }
}
</script>
