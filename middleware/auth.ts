export default defineNuxtRouteMiddleware(async () => {
  if (process.server) {
    return
  }

  const { getCurrentUser, ensureProfile } = useAuth()
  const currentUser = await getCurrentUser()

  if (!currentUser) {
    return navigateTo('/login')
  }

  await ensureProfile()
})
