-- ============================================================
-- CollabNote Patch Schema
-- Fresh rebuild with projects, project invitations, project files,
-- documents, Yjs persistence, Supabase Storage and realtime.
-- Paste this whole file into Supabase SQL Editor and run it.
-- ============================================================

-- ============================================================
-- DEVELOPMENT RESET - DESTRUCTIVE FOR PUBLIC COLLABNOTE TABLES
-- This does NOT drop auth.users and does NOT drop Supabase internals.
-- It first drops existing RLS/storage policies so helper functions can be replaced cleanly.
-- ============================================================

drop trigger if exists on_auth_user_created on auth.users;

do $$
declare
  r record;
begin
  -- Drop all previous CollabNote public-table policies, including policies from older builds
  -- whose exact names may differ. This prevents: cannot drop function ... because policy depends on it.
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'profiles',
        'documents',
        'document_collaborators',
        'projects',
        'project_members',
        'project_invitations',
        'project_files'
      )
  loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;

  -- Drop only CollabNote storage policies, not unrelated storage policies from other apps.
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and (
        policyname like 'Project files%'
        or policyname like 'CollabNote%'
        or policyname like 'project_files%'
      )
  loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

drop function if exists public.create_document() cascade;
drop function if exists public.create_document(uuid, text) cascade;
drop function if exists public.update_document_state(uuid, text, jsonb) cascade;
drop function if exists public.rename_document(uuid, text) cascade;
drop function if exists public.soft_delete_document(uuid) cascade;
drop function if exists public.share_document_by_email(uuid, text) cascade;
drop function if exists public.create_project(text) cascade;
drop function if exists public.rename_project(uuid, text) cascade;
drop function if exists public.soft_delete_project(uuid) cascade;
drop function if exists public.invite_project_by_email(uuid, text) cascade;
drop function if exists public.respond_project_invitation(uuid, boolean) cascade;
drop function if exists public.create_project_file(uuid, text, text, text, bigint) cascade;
drop function if exists public.soft_delete_project_file(uuid) cascade;
drop function if exists public.is_document_owner(uuid, uuid) cascade;
drop function if exists public.is_document_collaborator(uuid, uuid) cascade;
drop function if exists public.is_document_editor(uuid, uuid) cascade;
drop function if exists public.is_project_owner(uuid, uuid) cascade;
drop function if exists public.is_project_member(uuid, uuid) cascade;
drop function if exists public.is_project_editor(uuid, uuid) cascade;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.touch_updated_at() cascade;

drop table if exists public.document_collaborators cascade;
drop table if exists public.project_invitations cascade;
drop table if exists public.project_files cascade;
drop table if exists public.documents cascade;
drop table if exists public.project_members cascade;
drop table if exists public.projects cascade;
drop table if exists public.profiles cascade;

-- ============================================================
-- EXTENSIONS
-- ============================================================

create extension if not exists pgcrypto;

-- ============================================================
-- TABLES
-- ============================================================

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  avatar_url text,
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null default 'Untitled project',
  description text,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'editor' check (role in ('owner', 'editor')),
  created_at timestamptz not null default now(),
  unique(project_id, user_id)
);

create table public.project_invitations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  inviter_id uuid not null references public.profiles(id) on delete cascade,
  invitee_id uuid not null references public.profiles(id) on delete cascade,
  invitee_email text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  unique(project_id, invitee_id)
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Untitled',
  icon text default '📄',
  content_json jsonb not null default '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb,
  ydoc_state_base64 text,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  storage_path text not null unique,
  mime_type text,
  size_bytes bigint,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- INDEXES
-- ============================================================

create index profiles_email_idx on public.profiles(lower(email));
create index projects_owner_id_idx on public.projects(owner_id);
create index projects_updated_at_idx on public.projects(updated_at desc);
create index projects_is_deleted_idx on public.projects(is_deleted);
create index project_members_project_id_idx on public.project_members(project_id);
create index project_members_user_id_idx on public.project_members(user_id);
create index project_invitations_invitee_id_idx on public.project_invitations(invitee_id);
create index project_invitations_project_id_idx on public.project_invitations(project_id);
create index project_invitations_status_idx on public.project_invitations(status);
create index documents_project_id_idx on public.documents(project_id);
create index documents_owner_id_idx on public.documents(owner_id);
create index documents_updated_at_idx on public.documents(updated_at desc);
create index documents_is_deleted_idx on public.documents(is_deleted);
create index project_files_project_id_idx on public.project_files(project_id);
create index project_files_owner_id_idx on public.project_files(owner_id);
create index project_files_is_deleted_idx on public.project_files(is_deleted);

