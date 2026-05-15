<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <ToastHost />
</template>

<script setup lang="ts">
const { theme } = useTheme()

watch(theme, (mode) => {
  if (process.client) document.documentElement.classList.toggle('dark', mode === 'dark')
}, { immediate: true })
</script>
