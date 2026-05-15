import type { CollabDocument } from '~/types/database'

function getSupabaseClient() {
  const { $supabase, $supabaseReady } = useNuxtApp()
  if (!$supabaseReady || !$supabase) {
    throw new Error('Supabase is not configured. Add NUXT_PUBLIC_SUPABASE_URL and NUXT_PUBLIC_SUPABASE_ANON_KEY.')
  }
  return $supabase
}

function normalizeTitle(title?: string | null) {
  const clean = String(title || '').trim()
  return clean.length > 0 ? clean.slice(0, 120) : 'Untitled'
}

export function useDocuments() {
  const documents = useState<CollabDocument[]>('collabnote-documents', () => [])
  const loading = useState<boolean>('collabnote-documents-loading', () => false)
  const error = useState<string | null>('collabnote-documents-error', () => null)

  const safeDocuments = computed(() => (Array.isArray(documents.value) ? documents.value : []))

  const fetchDocuments = async (projectId?: string | null) => {
    loading.value = true
    error.value = null

    try {
      const supabase = getSupabaseClient()
      let query = supabase
        .from('documents')
        .select('*')
        .eq('is_deleted', false)
        .order('updated_at', { ascending: false })

      if (projectId) {
        query = query.eq('project_id', projectId)
      }

      const { data, error: fetchError } = await query
      if (fetchError) throw fetchError

      const nextDocuments = Array.isArray(data) ? data : []
      if (projectId) {
        documents.value = [
          ...nextDocuments,
          ...safeDocuments.value.filter((document) => document.project_id !== projectId)
        ]
      } else {
        documents.value = nextDocuments
      }
      return nextDocuments
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not fetch documents.'
      error.value = message
      console.error('[CollabNote documents] fetchDocuments failed:', err)
      if (!projectId) documents.value = []
      return []
    } finally {
      loading.value = false
    }
  }

  const createDocument = async (projectId: string, title?: string) => {
    if (!projectId) throw new Error('Missing project id.')
    const supabase = getSupabaseClient()
    const { data, error: createError } = await supabase.rpc('create_document', {
      p_project_id: projectId,
      p_title: normalizeTitle(title)
    })

    if (createError) {
      console.error('[CollabNote documents] createDocument failed:', createError)
      throw createError
    }

    if (!data?.id) throw new Error('Document creation returned an empty response.')
    documents.value = [data, ...safeDocuments.value.filter((document) => document.id !== data.id)]
    return data as CollabDocument
  }

  const fetchDocumentById = async (id: string) => {
    if (!id) throw new Error('Missing document id.')
    const supabase = getSupabaseClient()
    const { data, error: fetchError } = await supabase
      .from('documents')
      .select('*')
      .eq('id', id)
      .eq('is_deleted', false)
      .maybeSingle()

    if (fetchError) {
      console.error('[CollabNote documents] fetchDocumentById failed:', fetchError)
      throw fetchError
    }

    if (!data) return null
    documents.value = [data, ...safeDocuments.value.filter((document) => document.id !== data.id)]
    return data as CollabDocument
  }

  const renameDocument = async (documentId: string, title: string) => {
    const supabase = getSupabaseClient()
    const { data, error: renameError } = await supabase.rpc('rename_document', {
      p_document_id: documentId,
      p_title: normalizeTitle(title)
    })

    if (renameError) {
      console.error('[CollabNote documents] renameDocument failed:', renameError)
      throw renameError
    }

    if (data) documents.value = safeDocuments.value.map((document) => (document.id === data.id ? data : document))
    return data as CollabDocument | null
  }

  const deleteDocument = async (documentId: string) => {
    const supabase = getSupabaseClient()
    const { data, error: deleteError } = await supabase.rpc('soft_delete_document', {
      p_document_id: documentId
    })

    if (deleteError) {
      console.error('[CollabNote documents] deleteDocument failed:', deleteError)
      throw deleteError
    }

    documents.value = safeDocuments.value.filter((document) => document.id !== documentId)
    return data as CollabDocument | null
  }

  const saveDocumentState = async (
    documentId: string,
    ydocStateBase64: string | null,
    contentJson: Record<string, unknown>
  ) => {
    const supabase = getSupabaseClient()
    const { data, error: saveError } = await supabase.rpc('update_document_state', {
      p_document_id: documentId,
      p_ydoc_state_base64: ydocStateBase64,
      p_content_json: contentJson
    })

    if (saveError) {
      console.error('[CollabNote documents] saveDocumentState failed:', saveError)
      throw saveError
    }

    if (data) documents.value = safeDocuments.value.map((document) => (document.id === data.id ? data : document))
    return data as CollabDocument | null
  }

  return {
    documents,
    safeDocuments,
    loading,
    error,
    fetchDocuments,
    createDocument,
    renameDocument,
    deleteDocument,
    fetchDocumentById,
    saveDocumentState
  }
}