-- ============================================================
-- TRIGGERS
-- ============================================================

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
before update on public.profiles
for each row execute function public.touch_updated_at();

create trigger projects_touch_updated_at
before update on public.projects
for each row execute function public.touch_updated_at();

create trigger documents_touch_updated_at
before update on public.documents
for each row execute function public.touch_updated_at();

create trigger project_files_touch_updated_at
before update on public.project_files
for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  palette text[] := array['#2563eb', '#7c3aed', '#db2777', '#ea580c', '#059669', '#0891b2', '#4f46e5'];
  picked_color text;
begin
  picked_color := palette[1 + floor(random() * array_length(palette, 1))::int];

  insert into public.profiles (id, email, display_name, color)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1)),
    picked_color
  )
  on conflict (id) do update set
    email = excluded.email,
    display_name = coalesce(public.profiles.display_name, excluded.display_name),
    color = coalesce(public.profiles.color, excluded.color),
    updated_at = now();

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ============================================================
-- HELPER FUNCTIONS - SECURITY DEFINER TO AVOID RECURSIVE RLS
-- ============================================================

create or replace function public.is_project_owner(target_project_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.projects p
    where p.id = target_project_id
      and p.owner_id = target_user_id
      and p.is_deleted = false
  );
$$;

create or replace function public.is_project_member(target_project_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.projects p
    where p.id = target_project_id
      and p.owner_id = target_user_id
      and p.is_deleted = false
  ) or exists (
    select 1 from public.project_members pm
    join public.projects p on p.id = pm.project_id
    where pm.project_id = target_project_id
      and pm.user_id = target_user_id
      and pm.role in ('owner', 'editor')
      and p.is_deleted = false
  );
$$;

