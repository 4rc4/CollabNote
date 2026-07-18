<template>
  <div class="relative min-h-screen overflow-hidden pb-10">
    <div class="pointer-events-none absolute left-[-9rem] top-36 h-80 w-80 rounded-full bg-emerald-200/25 blur-3xl dark:bg-emerald-900/20" />
    <div class="pointer-events-none absolute right-[-8rem] top-20 h-96 w-96 rounded-full bg-violet-200/30 blur-3xl dark:bg-violet-900/20" />
    <AppHeader />

    <main>
      <section class="mx-auto grid min-h-[calc(100vh-92px)] max-w-7xl items-center gap-12 px-5 py-16 lg:grid-cols-[0.92fr_1.08fr] lg:px-8 lg:py-20">
        <div class="relative z-10 animate-page-in">
          <div class="soft-badge mb-6">
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-soft-pulse" />
            {{ t('heroEyebrow') }}
          </div>

          <h1 class="max-w-2xl text-5xl font-semibold leading-[1.02] tracking-[-0.055em] sm:text-6xl lg:text-[4.65rem]">
            {{ t('heroTitle') }}
            <span class="block bg-gradient-to-r from-[#547663] via-[#6d8d79] to-[#7467d8] bg-clip-text text-transparent dark:from-[#9fc1ab] dark:to-[#aaa1f3]">
              {{ t('heroTitleAccent') }}
            </span>
          </h1>

          <p class="mt-7 max-w-xl text-lg leading-8" style="color: var(--ink-soft)">
            {{ t('heroSubtitle') }}
          </p>

          <div class="mt-8 flex flex-col gap-3 sm:flex-row">
            <button class="btn-primary px-6" type="button" :disabled="guestLoading" @click="handleGuest">
              <AppIcon name="guest" :size="18" />
              {{ guestLoading ? t('loading') : t('guestCta') }}
              <AppIcon name="arrow-right" :size="17" />
            </button>
            <NuxtLink class="btn-secondary px-6" to="/login">
              {{ t('signIn') }}
            </NuxtLink>
          </div>

          <div class="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium" style="color: var(--ink-soft)">
            <span v-for="promise in promises" :key="promise" class="inline-flex items-center gap-1.5">
              <AppIcon name="check" :size="14" class="text-emerald-600 dark:text-emerald-300" />
              {{ promise }}
            </span>
          </div>
        </div>

        <div class="relative mx-auto w-full max-w-[720px] animate-rise lg:ml-auto" style="--delay: 120ms">
          <div class="pointer-events-none absolute -inset-8 rounded-[48px] bg-gradient-to-br from-emerald-200/30 via-white/10 to-violet-200/30 blur-2xl dark:from-emerald-800/20 dark:to-violet-800/20" />

          <div class="animate-float relative overflow-hidden rounded-[30px] border p-2.5" :style="previewFrameStyle">
            <div class="overflow-hidden rounded-[22px] border" :style="previewInnerStyle">
              <div class="flex items-center justify-between border-b px-4 py-3" style="border-color: var(--line)">
                <div class="flex gap-1.5">
                  <span class="h-2.5 w-2.5 rounded-full bg-[#efaaa2]" />
                  <span class="h-2.5 w-2.5 rounded-full bg-[#edcf86]" />
                  <span class="h-2.5 w-2.5 rounded-full bg-[#9dceb0]" />
                </div>
                <div class="rounded-full px-3 py-1 text-[10px] font-semibold" style="background: var(--brand-soft); color: var(--brand-strong)">
                  {{ t('liveWorkspace') }}
                </div>
                <div class="w-10" />
              </div>

              <div class="grid min-h-[440px] grid-cols-[148px_1fr] sm:grid-cols-[190px_1fr]">
                <aside class="border-r p-3 sm:p-4" style="border-color: var(--line); background: var(--surface-subtle)">
                  <div class="mb-5 flex items-center gap-2">
                    <AppLogo class="scale-75" />
                    <span class="hidden text-xs font-bold sm:inline">CollabNote</span>
                  </div>
                  <p class="mb-2 text-[9px] font-bold uppercase tracking-[0.18em]" style="color: var(--ink-soft)">{{ t('projects') }}</p>
                  <div class="rounded-xl p-2.5" style="background: var(--brand-soft)">
                    <div class="flex items-center gap-2 text-[11px] font-semibold">
                      <AppIcon name="folder" :size="13" />
                      {{ t('previewProject') }}
                    </div>
                  </div>
                  <div class="mt-2 space-y-1 pl-2">
                    <div class="flex items-center gap-2 rounded-lg bg-white/80 p-2 text-[10px] shadow-sm dark:bg-white/5">
                      <AppIcon name="document" :size="12" />
                      {{ t('previewDocument') }}
                    </div>
                    <div class="flex items-center gap-2 p-2 text-[10px]" style="color: var(--ink-soft)">
                      <AppIcon name="document" :size="12" />
                      {{ t('previewIdeas') }}
                    </div>
                  </div>

                  <div class="mt-8 hidden rounded-xl border p-2.5 sm:block" style="border-color: var(--line)">
                    <div class="flex -space-x-1.5">
                      <span class="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#7d9f8a] text-[8px] font-bold text-white dark:border-[#1a241f]">A</span>
                      <span class="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#8c7fe2] text-[8px] font-bold text-white dark:border-[#1a241f]">M</span>
                      <span class="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#d18d75] text-[8px] font-bold text-white dark:border-[#1a241f]">E</span>
                    </div>
                    <p class="mt-2 text-[9px] leading-4" style="color: var(--ink-soft)">{{ t('previewTogether') }}</p>
                  </div>
                </aside>

                <div class="relative px-5 py-7 sm:px-9 sm:py-9">
                  <div class="mb-6 flex items-center justify-between">
                    <span class="soft-badge px-2.5 py-1 text-[9px]">
                      <AppIcon name="check" :size="10" />
                      {{ t('saved') }}
                    </span>
                    <div class="flex -space-x-2">
                      <span class="h-7 w-7 rounded-full border-2 border-white bg-[#7d9f8a] dark:border-[#1a241f]" />
                      <span class="h-7 w-7 rounded-full border-2 border-white bg-[#8c7fe2] dark:border-[#1a241f]" />
                    </div>
                  </div>
                  <p class="text-[10px] font-bold uppercase tracking-[0.18em]" style="color: var(--brand)">{{ t('previewKicker') }}</p>
                  <h2 class="mt-3 text-2xl font-semibold tracking-[-0.04em] sm:text-3xl">{{ t('previewHeading') }}</h2>
                  <p class="mt-4 max-w-md text-xs leading-6 sm:text-sm" style="color: var(--ink-soft)">{{ t('previewBody') }}</p>

                  <div class="mt-7 space-y-3">
                    <div v-for="(item, index) in previewItems" :key="item" class="flex items-center gap-3 rounded-xl border p-3" style="border-color: var(--line); background: var(--surface-subtle)">
                      <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold" :style="index === 0 ? checkedStyle : uncheckedStyle">
                        <AppIcon v-if="index === 0" name="check" :size="12" />
                      </span>
                      <span class="text-[11px] font-medium sm:text-xs">{{ item }}</span>
                    </div>
                  </div>

                  <div class="absolute bottom-[96px] right-4 hidden items-center gap-2 rounded-full border bg-white px-2 py-1 text-[9px] font-bold text-slate-700 shadow-lg sm:flex dark:bg-[#202b25] dark:text-slate-100" style="border-color: var(--line)">
                    <span class="h-4 w-4 rounded-full bg-[#8c7fe2]" />
                    Merve
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="absolute -bottom-6 -left-3 hidden items-center gap-3 rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-xl sm:flex" :style="floatingCardStyle">
            <span class="flex h-9 w-9 items-center justify-center rounded-xl" style="background: var(--accent-soft); color: var(--accent)">
              <AppIcon name="bolt" :size="18" />
            </span>
            <div>
              <p class="text-xs font-bold">{{ t('instantStart') }}</p>
              <p class="mt-0.5 text-[10px]" style="color: var(--ink-soft)">{{ t('instantStartDesc') }}</p>
            </div>
          </div>
        </div>
      </section>

      <section class="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <div class="mx-auto max-w-2xl text-center animate-rise">
          <div class="soft-badge-accent">{{ t('featuresEyebrow') }}</div>
          <h2 class="mt-5 text-3xl font-semibold tracking-[-0.045em] sm:text-5xl">{{ t('featuresTitle') }}</h2>
          <p class="mt-4 text-base leading-7" style="color: var(--ink-soft)">{{ t('featuresSubtitle') }}</p>
        </div>

        <div class="stagger-children mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <article v-for="feature in features" :key="feature.title" class="modern-card modern-card-interactive group min-h-56 p-6 sm:p-7">
            <span class="flex h-11 w-11 items-center justify-center rounded-2xl transition duration-300 group-hover:scale-110" :style="feature.style">
              <AppIcon :name="feature.icon" :size="21" />
            </span>
            <h3 class="mt-7 text-lg font-semibold tracking-[-0.02em]">{{ feature.title }}</h3>
            <p class="mt-2 text-sm leading-6" style="color: var(--ink-soft)">{{ feature.description }}</p>
          </article>
        </div>
      </section>

      <section class="mx-auto max-w-7xl px-5 py-14 lg:px-8">
        <div class="relative overflow-hidden rounded-[36px] border px-6 py-12 sm:px-12 lg:flex lg:items-center lg:justify-between lg:px-16 lg:py-16" :style="ctaStyle">
          <div class="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-300/25 blur-3xl" />
          <div class="relative max-w-2xl">
            <div class="soft-badge"><AppIcon name="local" :size="14" /> {{ t('localFirst') }}</div>
            <h2 class="mt-5 text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">{{ t('ctaTitle') }}</h2>
            <p class="mt-4 max-w-xl text-sm leading-7 sm:text-base" style="color: var(--ink-soft)">{{ t('ctaSubtitle') }}</p>
          </div>
          <button class="btn-primary relative mt-8 whitespace-nowrap px-6 lg:mt-0" type="button" :disabled="guestLoading" @click="handleGuest">
            {{ t('openWorkspace') }}
            <AppIcon name="arrow-right" :size="17" />
          </button>
        </div>
      </section>
    </main>

    <footer class="mx-auto flex max-w-7xl flex-col gap-4 px-5 pb-4 pt-16 text-sm sm:flex-row sm:items-center sm:justify-between lg:px-8" style="color: var(--ink-soft)">
      <div class="flex items-center gap-2.5"><AppLogo class="scale-75" /><span class="font-semibold" style="color: var(--ink)">CollabNote</span></div>
      <p>{{ t('footerText') }}</p>
    </footer>
  </div>
