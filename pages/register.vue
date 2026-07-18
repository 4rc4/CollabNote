<template>
  <main class="grid min-h-screen gap-6 p-4 lg:grid-cols-[minmax(420px,0.9fr)_minmax(520px,1.1fr)]">
    <section class="flex items-center justify-center px-2 py-8 sm:px-8 lg:py-12">
      <AuthCard mode="register" />
    </section>
    <AuthAside />
  </main>
</template>

<script setup lang="ts">
const { getCurrentUser } = useAuth()

onMounted(async () => {
  const currentUser = await getCurrentUser()
  if (currentUser) await navigateTo('/app')
})
</script>