create or replace function public.is_project_editor(target_project_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_project_member(target_project_id, target_user_id);
$$;

create or replace function public.is_document_owner(target_document_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.documents d
    where d.id = target_document_id
      and d.owner_id = target_user_id
      and d.is_deleted = false
  );
$$;

create or replace function public.is_document_collaborator(target_document_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.documents d
    where d.id = target_document_id
      and d.is_deleted = false
      and public.is_project_member(d.project_id, target_user_id)
  );
$$;

create or replace function public.is_document_editor(target_document_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.documents d
    where d.id = target_document_id
      and d.is_deleted = false
      and public.is_project_editor(d.project_id, target_user_id)
  );
$$;

grant execute on function public.is_project_owner(uuid, uuid) to authenticated;
grant execute on function public.is_project_member(uuid, uuid) to authenticated;
grant execute on function public.is_project_editor(uuid, uuid) to authenticated;
grant execute on function public.is_document_owner(uuid, uuid) to authenticated;
grant execute on function public.is_document_collaborator(uuid, uuid) to authenticated;
grant execute on function public.is_document_editor(uuid, uuid) to authenticated;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.project_invitations enable row level security;
alter table public.documents enable row level security;
alter table public.project_files enable row level security;

create policy "Users can select own profile" on public.profiles
for select using (id = auth.uid());

create policy "Users can insert own profile" on public.profiles
for insert with check (id = auth.uid());

create policy "Users can update own profile" on public.profiles
for update using (id = auth.uid()) with check (id = auth.uid());

create policy "Project users can select projects" on public.projects
for select using (
  public.is_project_member(id, auth.uid())
  or exists (
    select 1 from public.project_invitations pi
    where pi.project_id = id
      and pi.invitee_id = auth.uid()
      and pi.status = 'pending'
  )
);

create policy "Users can insert own projects" on public.projects
for insert with check (owner_id = auth.uid());

create policy "Owners can update projects" on public.projects
for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "Project users can select members" on public.project_members
for select using (public.is_project_owner(project_id, auth.uid()) or user_id = auth.uid());

create policy "Owners can insert members" on public.project_members
for insert with check (public.is_project_owner(project_id, auth.uid()));

create policy "Owners can delete members" on public.project_members
for delete using (public.is_project_owner(project_id, auth.uid()));

create policy "Users can select their invitations" on public.project_invitations
for select using (inviter_id = auth.uid() or invitee_id = auth.uid() or public.is_project_owner(project_id, auth.uid()));

create policy "Owners can insert invitations" on public.project_invitations
for insert with check (public.is_project_owner(project_id, auth.uid()) and inviter_id = auth.uid());

create policy "Invitees can update own invitations" on public.project_invitations
for update using (invitee_id = auth.uid()) with check (invitee_id = auth.uid());

create policy "Project users can select documents" on public.documents
for select using (is_deleted = false and public.is_project_member(project_id, auth.uid()));

create policy "Project editors can insert documents" on public.documents
for insert with check (owner_id = auth.uid() and public.is_project_editor(project_id, auth.uid()));

create policy "Project editors can update documents" on public.documents
for update using (public.is_project_editor(project_id, auth.uid())) with check (public.is_project_editor(project_id, auth.uid()));

create policy "Project users can select files" on public.project_files
for select using (is_deleted = false and public.is_project_member(project_id, auth.uid()));

create policy "Project editors can insert files" on public.project_files
for insert with check (owner_id = auth.uid() and public.is_project_editor(project_id, auth.uid()));

create policy "Project editors can update files" on public.project_files
for update using (public.is_project_editor(project_id, auth.uid())) with check (public.is_project_editor(project_id, auth.uid()));

-- ============================================================
-- RPC FUNCTIONS
-- ============================================================

create or replace function public.create_project(p_name text default 'Untitled project')
returns public.projects
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  clean_name text;
  inserted_project public.projects;
begin
  if uid is null then
    raise exception 'Authentication required.';
  end if;

  insert into public.profiles (id, email, display_name, color)
  select u.id, u.email, coalesce(split_part(u.email, '@', 1), 'User'), '#2563eb'
  from auth.users u
  where u.id = uid
  on conflict (id) do nothing;

  clean_name := left(coalesce(nullif(trim(p_name), ''), 'Untitled project'), 120);

  insert into public.projects (owner_id, name)
  values (uid, clean_name)
  returning * into inserted_project;

  insert into public.project_members (project_id, user_id, role)
  values (inserted_project.id, uid, 'owner')
  on conflict (project_id, user_id) do update set role = 'owner';

  return inserted_project;
end;
$$;

create or replace function public.rename_project(p_project_id uuid, p_name text)
returns public.projects
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  updated_project public.projects;
  clean_name text;
begin
  if uid is null then raise exception 'Authentication required.'; end if;
  if not public.is_project_owner(p_project_id, uid) then raise exception 'Only the project owner can rename this project.'; end if;

  clean_name := left(coalesce(nullif(trim(p_name), ''), 'Untitled project'), 120);
  update public.projects
  set name = clean_name, updated_at = now()
  where id = p_project_id and is_deleted = false
  returning * into updated_project;

  return updated_project;
end;
$$;

create or replace function public.soft_delete_project(p_project_id uuid)
returns public.projects
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  updated_project public.projects;
begin
  if uid is null then raise exception 'Authentication required.'; end if;
  if not public.is_project_owner(p_project_id, uid) then raise exception 'Only the project owner can delete this project.'; end if;

  update public.projects set is_deleted = true, updated_at = now()
  where id = p_project_id
  returning * into updated_project;

  update public.documents set is_deleted = true, updated_at = now() where project_id = p_project_id;
  update public.project_files set is_deleted = true, updated_at = now() where project_id = p_project_id;

  return updated_project;
end;
$$;

create or replace function public.create_document(p_project_id uuid, p_title text default 'Untitled')
returns public.documents
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  clean_title text;
  inserted_document public.documents;
begin
  if uid is null then raise exception 'Authentication required.'; end if;
  if not public.is_project_editor(p_project_id, uid) then raise exception 'You do not have access to create documents in this project.'; end if;

  clean_title := left(coalesce(nullif(trim(p_title), ''), 'Untitled'), 120);
  insert into public.documents (project_id, owner_id, title, icon, content_json)
  values (p_project_id, uid, clean_title, '📄', '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb)
  returning * into inserted_document;

  update public.projects set updated_at = now() where id = p_project_id;
  return inserted_document;
end;
$$;

create or replace function public.update_document_state(
  p_document_id uuid,
  p_ydoc_state_base64 text,
  p_content_json jsonb
)
returns public.documents
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  updated_document public.documents;
begin
  if uid is null then raise exception 'Authentication required.'; end if;
  if not public.is_document_editor(p_document_id, uid) then raise exception 'You do not have edit access to this document.'; end if;

  update public.documents
  set ydoc_state_base64 = p_ydoc_state_base64,
      content_json = coalesce(p_content_json, '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb),
      updated_at = now()
  where id = p_document_id and is_deleted = false
  returning * into updated_document;

  update public.projects set updated_at = now() where id = updated_document.project_id;
  return updated_document;
end;
$$;

create or replace function public.rename_document(p_document_id uuid, p_title text)
returns public.documents
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  updated_document public.documents;
  clean_title text;
begin
  if uid is null then raise exception 'Authentication required.'; end if;
  if not public.is_document_editor(p_document_id, uid) then raise exception 'You do not have edit access to this document.'; end if;

  clean_title := left(coalesce(nullif(trim(p_title), ''), 'Untitled'), 120);
  update public.documents
  set title = clean_title, updated_at = now()
  where id = p_document_id and is_deleted = false
  returning * into updated_document;

  update public.projects set updated_at = now() where id = updated_document.project_id;
  return updated_document;
end;
$$;

create or replace function public.soft_delete_document(p_document_id uuid)
returns public.documents
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  updated_document public.documents;
begin
  if uid is null then raise exception 'Authentication required.'; end if;
  if not public.is_document_editor(p_document_id, uid) then raise exception 'You do not have delete access to this document.'; end if;

  update public.documents
  set is_deleted = true, updated_at = now()
  where id = p_document_id and is_deleted = false
  returning * into updated_document;

  update public.projects set updated_at = now() where id = updated_document.project_id;
  return updated_document;
end;
$$;

create or replace function public.invite_project_by_email(p_project_id uuid, p_email text)
returns public.project_invitations
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  clean_email text := lower(trim(p_email));
  target_profile public.profiles;
  inserted_invitation public.project_invitations;
begin
  if uid is null then raise exception 'Authentication required.'; end if;
  if not public.is_project_owner(p_project_id, uid) then raise exception 'Only the project owner can invite users.'; end if;
  if clean_email = '' then raise exception 'Email is required.'; end if;

  select * into target_profile
  from public.profiles
  where lower(email) = clean_email
  limit 1;

  if target_profile.id is null then
    raise exception 'No registered user found with this email.';
  end if;

  if target_profile.id = uid then
    raise exception 'You cannot invite yourself.';
  end if;

  insert into public.project_invitations (project_id, inviter_id, invitee_id, invitee_email, status, responded_at)
  values (p_project_id, uid, target_profile.id, clean_email, 'pending', null)
  on conflict (project_id, invitee_id) do update set
    inviter_id = excluded.inviter_id,
    invitee_email = excluded.invitee_email,
    status = 'pending',
    responded_at = null,
    created_at = now()
  returning * into inserted_invitation;

  return inserted_invitation;
end;
$$;

create or replace function public.respond_project_invitation(p_invitation_id uuid, p_accept boolean)
returns public.project_invitations
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  invitation public.project_invitations;
  updated_invitation public.project_invitations;
begin
  if uid is null then raise exception 'Authentication required.'; end if;

  select * into invitation
  from public.project_invitations
  where id = p_invitation_id and invitee_id = uid and status = 'pending'
  limit 1;

  if invitation.id is null then
    raise exception 'Invitation not found.';
  end if;

  update public.project_invitations
  set status = case when p_accept then 'accepted' else 'declined' end,
      responded_at = now()
  where id = p_invitation_id
  returning * into updated_invitation;

  if p_accept then
    insert into public.project_members (project_id, user_id, role)
    values (invitation.project_id, uid, 'editor')
    on conflict (project_id, user_id) do update set role = 'editor';
  end if;

  return updated_invitation;
end;
$$;

create or replace function public.create_project_file(
  p_project_id uuid,
  p_name text,
  p_storage_path text,
  p_mime_type text,
  p_size_bytes bigint
)
returns public.project_files
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  inserted_file public.project_files;
  clean_name text;
begin
  if uid is null then raise exception 'Authentication required.'; end if;
  if not public.is_project_editor(p_project_id, uid) then raise exception 'You do not have access to upload files to this project.'; end if;

  clean_name := left(coalesce(nullif(trim(p_name), ''), 'file'), 240);
  insert into public.project_files (project_id, owner_id, name, storage_path, mime_type, size_bytes)
  values (p_project_id, uid, clean_name, p_storage_path, p_mime_type, p_size_bytes)
  returning * into inserted_file;

  update public.projects set updated_at = now() where id = p_project_id;
  return inserted_file;
end;
$$;

create or replace function public.soft_delete_project_file(p_file_id uuid)
returns public.project_files
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  target_file public.project_files;
  updated_file public.project_files;
begin
  if uid is null then raise exception 'Authentication required.'; end if;

  select * into target_file from public.project_files where id = p_file_id and is_deleted = false limit 1;
  if target_file.id is null then raise exception 'File not found.'; end if;
  if not public.is_project_editor(target_file.project_id, uid) then raise exception 'You do not have access to delete this file.'; end if;

  update public.project_files set is_deleted = true, updated_at = now()
  where id = p_file_id
  returning * into updated_file;

  update public.projects set updated_at = now() where id = updated_file.project_id;
  return updated_file;
end;
$$;

grant execute on function public.create_project(text) to authenticated;
grant execute on function public.rename_project(uuid, text) to authenticated;
grant execute on function public.soft_delete_project(uuid) to authenticated;
grant execute on function public.create_document(uuid, text) to authenticated;
grant execute on function public.update_document_state(uuid, text, jsonb) to authenticated;
grant execute on function public.rename_document(uuid, text) to authenticated;
grant execute on function public.soft_delete_document(uuid) to authenticated;
grant execute on function public.invite_project_by_email(uuid, text) to authenticated;
grant execute on function public.respond_project_invitation(uuid, boolean) to authenticated;
grant execute on function public.create_project_file(uuid, text, text, text, bigint) to authenticated;
grant execute on function public.soft_delete_project_file(uuid) to authenticated;

-- ============================================================
-- STORAGE BUCKET + STORAGE RLS
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit)
values ('project-files', 'project-files', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

create policy "Project files are readable by project users"
on storage.objects for select to authenticated
using (
  bucket_id = 'project-files'
  and case
    when (storage.foldername(name))[1] = 'projects'
      and coalesce((storage.foldername(name))[2], '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then public.is_project_member(((storage.foldername(name))[2])::uuid, auth.uid())
    else false
  end
);

create policy "Project files can be uploaded by project editors"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'project-files'
  and case
    when (storage.foldername(name))[1] = 'projects'
      and coalesce((storage.foldername(name))[2], '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then public.is_project_editor(((storage.foldername(name))[2])::uuid, auth.uid())
    else false
  end
);

create policy "Project files can be updated by project editors"
on storage.objects for update to authenticated
using (
  bucket_id = 'project-files'
  and case
    when (storage.foldername(name))[1] = 'projects'
      and coalesce((storage.foldername(name))[2], '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then public.is_project_editor(((storage.foldername(name))[2])::uuid, auth.uid())
    else false
  end
)
with check (
  bucket_id = 'project-files'
  and case
    when (storage.foldername(name))[1] = 'projects'
      and coalesce((storage.foldername(name))[2], '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then public.is_project_editor(((storage.foldername(name))[2])::uuid, auth.uid())
    else false
  end
);

create policy "Project files can be deleted by project editors"
on storage.objects for delete to authenticated
using (
  bucket_id = 'project-files'
  and case
    when (storage.foldername(name))[1] = 'projects'
      and coalesce((storage.foldername(name))[2], '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then public.is_project_editor(((storage.foldername(name))[2])::uuid, auth.uid())
    else false
  end
);

-- ============================================================
-- REALTIME PUBLICATION
-- Supabase usually has publication supabase_realtime.
-- These blocks are safe if a table is already added.
-- ============================================================

do $$ begin
  alter publication supabase_realtime add table public.projects;
exception when duplicate_object or undefined_object then null;
end $$;

do $$ begin
  alter publication supabase_realtime add table public.project_members;
exception when duplicate_object or undefined_object then null;
end $$;

do $$ begin
  alter publication supabase_realtime add table public.project_invitations;
exception when duplicate_object or undefined_object then null;
end $$;

do $$ begin
  alter publication supabase_realtime add table public.documents;
exception when duplicate_object or undefined_object then null;
end $$;

do $$ begin
  alter publication supabase_realtime add table public.project_files;
exception when duplicate_object or undefined_object then null;
end $$;