</template>

<script setup lang="ts">
const { t } = useLocale()
const { continueAsGuest } = useAuth()
const guestLoading = ref(false)

const handleGuest = async () => {
  guestLoading.value = true
  try {
    await continueAsGuest()
    await navigateTo('/app')
  } finally {
    guestLoading.value = false
  }
}

const promises = computed(() => [t('noSetup'), t('dataStaysLocal'), t('cloudOptional')])
const previewItems = computed(() => [t('previewTaskOne'), t('previewTaskTwo'), t('previewTaskThree')])
const features = computed(() => [
  { icon: 'local', title: t('featureLocal'), description: t('featureLocalDesc'), style: 'background: var(--brand-soft); color: var(--brand-strong)' },
  { icon: 'edit', title: t('featureEditor'), description: t('featureEditorDesc'), style: 'background: var(--accent-soft); color: var(--accent)' },
  { icon: 'layers', title: t('featureWorkspace'), description: t('featureWorkspaceDesc'), style: 'background: #fff0dc; color: #a26a34' },
  { icon: 'users', title: t('featureRealtime'), description: t('featureRealtimeDesc'), style: 'background: #e7f1ff; color: #4f75a8' },
  { icon: 'upload', title: t('featureFreeTier'), description: t('featureFreeTierDesc'), style: 'background: #f9e7ec; color: #a65c72' },
  { icon: 'shield', title: t('featureCloud'), description: t('featureCloudDesc'), style: 'background: #e7f4ef; color: #477a64' }
])

const previewFrameStyle = {
  borderColor: 'var(--line)',
  background: 'color-mix(in srgb, var(--surface-solid) 70%, transparent)',
  boxShadow: 'var(--shadow-lg)',
  backdropFilter: 'blur(24px)'
}
const previewInnerStyle = { borderColor: 'var(--line)', background: 'var(--surface-solid)' }
const floatingCardStyle = { borderColor: 'var(--line)', background: 'color-mix(in srgb, var(--surface-solid) 88%, transparent)' }
const checkedStyle = { background: 'var(--brand)', color: 'white' }
const uncheckedStyle = { border: '1px solid var(--line-strong)', background: 'var(--surface-solid)' }
const ctaStyle = {
  borderColor: 'var(--line)',
  background: 'linear-gradient(135deg, color-mix(in srgb, var(--brand-soft) 68%, var(--surface-solid)), color-mix(in srgb, var(--accent-soft) 42%, var(--surface-solid)))',
  boxShadow: 'var(--shadow-sm)'
}
</script>
