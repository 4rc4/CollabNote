<template>
  <div class="min-h-screen">
    <AppHeader />
    <main class="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
      <section class="animate-page-in text-center">
        <div class="mx-auto mb-6 inline-flex rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-200">
          Supabase · Nuxt · TipTap · Yjs
        </div>
        <h1 class="mx-auto max-w-4xl text-4xl font-black tracking-tight text-slate-950 dark:text-white sm:text-6xl">
          {{ t('heroTitle') }}
        </h1>
        <p class="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-500 dark:text-slate-400">{{ t('heroSubtitle') }}</p>
        <div class="mt-8 flex flex-wrap justify-center gap-3">
          <NuxtLink class="btn-primary" to="/register">{{ t('getStarted') }}</NuxtLink>
          <NuxtLink class="btn-secondary" to="/login">{{ t('signIn') }}</NuxtLink>
        </div>
      </section>

      <section class="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article v-for="feature in features" :key="feature.title" class="modern-card p-6 transition hover:-translate-y-1 hover:shadow-2xl">
          <div class="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-200">✦</div>
          <h2 class="text-lg font-bold text-slate-950 dark:text-white">{{ feature.title }}</h2>
          <p class="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{{ feature.description }}</p>
        </article>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
const { t } = useLocale()
const features = computed(() => [
  { title: t('featureRealtime'), description: t('featureRealtimeDesc') },
  { title: t('featureCursors'), description: t('featureCursorsDesc') },
  { title: t('featureAutosave'), description: t('featureAutosaveDesc') },
  { title: t('featureMarkdown'), description: t('featureMarkdownDesc') },
  { title: t('featureAuth'), description: t('featureAuthDesc') },
  { title: t('featureFreeTier'), description: t('featureFreeTierDesc') }
])
</script>
