export default defineNuxtConfig({
  compatibilityDate: '2026-05-15',
  devtools: { enabled: process.env.NODE_ENV === 'development' },
  css: ['~/assets/css/main.css'],
  ssr: true,
  typescript: {
    typeCheck: false,
    strict: true
  },
  runtimeConfig: {
    public: {
      supabaseUrl: process.env.NUXT_PUBLIC_SUPABASE_URL || '',
      supabaseAnonKey: process.env.NUXT_PUBLIC_SUPABASE_ANON_KEY || ''
    }
  },
  postcss: {
    plugins: {
      tailwindcss: {},
      autoprefixer: {}
    }
  },
  app: {
    head: {
      title: 'CollabNote',
      htmlAttrs: { lang: 'en' },
      meta: [
        { name: 'description', content: 'A calm, local-first workspace for notes, projects, documents, and shared ideas.' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#f6f8f5' },
        { name: 'color-scheme', content: 'light dark' },
        { property: 'og:title', content: 'CollabNote' },
        { property: 'og:description', content: 'A softer home for notes, plans, and shared ideas.' },
        { property: 'og:type', content: 'website' }
      ]
    }
  }
})
