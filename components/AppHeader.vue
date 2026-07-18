<template>
  <header class="sticky top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-4">
    <nav class="mx-auto flex max-w-7xl items-center justify-between rounded-[22px] border px-3 py-2.5 shadow-sm backdrop-blur-2xl sm:px-4" :style="navStyle">
      <NuxtLink to="/" class="group flex items-center gap-3 rounded-xl" aria-label="CollabNote home">
        <AppLogo />
        <span class="text-[15px] font-bold tracking-[-0.02em]" style="color: var(--ink)">CollabNote</span>
      </NuxtLink>

      <div class="flex items-center gap-1.5 sm:gap-2">
        <button class="icon-btn" type="button" :title="t('theme')" :aria-label="t('theme')" @click="toggleTheme">
          <AppIcon :name="theme === 'dark' ? 'sun' : 'moon'" :size="17" />
        </button>
        <button class="icon-btn text-[11px] font-bold" type="button" :title="t('language')" :aria-label="t('language')" @click="toggleLocale">
          {{ locale.toUpperCase() }}
        </button>
        <NuxtLink class="btn-ghost hidden sm:inline-flex" to="/login">{{ t('signIn') }}</NuxtLink>
        <button class="btn-primary min-h-10 rounded-xl px-3.5 py-2 sm:px-4" type="button" :disabled="guestLoading" @click="handleGuest">
          <AppIcon name="guest" :size="16" />
          <span class="hidden sm:inline">{{ t('guestCta') }}</span>
          <span class="sm:hidden">{{ t('tryNow') }}</span>
        </button>
      </div>
    </nav>
  </header>
</template>

<script setup lang="ts">
const { t, locale, toggleLocale } = useLocale()
const { theme, toggleTheme } = useTheme()
const { continueAsGuest } = useAuth()
const guestLoading = ref(false)
const navStyle = {
  borderColor: 'var(--line)',
  background: 'color-mix(in srgb, var(--surface-solid) 76%, transparent)'
}

const handleGuest = async () => {
  guestLoading.value = true
  try {
    await continueAsGuest()
    await navigateTo('/app')
  } finally {
    guestLoading.value = false
  }
}
</script>
