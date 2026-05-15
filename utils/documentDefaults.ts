import type { TipTapDocument } from '~/types/editor'

export const defaultDocumentContent: TipTapDocument = {
  type: 'doc',
  content: [
    {
      type: 'paragraph'
    }
  ]
}

export function getDefaultDocumentContent(): TipTapDocument {
  return JSON.parse(JSON.stringify(defaultDocumentContent)) as TipTapDocument
}

export function isValidTipTapDocument(value: unknown): value is TipTapDocument {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as { type?: unknown; content?: unknown }
  return candidate.type === 'doc' && Array.isArray(candidate.content)
}
