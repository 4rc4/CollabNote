<template>
  <div class="mx-auto w-full max-w-md modern-card p-6">
    <div class="mb-6 text-center">
      <NuxtLink to="/" class="mx-auto mb-4 flex h-12 w-12 items-center justify-center brand-mark text-lg font-bold">
        C
      </NuxtLink>
      <h1 class="text-2xl font-black tracking-tight text-slate-950 dark:text-white">
        {{ mode === 'login' ? t('signIn') : t('createAccount') }}
      </h1>
    </div>

    <form class="space-y-4" @submit.prevent="submit">
      <div v-if="mode === 'register'">
        <label class="mb-1 block text-sm font-bold text-slate-700 dark:text-slate-200" for="display-name">{{ t('displayName') }}</label>
        <input id="display-name" v-model="displayName" class="input-field" type="text" autocomplete="name" required />
      </div>

      <div>
        <label class="mb-1 block text-sm font-bold text-slate-700 dark:text-slate-200" for="email">{{ t('email') }}</label>
        <input id="email" v-model="email" class="input-field" type="email" autocomplete="email" required />
      </div>

      <div>
        <label class="mb-1 block text-sm font-bold text-slate-700 dark:text-slate-200" for="password">{{ t('password') }}</label>
        <input id="password" v-model="password" class="input-field" type="password" autocomplete="current-password" required />
      </div>

      <p v-if="message" class="rounded-xl bg-blue-50 px-3 py-2 text-sm text-blue-700 dark:bg-blue-950/50 dark:text-blue-200">{{ message }}</p>
      <p v-if="errorMessage" class="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-200">{{ errorMessage }}</p>

      <button class="btn-primary w-full" type="submit" :disabled="loading">
        {{ loading ? t('loading') : mode === 'login' ? t('signIn') : t('register') }}
      </button>
    </form>

    <div class="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
      <template v-if="mode === 'login'">
        {{ t('noAccount') }}
        <NuxtLink class="font-bold text-slate-950 hover:underline dark:text-white" to="/register">{{ t('createAccount') }}</NuxtLink>
      </template>
      <template v-else>
        {{ t('alreadyHaveAccount') }}
        <NuxtLink class="font-bold text-slate-950 hover:underline dark:text-white" to="/login">{{ t('signIn') }}</NuxtLink>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  mode: 'login' | 'register'
}>()

const { t } = useLocale()
const { login, register, loading } = useAuth()
const email = ref('')
const password = ref('')
const displayName = ref('')
const errorMessage = ref<string | null>(null)
const message = ref<string | null>(null)

const submit = async () => {
  errorMessage.value = null
  message.value = null

  try {
    if (props.mode === 'login') {
      await login(email.value, password.value)
      await navigateTo('/app')
      return
    }

    const result = await register(email.value, password.value, displayName.value)
    if (result.requiresEmailConfirmation) {
      message.value = t('emailConfirmation')
      return
    }

    await navigateTo('/app')
  } catch (error) {
    console.error('[CollabNote auth form] Submit failed:', error)
    errorMessage.value = props.mode === 'login' ? t('invalidCredentials') : t('registerFailed')
  }
}
</script>
