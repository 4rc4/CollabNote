export type SaveStatus = 'saved' | 'saving' | 'failed' | 'offline'
export type RealtimeStatus = 'connected' | 'connecting' | 'disconnected' | 'unavailable'
export type SupportedLocale = 'en' | 'tr'
export type ThemeMode = 'light' | 'dark'

export interface EditorUser {
  id: string
  name: string
  color: string
}

export interface SlashCommand {
  id: string
  title: string
  description: string
  keywords: string[]
  action: () => void
}
