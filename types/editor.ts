export type SaveStatus = 'saved' | 'saving' | 'failed' | 'offline'
export type RealtimeStatus = 'connected' | 'connecting' | 'disconnected' | 'unavailable'
export type SupportedLocale = 'en' | 'tr'
export type ThemeMode = 'light' | 'dark'

export interface EditorUser {
  id: string
  name: string
  color: string
}

export interface TipTapNode {
  type?: string
  attrs?: Record<string, unknown>
  content?: TipTapNode[]
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>
  text?: string
}

export interface TipTapDocument extends TipTapNode {
  type: 'doc'
  content: TipTapNode[]
}

export interface SlashCommand {
  id: string
  title: string
  description: string
  keywords: string[]
  action: () => void
}
