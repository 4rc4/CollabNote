import type { User } from '@supabase/supabase-js'
import type { Profile } from '~/types/database'

let authListenerRegistered = false
let guestSessionWatcherRegistered = false

function getSupabaseOrNull() {
  const { $supabase, $supabaseReady } = useNuxtApp()
  if (!$supabaseReady || !$supabase) {
    return null
  }
  return $supabase
}

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback
}

export function useAuth() {
  const user = useState<User | null>('collabnote-user', () => null)
  const profile = useState<Profile | null>('collabnote-profile', () => null)
  const loading = useState<boolean>('collabnote-auth-loading', () => false)
  const initialized = useState<boolean>('collabnote-auth-initialized', () => false)
  const authError = useState<string | null>('collabnote-auth-error', () => null)
  const { generateUserColor } = useUserColor()
  const localWorkspace = useLocalWorkspace()

  const applyGuestIdentity = () => {
    const guestUser = localWorkspace.getGuestUser()
    if (!guestUser) return null
    user.value = guestUser
    profile.value = localWorkspace.getGuestProfile()
    initialized.value = true
    authError.value = null
    return guestUser
  }

  const getCurrentUser = async () => {
    localWorkspace.restoreGuestSession()
    const guestUser = applyGuestIdentity()
    if (guestUser) return guestUser

    const supabase = getSupabaseOrNull()
    if (!supabase) {
      user.value = null
      profile.value = null
      initialized.value = true
      authError.value = null
      return null
    }

    try {
      const { data, error } = await supabase.auth.getUser()
      if (error) throw error

      user.value = data.user || null
      initialized.value = true
      authError.value = null
      return user.value
    } catch (error) {
      const message = getErrorMessage(error, 'Cloud authentication is temporarily unavailable.')
      console.warn('[CollabNote auth] Could not get current user:', message)
      user.value = null
      profile.value = null
      initialized.value = true
      authError.value = message
      return null
    }
  }

  const fetchProfile = async () => {
    if (localWorkspace.isGuest.value) {
      profile.value = localWorkspace.getGuestProfile()
      return profile.value
    }

    const supabase = getSupabaseOrNull()
    const currentUser = user.value || (await getCurrentUser())

    if (!supabase || !currentUser) {
      profile.value = null
      return null
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .maybeSingle()

      if (error) throw error
      profile.value = data || null
      return profile.value
    } catch (error) {
      console.warn('[CollabNote auth] Could not fetch profile:', getErrorMessage(error, 'Profile request failed.'))
      profile.value = null
      return null
    }
  }

  const ensureProfile = async (displayName?: string | null) => {
    if (localWorkspace.isGuest.value) {
      if (displayName?.trim()) {
        localWorkspace.updateGuestDisplayName(displayName)
        user.value = localWorkspace.getGuestUser()
      }
      profile.value = localWorkspace.getGuestProfile()
      return profile.value
    }

    const supabase = getSupabaseOrNull()
    const currentUser = user.value || (await getCurrentUser())

    if (!supabase || !currentUser) {
      return null
    }

    const existingProfile = await fetchProfile()
    if (existingProfile) {
      return existingProfile
    }

    const email = currentUser.email || null
    const fallbackName = email ? email.split('@')[0] : 'User'
    const metadataName = typeof currentUser.user_metadata?.display_name === 'string'
      ? currentUser.user_metadata.display_name
      : null
    const nextProfile = {
      id: currentUser.id,
      email,
      display_name: displayName?.trim() || metadataName || fallbackName,
      color: generateUserColor(currentUser.id)
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .upsert(nextProfile, { onConflict: 'id' })
        .select('*')
        .single()

      if (error) throw error
      profile.value = data
      return data
    } catch (error) {
      console.warn('[CollabNote auth] Could not ensure profile:', getErrorMessage(error, 'Profile save failed.'))
      return null
    }
  }

  const continueAsGuest = async (displayName?: string) => {
    loading.value = true
    authError.value = null

    try {
      localWorkspace.continueAsGuest(displayName)
      const guestUser = applyGuestIdentity()
      if (!guestUser) throw new Error('Could not start the guest session.')
      return guestUser
    } catch (error) {
      authError.value = getErrorMessage(error, 'Could not start guest access.')
      throw error
    } finally {
      loading.value = false
    }
  }

  const login = async (email: string, password: string) => {
    const supabase = getSupabaseOrNull()
    if (!supabase) {
      throw new Error('Online sign-in is unavailable. Continue as a guest to use a local workspace.')
    }

    loading.value = true
    authError.value = null

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      })

      if (error) {
        throw error
      }

      localWorkspace.clearGuestSession()
      user.value = data.user || null
      await ensureProfile()
      initialized.value = true
      return user.value
    } catch (error) {
      authError.value = getErrorMessage(error, 'Sign-in failed.')
      throw error
    } finally {
      loading.value = false
    }
  }

  const register = async (email: string, password: string, displayName: string) => {
    const supabase = getSupabaseOrNull()
    if (!supabase) {
      throw new Error('Online registration is unavailable. Continue as a guest to use a local workspace.')
    }

    loading.value = true
    authError.value = null

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: displayName.trim()
          }
        }
      })

      if (error) {
        throw error
      }

      localWorkspace.clearGuestSession()
      user.value = data.user || null

      if (data.session) {
        await ensureProfile(displayName)
      }

      initialized.value = true
      return {
        user: user.value,
        session: data.session,
        requiresEmailConfirmation: !data.session
      }
    } catch (error) {
      authError.value = getErrorMessage(error, 'Registration failed.')
      throw error
    } finally {
      loading.value = false
    }
  }

  const logout = async () => {
    loading.value = true
    const supabase = getSupabaseOrNull()

    try {
      if (supabase) {
        const { error } = await supabase.auth.signOut()
        if (error) console.warn('[CollabNote auth] Remote sign-out failed:', error.message)
      }
    } catch (error) {
      console.warn('[CollabNote auth] Remote sign-out failed:', getErrorMessage(error, 'Sign-out request failed.'))
    } finally {
      localWorkspace.clearGuestSession()
      user.value = null
      profile.value = null
      initialized.value = true
      authError.value = null
      loading.value = false
    }

    await navigateTo('/login')
  }

  if (import.meta.client && !authListenerRegistered) {
    const supabase = getSupabaseOrNull()
    if (supabase) {
      supabase.auth.onAuthStateChange((_event, session) => {
        if (localWorkspace.getGuestUser()) {
          applyGuestIdentity()
          return
        }

        user.value = session?.user || null
        if (!session?.user) {
          profile.value = null
        }
        initialized.value = true
      })
      authListenerRegistered = true
    }
  }

  if (import.meta.client && !guestSessionWatcherRegistered) {
    watch(localWorkspace.guestSession, (session) => {
      if (session) {
        applyGuestIdentity()
        return
      }

      const wasGuest = user.value?.is_anonymous === true || user.value?.user_metadata?.is_guest === true
      if (!wasGuest) return
      user.value = null
      profile.value = null
      initialized.value = true
      if (window.location.pathname.startsWith('/app')) void navigateTo('/login')
    })
    guestSessionWatcherRegistered = true
  }

  return {
    user,
    profile,
    loading,
    initialized,
    authError,
    isGuest: localWorkspace.isGuest,
    isLocalMode: localWorkspace.isLocalMode,
    backendMode: localWorkspace.backendMode,
    continueAsGuest,
    login,
    register,
    logout,
    fetchProfile,
    ensureProfile,
    getCurrentUser
  }
}
