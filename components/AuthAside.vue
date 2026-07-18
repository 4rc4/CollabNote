<template>
  <aside class="relative hidden min-h-[calc(100vh-32px)] overflow-hidden rounded-[34px] border p-10 lg:flex lg:flex-col lg:justify-between" :style="panelStyle">
    <div class="pointer-events-none absolute -right-24 -top-20 h-80 w-80 rounded-full bg-violet-300/30 blur-3xl" />
    <div class="pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-emerald-300/30 blur-3xl" />

    <div class="relative">
      <span class="soft-badge"><AppIcon name="sparkles" :size="14" /> {{ t('quietWorkspace') }}</span>
      <h2 class="mt-6 max-w-lg text-4xl font-semibold leading-[1.1] tracking-[-0.05em] xl:text-5xl">{{ t('authAsideTitle') }}</h2>
      <p class="mt-5 max-w-md text-sm leading-7" style="color: var(--ink-soft)">{{ t('authAsideSubtitle') }}</p>
    </div>

    <div class="relative mx-auto my-10 w-full max-w-md animate-float">
      <div class="modern-card overflow-hidden p-2.5">
        <div class="rounded-[20px] border p-5" style="border-color: var(--line); background: var(--surface-solid)">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span class="flex h-9 w-9 items-center justify-center rounded-xl" style="background: var(--brand-soft); color: var(--brand-strong)"><AppIcon name="document" :size="18" /></span>
              <div>
                <p class="text-xs font-bold">{{ t('previewDocument') }}</p>
                <p class="mt-0.5 text-[9px]" style="color: var(--ink-soft)">{{ t('updatedNow') }}</p>
              </div>
            </div>
            <span class="soft-badge px-2 py-1 text-[9px]"><AppIcon name="check" :size="10" /> {{ t('saved') }}</span>
          </div>
          <div class="mt-7 space-y-3">
            <span class="block h-4 w-3/4 rounded-full" style="background: var(--ink); opacity: .88" />
            <span class="block h-2 w-full rounded-full" style="background: var(--line-strong)" />
            <span class="block h-2 w-5/6 rounded-full" style="background: var(--line-strong)" />
            <span class="block h-2 w-2/3 rounded-full" style="background: var(--line-strong)" />
          </div>
          <div class="mt-8 grid grid-cols-2 gap-3">
            <div class="rounded-xl p-3" style="background: var(--brand-soft)"><div class="h-2 w-14 rounded-full bg-emerald-800/25 dark:bg-emerald-100/25" /><div class="mt-2 h-2 w-20 rounded-full bg-emerald-800/10 dark:bg-emerald-100/10" /></div>
            <div class="rounded-xl p-3" style="background: var(--accent-soft)"><div class="h-2 w-12 rounded-full bg-violet-800/25 dark:bg-violet-100/25" /><div class="mt-2 h-2 w-16 rounded-full bg-violet-800/10 dark:bg-violet-100/10" /></div>
          </div>
        </div>
      </div>
    </div>

    <div class="relative grid grid-cols-3 gap-3">
      <div v-for="item in items" :key="item.label" class="rounded-2xl border p-3" style="border-color: var(--line); background: color-mix(in srgb, var(--surface-solid) 58%, transparent)">
        <AppIcon :name="item.icon" :size="16" style="color: var(--brand)" />
        <p class="mt-2 text-[11px] font-semibold">{{ item.label }}</p>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
const { t } = useLocale()
const panelStyle = {
  borderColor: 'var(--line)',
  background: 'linear-gradient(145deg, color-mix(in srgb, var(--brand-soft) 72%, var(--surface-solid)), color-mix(in srgb, var(--accent-soft) 42%, var(--surface-solid)))',
  boxShadow: 'var(--shadow-sm)'
}
const items = computed(() => [
  { icon: 'local', label: t('localFirst') },
  { icon: 'bolt', label: t('instantStart') },
  { icon: 'shield', label: t('privateByDefault') }
])
</script>
