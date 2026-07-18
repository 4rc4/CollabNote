import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { hasValidSupabaseConfig } from '~/utils/backend'

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  const supabaseUrl = String(config.public.supabaseUrl || '').trim()
  const supabaseAnonKey = String(config.public.supabaseAnonKey || '').trim()
  const cloudConfigured = hasValidSupabaseConfig(supabaseUrl, supabaseAnonKey)
  let supabase: SupabaseClient | null = null

  if (!cloudConfigured) {
    console.info('[CollabNote] Cloud mode is not configured. Local guest mode is available.')
  } else {
    try {
      supabase = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      })
    } catch (error) {
      console.warn('[CollabNote] Cloud client could not be initialized. Falling back to local guest mode.', error)
    }
  }

  return {
    provide: {
      supabase,
      supabaseReady: Boolean(supabase)
    }
  }
})
