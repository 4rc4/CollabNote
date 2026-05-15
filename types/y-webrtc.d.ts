declare module 'y-webrtc' {
  import type * as Y from 'yjs'

  export interface WebrtcProviderOptions {
    signaling?: string[]
    password?: string | null
    awareness?: unknown
    maxConns?: number
    filterBcConns?: boolean
    peerOpts?: Record<string, unknown>
  }

  export class WebrtcProvider {
    roomName: string
    doc: Y.Doc
    awareness: {
      setLocalStateField: (field: string, value: unknown) => void
      getStates: () => Map<number, Record<string, unknown>>
      on: (event: string, callback: (...args: unknown[]) => void) => void
      off: (event: string, callback: (...args: unknown[]) => void) => void
    }
    constructor(roomName: string, doc: Y.Doc, opts?: WebrtcProviderOptions)
    on(event: 'status', callback: (event: { connected: boolean }) => void): void
    off(event: 'status', callback: (event: { connected: boolean }) => void): void
    destroy(): void
  }
}
