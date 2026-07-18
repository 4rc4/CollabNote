<template>
  <div class="w-full max-w-[470px] animate-page-in">
    <NuxtLink to="/" class="mb-8 inline-flex items-center gap-3 rounded-xl">
      <AppLogo />
      <span class="text-base font-bold tracking-[-0.02em]">CollabNote</span>
    </NuxtLink>

    <div class="modern-card p-6 sm:p-8">
      <div class="mb-7">
        <div class="mb-4 flex items-center justify-between gap-3">
          <span class="soft-badge" :class="cloudAvailable ? '' : 'soft-badge-accent'">
            <AppIcon :name="cloudAvailable ? 'cloud' : 'local'" :size="14" />
            {{ cloudAvailable ? t('cloudAvailable') : t('localModeReady') }}
          </span>
          <div class="flex gap-1.5">
            <button class="icon-btn h-9 w-9" type="button" :title="t('theme')" @click="toggleTheme">
              <AppIcon :name="theme === 'dark' ? 'sun' : 'moon'" :size="15" />
            </button>
            <button class="icon-btn h-9 w-9 text-[10px] font-bold" type="button" :title="t('language')" @click="toggleLocale">
              {{ locale.toUpperCase() }}
            </button>
          </div>
        </div>
        <h1 class="text-3xl font-semibold tracking-[-0.045em]">
          {{ mode === 'login' ? t('welcomeBack') : t('createAccount') }}
        </h1>
        <p class="mt-2 text-sm leading-6" style="color: var(--ink-soft)">
          {{ mode === 'login' ? t('loginSubtitle') : t('registerSubtitle') }}
        </p>
      </div>

      <button class="btn-primary w-full" type="button" :disabled="loading" @click="handleGuest">
        <AppIcon name="guest" :size="18" />
        {{ loading && guestSubmitting ? t('loading') : t('continueAsGuest') }}
        <AppIcon name="arrow-right" :size="17" class="ml-auto" />
      </button>
      <p class="mt-2.5 text-center text-xs leading-5" style="color: var(--ink-soft)">{{ t('guestPrivacyNote') }}</p>

      <div class="my-6 flex items-center gap-3">
        <span class="h-px flex-1" style="background: var(--line)" />
        <span class="text-[11px] font-semibold uppercase tracking-[0.14em]" style="color: var(--ink-soft)">{{ t('orWithEmail') }}</span>
        <span class="h-px flex-1" style="background: var(--line)" />
      </div>

      <div v-if="!cloudAvailable" class="mb-5 flex gap-3 rounded-2xl border p-3.5" style="border-color: var(--line); background: var(--surface-subtle)">
        <span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style="background: var(--accent-soft); color: var(--accent)">
          <AppIcon name="local" :size="16" />
        </span>
        <p class="text-xs leading-5" style="color: var(--ink-soft)">{{ t('cloudUnavailableHelp') }}</p>
      </div>

      <form class="space-y-4" @submit.prevent="submit">
        <div v-if="mode === 'register'">
          <label class="mb-1.5 block text-sm font-semibold" for="display-name">{{ t('displayName') }}</label>
          <input id="display-name" v-model="displayName" class="input-field" type="text" autocomplete="name" :disabled="!cloudAvailable" required :placeholder="t('displayNamePlaceholder')" />
        </div>

        <div>
          <label class="mb-1.5 block text-sm font-semibold" for="email">{{ t('email') }}</label>
          <input id="email" v-model="email" class="input-field" type="email" autocomplete="email" :disabled="!cloudAvailable" required placeholder="name@example.com" />
        </div>

        <div>
          <label class="mb-1.5 block text-sm font-semibold" for="password">{{ t('password') }}</label>
          <div class="relative">
            <input
              id="password"
              v-model="password"
              class="input-field pr-14"
              :type="passwordVisible ? 'text' : 'password'"
              :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
              :disabled="!cloudAvailable"
              minlength="6"
              required
              placeholder="••••••••"
            />
            <button class="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-[11px] font-semibold" style="color: var(--ink-soft)" type="button" :disabled="!cloudAvailable" @click="passwordVisible = !passwordVisible">
              {{ passwordVisible ? t('hide') : t('show') }}
            </button>
          </div>
        </div>

        <p v-if="message" class="rounded-2xl px-3.5 py-3 text-sm" style="background: var(--brand-soft); color: var(--brand-strong)">{{ message }}</p>
        <p v-if="errorMessage" class="rounded-2xl bg-red-50 px-3.5 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">{{ errorMessage }}</p>

        <button class="btn-secondary w-full" type="submit" :disabled="loading || !cloudAvailable">
          {{ loading && !guestSubmitting ? t('loading') : mode === 'login' ? t('signIn') : t('register') }}
        </button>
      </form>

      <div class="mt-6 text-center text-sm" style="color: var(--ink-soft)">
        <template v-if="mode === 'login'">
          {{ t('noAccount') }}
          <NuxtLink class="ml-1 font-semibold hover:underline" style="color: var(--ink)" to="/register">{{ t('createAccount') }}</NuxtLink>
        </template>
        <template v-else>
          {{ t('alreadyHaveAccount') }}
          <NuxtLink class="ml-1 font-semibold hover:underline" style="color: var(--ink)" to="/login">{{ t('signIn') }}</NuxtLink>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  mode: 'login' | 'register'
}>()

const { t, locale, toggleLocale } = useLocale()
const { theme, toggleTheme } = useTheme()
const { login, register, continueAsGuest, loading, backendMode } = useAuth()
const email = ref('')
const password = ref('')
const displayName = ref('')
const passwordVisible = ref(false)
const guestSubmitting = ref(false)
const errorMessage = ref<string | null>(null)
const message = ref<string | null>(null)
const cloudAvailable = computed(() => backendMode.value === 'supabase')

const handleGuest = async () => {
  errorMessage.value = null
  guestSubmitting.value = true
  try {
    await continueAsGuest()
    await navigateTo('/app')
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('guestFailed')
  } finally {
    guestSubmitting.value = false
  }
}

const submit = async () => {
  if (!cloudAvailable.value) return
  errorMessage.value = null
  message.value = null
  guestSubmitting.value = false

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
