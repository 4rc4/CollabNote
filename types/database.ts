export type BackendMode = 'supabase' | 'local'

export interface LocalGuestSession {
  id: string
  display_name: string
  created_at: string
}

export interface Profile {
  id: string
  email: string | null
  display_name: string | null
  avatar_url: string | null
  color: string | null
  created_at: string
  updated_at: string
}

export interface Project {
  id: string
  owner_id: string
  name: string
  description: string | null
  is_deleted: boolean
  created_at: string
  updated_at: string
}

export interface ProjectMember {
  id: string
  project_id: string
  user_id: string
  role: 'owner' | 'editor' | string
  created_at: string
}

export interface ProjectInvitation {
  id: string
  project_id: string
  inviter_id: string
  invitee_id: string
  invitee_email: string
  status: 'pending' | 'accepted' | 'declined' | string
  created_at: string
  responded_at: string | null
  project?: Project | null
}

export interface ProjectFile {
  id: string
  project_id: string
  owner_id: string
  name: string
  storage_path: string
  mime_type: string | null
  size_bytes: number | null
  is_deleted: boolean
  created_at: string
  updated_at: string
}

export interface CollabDocument {
  id: string
  project_id: string
  owner_id: string
  title: string
  icon: string | null
  content_json: Record<string, unknown> | null
  ydoc_state_base64: string | null
  is_deleted: boolean
  created_at: string
  updated_at: string
}

export interface DocumentCollaborator {
  id: string
  document_id: string
  user_id: string
  role: string
  created_at: string
}
