<template>
  <header class="sticky top-0 z-40 border-b border-slate-200/70 bg-white/75 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/70">
    <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
      <NuxtLink to="/" class="group flex items-center gap-3 font-bold text-slate-950 dark:text-white">
        <span class="brand-mark">C</span>
        <span>{{ t('appName') }}</span>
      </NuxtLink>
      <div class="flex items-center gap-2">
        <button class="icon-btn" type="button" @click="toggleTheme">{{ theme === 'dark' ? '☀' : '☾' }}</button>
        <button class="icon-btn text-xs font-bold" type="button" @click="toggleLocale">{{ locale.toUpperCase() }}</button>
        <NuxtLink class="btn-secondary hidden sm:inline-flex" to="/login">{{ t('signIn') }}</NuxtLink>
        <NuxtLink class="btn-primary" to="/register">{{ t('getStarted') }}</NuxtLink>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
const { t, locale, toggleLocale } = useLocale()
const { theme, toggleTheme } = useTheme()
</script>
