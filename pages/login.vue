<template>
  <main class="flex min-h-screen items-center justify-center px-4 py-12">
    <AuthCard mode="login" />
  </main>
</template>

<script setup lang="ts">
const { getCurrentUser } = useAuth()

onMounted(async () => {
  const currentUser = await getCurrentUser()
  if (currentUser) {
    await navigateTo('/app')
  }
})
</script>
