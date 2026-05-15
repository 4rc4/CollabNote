import type { User } from '@supabase/supabase-js'
import type { Profile } from '~/types/database'

function getSupabaseOrNull() {
  const { $supabase, $supabaseReady } = useNuxtApp()
  if (!$supabaseReady || !$supabase) {
    return null
  }
  return $supabase
}

export function useAuth() {
  const user = useState<User | null>('collabnote-user', () => null)
  const profile = useState<Profile | null>('collabnote-profile', () => null)
  const loading = useState<boolean>('collabnote-auth-loading', () => false)
  const initialized = useState<boolean>('collabnote-auth-initialized', () => false)
  const authError = useState<string | null>('collabnote-auth-error', () => null)
  const { generateUserColor } = useUserColor()

  const getCurrentUser = async () => {
    const supabase = getSupabaseOrNull()
    if (!supabase) {
      user.value = null
      profile.value = null
      initialized.value = true
      authError.value = 'Supabase is not configured.'
      return null
    }

    const { data, error } = await supabase.auth.getUser()
    if (error) {
      console.warn('[CollabNote auth] Could not get current user:', error.message)
      user.value = null
      profile.value = null
      initialized.value = true
      return null
    }

    user.value = data.user || null
    initialized.value = true
    return user.value
  }

  const fetchProfile = async () => {
    const supabase = getSupabaseOrNull()
    const currentUser = user.value || (await getCurrentUser())

    if (!supabase || !currentUser) {
      profile.value = null
      return null
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', currentUser.id)
      .maybeSingle()

    if (error) {
      console.warn('[CollabNote auth] Could not fetch profile:', error.message)
      profile.value = null
      return null
    }

    profile.value = data || null
    return profile.value
  }

  const ensureProfile = async (displayName?: string | null) => {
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
    const nextProfile = {
      id: currentUser.id,
      email,
      display_name: displayName?.trim() || currentUser.user_metadata?.display_name || fallbackName,
      color: generateUserColor(currentUser.id)
    }

    const { data, error } = await supabase
      .from('profiles')
      .upsert(nextProfile, { onConflict: 'id' })
      .select('*')
      .single()

    if (error) {
      console.warn('[CollabNote auth] Could not ensure profile:', error.message)
      return null
    }

    profile.value = data
    return data
  }

  const login = async (email: string, password: string) => {
    const supabase = getSupabaseOrNull()
    if (!supabase) {
      throw new Error('Supabase is not configured.')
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

      user.value = data.user || null
      await ensureProfile()
      initialized.value = true
      return user.value
    } finally {
      loading.value = false
    }
  }

  const register = async (email: string, password: string, displayName: string) => {
    const supabase = getSupabaseOrNull()
    if (!supabase) {
      throw new Error('Supabase is not configured.')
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
    } finally {
      loading.value = false
    }
  }

  const logout = async () => {
    const supabase = getSupabaseOrNull()
    if (supabase) {
      await supabase.auth.signOut()
    }

    user.value = null
    profile.value = null
    initialized.value = true
    await navigateTo('/login')
  }

  if (process.client) {
    const supabase = getSupabaseOrNull()
    if (supabase) {
      supabase.auth.onAuthStateChange((_event, session) => {
        user.value = session?.user || null
        if (!session?.user) {
          profile.value = null
        }
        initialized.value = true
      })
    }
  }

  return {
    user,
    profile,
    loading,
    initialized,
    authError,
    login,
    register,
    logout,
    fetchProfile,
    ensureProfile,
    getCurrentUser
  }
}
