import { createClient } from '@supabase/supabase-js'

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  const supabaseUrl = String(config.public.supabaseUrl || '').trim()
  const supabaseAnonKey = String(config.public.supabaseAnonKey || '').trim()

  const missingEnv = !supabaseUrl || !supabaseAnonKey || supabaseAnonKey === 'your_supabase_anon_or_publishable_key'

  if (missingEnv) {
    console.warn('[CollabNote setup] Missing Supabase environment variables. Add NUXT_PUBLIC_SUPABASE_URL and NUXT_PUBLIC_SUPABASE_ANON_KEY to .env.')
    return { provide: { supabase: null, supabaseReady: false } }
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  })

  return { provide: { supabase, supabaseReady: true } }
})
