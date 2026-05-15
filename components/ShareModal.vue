<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm" @mousedown.self="$emit('close')">
      <form class="modal-card w-full max-w-md p-5" @submit.prevent="handleSubmit">
        <div class="flex items-start justify-between gap-4">
          <div>
            <h2 class="text-lg font-bold text-slate-950 dark:text-white">{{ t('inviteToProject') }}</h2>
            <p class="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">{{ t('inviteHelp') }}</p>
          </div>
          <button class="icon-btn" type="button" @click="$emit('close')">×</button>
        </div>

        <label class="mt-5 block text-sm font-semibold text-slate-700 dark:text-slate-200" for="invite-email">{{ t('collaboratorEmail') }}</label>
        <input id="invite-email" v-model="email" class="input-field mt-2" type="email" autocomplete="email" required placeholder="name@example.com" />

        <div v-if="errorMessage" class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {{ errorMessage }}
        </div>

        <div class="mt-5 flex justify-end gap-2">
          <button class="btn-secondary" type="button" @click="$emit('close')">{{ t('cancel') }}</button>
          <button class="btn-primary" type="submit" :disabled="loading || !projectId">{{ loading ? t('loading') : t('invite') }}</button>
        </div>
      </form>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{
  open: boolean
  projectId: string | null
}>()

const emit = defineEmits<{
  close: []
  invited: []
}>()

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
    console.error('[CollabNote share modal] Invite failed:', error)
    errorMessage.value = error instanceof Error ? error.message : 'Invite failed.'
  } finally {
    loading.value = false
  }
}
</script>
