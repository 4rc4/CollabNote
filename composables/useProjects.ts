import type { Project, ProjectFile, ProjectInvitation } from '~/types/database'

function getSupabaseClient() {
  const { $supabase, $supabaseReady } = useNuxtApp()
  if (!$supabaseReady || !$supabase) {
    throw new Error('Supabase is not configured. Add NUXT_PUBLIC_SUPABASE_URL and NUXT_PUBLIC_SUPABASE_ANON_KEY.')
  }
  return $supabase
}

function sanitizeName(name: string | null | undefined, fallback: string) {
  const clean = String(name || '').trim()
  return clean.length > 0 ? clean.slice(0, 120) : fallback
}

function safeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/-+/g, '-').slice(0, 140) || 'file'
}

export function useProjects() {
  const projects = useState<Project[]>('collabnote-projects', () => [])
  const activeProjectId = useState<string | null>('collabnote-active-project-id', () => null)
  const invitations = useState<ProjectInvitation[]>('collabnote-project-invitations', () => [])
  const projectFiles = useState<ProjectFile[]>('collabnote-project-files', () => [])
  const loading = useState<boolean>('collabnote-projects-loading', () => false)
  const filesLoading = useState<boolean>('collabnote-project-files-loading', () => false)
  const error = useState<string | null>('collabnote-projects-error', () => null)

  const safeProjects = computed(() => (Array.isArray(projects.value) ? projects.value : []))
  const safeInvitations = computed(() => (Array.isArray(invitations.value) ? invitations.value : []))
  const safeProjectFiles = computed(() => (Array.isArray(projectFiles.value) ? projectFiles.value : []))
  const activeProject = computed(() => safeProjects.value.find((project) => project.id === activeProjectId.value) || null)

  const setActiveProjectId = (id: string | null) => {
    activeProjectId.value = id
    if (process.client) {
      if (id) window.localStorage.setItem('collabnote-active-project-id', id)
      else window.localStorage.removeItem('collabnote-active-project-id')
    }
  }

  const restoreActiveProject = () => {
    if (!process.client) return
    const saved = window.localStorage.getItem('collabnote-active-project-id')
    if (saved && safeProjects.value.some((project) => project.id === saved)) {
      activeProjectId.value = saved
    }
  }

  const fetchProjects = async () => {
    loading.value = true
    error.value = null
    try {
      const supabase = getSupabaseClient()
      const { data, error: fetchError } = await supabase
        .from('projects')
        .select('*')
        .eq('is_deleted', false)
        .order('updated_at', { ascending: false })

      if (fetchError) throw fetchError
      projects.value = Array.isArray(data) ? data : []
      restoreActiveProject()
      if (!activeProjectId.value && projects.value[0]?.id) setActiveProjectId(projects.value[0].id)
      if (activeProjectId.value && !projects.value.some((project) => project.id === activeProjectId.value)) {
        setActiveProjectId(projects.value[0]?.id || null)
      }
      return projects.value
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not fetch projects.'
      error.value = message
      console.error('[CollabNote projects] fetchProjects failed:', err)
      projects.value = []
      return []
    } finally {
      loading.value = false
    }
  }

  const fetchProjectById = async (projectId: string) => {
    if (!projectId) throw new Error('Missing project id.')
    const supabase = getSupabaseClient()
    const { data, error: fetchError } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .eq('is_deleted', false)
      .maybeSingle()
    if (fetchError) throw fetchError
    if (data) projects.value = [data, ...safeProjects.value.filter((project) => project.id !== data.id)]
    return data || null
  }

  const createProject = async (name?: string) => {
    const supabase = getSupabaseClient()
    const { data, error: createError } = await supabase.rpc('create_project', {
      p_name: sanitizeName(name, 'Untitled project')
    })
    if (createError) throw createError
    if (!data?.id) throw new Error('Project creation returned an empty response.')
    projects.value = [data, ...safeProjects.value.filter((project) => project.id !== data.id)]
    setActiveProjectId(data.id)
    return data as Project
  }

  const renameProject = async (projectId: string, name: string) => {
    const supabase = getSupabaseClient()
    const { data, error: renameError } = await supabase.rpc('rename_project', {
      p_project_id: projectId,
      p_name: sanitizeName(name, 'Untitled project')
    })
    if (renameError) throw renameError
    if (data) projects.value = safeProjects.value.map((project) => (project.id === data.id ? data : project))
    return data as Project | null
  }

  const deleteProject = async (projectId: string) => {
    const supabase = getSupabaseClient()
    const { data, error: deleteError } = await supabase.rpc('soft_delete_project', {
      p_project_id: projectId
    })
    if (deleteError) throw deleteError
    projects.value = safeProjects.value.filter((project) => project.id !== projectId)
    if (activeProjectId.value === projectId) setActiveProjectId(projects.value[0]?.id || null)
    return data as Project | null
  }

  const inviteToProject = async (projectId: string, email: string) => {
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail) throw new Error('Email is required.')
    const supabase = getSupabaseClient()
    const { data, error: inviteError } = await supabase.rpc('invite_project_by_email', {
      p_project_id: projectId,
      p_email: cleanEmail
    })
    if (inviteError) throw inviteError
    if (!data) throw new Error('Invite returned an empty response.')
    return data as ProjectInvitation
  }

  const fetchInvitations = async () => {
    const supabase = getSupabaseClient()
    const { data, error: fetchError } = await supabase
      .from('project_invitations')
      .select('*, project:projects(*)')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
    if (fetchError) {
      console.error('[CollabNote projects] fetchInvitations failed:', fetchError)
      invitations.value = []
      return []
    }
    invitations.value = Array.isArray(data) ? data : []
    return invitations.value
  }

  const respondInvitation = async (invitationId: string, accept: boolean) => {
    const supabase = getSupabaseClient()
    const { data, error: respondError } = await supabase.rpc('respond_project_invitation', {
      p_invitation_id: invitationId,
      p_accept: accept
    })
    if (respondError) throw respondError
    invitations.value = safeInvitations.value.filter((invitation) => invitation.id !== invitationId)
    await fetchProjects()
    return data as ProjectInvitation | null
  }

  const fetchProjectFiles = async (projectId: string | null | undefined) => {
    if (!projectId) {
      projectFiles.value = []
      return []
    }
    filesLoading.value = true
    try {
      const supabase = getSupabaseClient()
      const { data, error: fetchError } = await supabase
        .from('project_files')
        .select('*')
        .eq('project_id', projectId)
        .eq('is_deleted', false)
        .order('created_at', { ascending: false })
      if (fetchError) throw fetchError
      projectFiles.value = Array.isArray(data) ? data : []
      return projectFiles.value
    } catch (err) {
      console.error('[CollabNote projects] fetchProjectFiles failed:', err)
      projectFiles.value = []
      return []
    } finally {
      filesLoading.value = false
    }
  }

  const uploadProjectFile = async (projectId: string, file: File) => {
    if (!projectId) throw new Error('Missing project id.')
    if (!file) throw new Error('Missing file.')
    const supabase = getSupabaseClient()
    const extensionName = safeFileName(file.name)
    const storagePath = `projects/${projectId}/${crypto.randomUUID()}-${extensionName}`

    const { error: uploadError } = await supabase.storage
      .from('project-files')
      .upload(storagePath, file, { cacheControl: '3600', upsert: false })
    if (uploadError) throw uploadError

    const { data, error: metaError } = await supabase.rpc('create_project_file', {
      p_project_id: projectId,
      p_name: file.name,
      p_storage_path: storagePath,
      p_mime_type: file.type || null,
      p_size_bytes: file.size
    })
    if (metaError) {
      await supabase.storage.from('project-files').remove([storagePath])
      throw metaError
    }

    if (data) projectFiles.value = [data, ...safeProjectFiles.value.filter((item) => item.id !== data.id)]
    return data as ProjectFile
  }

  const downloadProjectFile = async (file: ProjectFile) => {
    const supabase = getSupabaseClient()
    const { data, error: downloadError } = await supabase.storage.from('project-files').download(file.storage_path)
    if (downloadError) throw downloadError
    const url = URL.createObjectURL(data)
    const link = document.createElement('a')
    link.href = url
    link.download = file.name || 'download'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const deleteProjectFile = async (file: ProjectFile) => {
    const supabase = getSupabaseClient()
    const { data, error: deleteError } = await supabase.rpc('soft_delete_project_file', {
      p_file_id: file.id
    })
    if (deleteError) throw deleteError
    await supabase.storage.from('project-files').remove([file.storage_path]).catch((err: unknown) => {
      console.warn('[CollabNote projects] Storage delete failed, metadata already hidden:', err)
    })
    projectFiles.value = safeProjectFiles.value.filter((item) => item.id !== file.id)
    return data as ProjectFile | null
  }

  return {
    projects,
    safeProjects,
    activeProjectId,
    activeProject,
    invitations,
    safeInvitations,
    projectFiles,
    safeProjectFiles,
    loading,
    filesLoading,
    error,
    setActiveProjectId,
    fetchProjects,
    fetchProjectById,
    createProject,
    renameProject,
    deleteProject,
    inviteToProject,
    fetchInvitations,
    respondInvitation,
    fetchProjectFiles,
    uploadProjectFile,
    downloadProjectFile,
    deleteProjectFile
  }
}
