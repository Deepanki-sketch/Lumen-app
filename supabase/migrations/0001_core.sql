
create extension if not exists pgcrypto;

create type public.member_role as enum ('primary', 'caregiver');
create type public.verification as enum (
  'verified',
  'pending',
  'uncertain',
  'imported',
  'ai_suggested',
  'rejected'
);
create type public.date_precision as enum (
  'day',
  'month',
  'year',
  'decade',
  'unknown'
);

-- Archive and membership

create table public.archives (
  id uuid primary key default gen_random_uuid(),
  owner_name text not null,
  created_at timestamptz not null default now()
);

create table public.archive_members (
  archive_id uuid not null references public.archives on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role public.member_role not null,
  is_owner boolean not null default false,
  granted_by uuid references auth.users,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (archive_id, user_id),
  check (not (is_owner and role = 'primary'))
);

create unique index one_active_primary
on public.archive_members (archive_id)
where role = 'primary' and revoked_at is null;

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  archive_id uuid not null references public.archives on delete cascade,
  email text not null check (email = lower(email)),
  role public.member_role not null,
  token_hash text not null unique,
  invited_by uuid not null references auth.users,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

-- Permission helper functions

create function public.is_member(a uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.archive_members m
    where m.archive_id = a
      and m.user_id = (select auth.uid())
      and m.revoked_at is null
  )
$$;

create function public.is_caregiver(a uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.archive_members m
    where m.archive_id = a
      and m.user_id = (select auth.uid())
      and m.role = 'caregiver'
      and m.revoked_at is null
  )
$$;

create function public.is_owner(a uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.archive_members m
    where m.archive_id = a
      and m.user_id = (select auth.uid())
      and m.role = 'caregiver'
      and m.is_owner
      and m.revoked_at is null
  )
$$;

create function public.safe_uuid(t text) returns uuid
language plpgsql immutable as $$
begin
  return t::uuid;
exception when others then
  return null;
end $$;

-- Main archive records

create table public.people (
  id uuid primary key default gen_random_uuid(),
  archive_id uuid not null references public.archives on delete cascade,
  display_name text not null check (length(display_name) between 1 and 120),
  aliases text[] not null default '{}',
  relationship_label text,
  notes text check (length(notes) <= 4000),
  portrait_path text,
  birth_date date,
  birth_precision public.date_precision not null default 'unknown',
  status public.verification not null default 'verified',
  created_by uuid references auth.users,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, archive_id)
);

create table public.places (
  id uuid primary key default gen_random_uuid(),
  archive_id uuid not null references public.archives on delete cascade,
  name text not null check (length(name) between 1 and 160),
  aliases text[] not null default '{}',
  description text check (length(description) <= 4000),
  lat numeric(9,6) check (lat between -90 and 90),
  lng numeric(9,6) check (lng between -180 and 180),
  match_radius_m integer not null default 300
    check (match_radius_m between 20 and 50000),
  status public.verification not null default 'verified',
  created_by uuid references auth.users,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, archive_id)
);


-- Events

create table public.events (
  id uuid primary key default gen_random_uuid(),
  archive_id uuid not null references public.archives on delete cascade,
  title text not null check (length(title) between 1 and 160),
  description text check (length(description) <= 4000),
  starts_on date,
  starts_precision public.date_precision not null default 'unknown',
  place_id uuid,
  status public.verification not null default 'verified',
  created_by uuid references auth.users,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, archive_id),
  foreign key (place_id, archive_id)
    references public.places (id, archive_id)
);

-- Photographs

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  archive_id uuid not null references public.archives on delete cascade,
  storage_path text not null,
  title text check (length(title) <= 160),
  caption text check (length(caption) <= 2000),
  event_id uuid,
  place_id uuid,
  taken_on date,
  taken_precision public.date_precision not null default 'unknown',
  taken_basis text not null default 'unknown'
    check (taken_basis in ('exif','caregiver','estimated','unknown')),
  source text not null default 'caregiver'
    check (source in ('caregiver','family_upload','remember_today','import')),
  status public.verification not null default 'verified',
  uploaded_by uuid references auth.users,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, archive_id),
  foreign key (event_id, archive_id)
    references public.events (id, archive_id),
  foreign key (place_id, archive_id)
    references public.places (id, archive_id)
);

-- Photo metadata

create table public.photo_metadata (
  photo_id uuid primary key,
  archive_id uuid not null,
  capture_at timestamptz,
  capture_source text not null default 'unknown'
    check (capture_source in ('exif','caregiver','unknown')),
  file_modified_at timestamptz,
  uploaded_at timestamptz not null default now(),
  camera_make text,
  camera_model text,
  lens_model text,
  iso integer,
  gps_lat numeric(9,6),
  gps_lng numeric(9,6),
  foreign key (photo_id, archive_id)
    references public.photos (id, archive_id) on delete cascade
);

-- People appearing in photographs

create table public.photo_people (
  photo_id uuid not null,
  person_id uuid not null,
  archive_id uuid not null,
  status public.verification not null default 'verified',
  primary key (photo_id, person_id),
  foreign key (photo_id, archive_id)
    references public.photos (id, archive_id) on delete cascade,
  foreign key (person_id, archive_id)
    references public.people (id, archive_id) on delete cascade
);

-- People associated with events

create table public.event_people (
  event_id uuid not null,
  person_id uuid not null,
  archive_id uuid not null,
  status public.verification not null default 'verified',
  primary key (event_id, person_id),
  foreign key (event_id, archive_id)
    references public.events (id, archive_id) on delete cascade,
  foreign key (person_id, archive_id)
    references public.people (id, archive_id) on delete cascade
);

-- Relationships between people

create table public.person_relations (
  id uuid primary key default gen_random_uuid(),
  archive_id uuid not null,
  from_person uuid not null,
  to_person uuid not null,
  label text not null check (length(label) <= 80),
  foreign key (from_person, archive_id)
    references public.people (id, archive_id) on delete cascade,
  foreign key (to_person, archive_id)
    references public.people (id, archive_id) on delete cascade,
  check (from_person <> to_person)
);


-- Contributions: personal reflections

create table public.reflections (
  id uuid primary key default gen_random_uuid(),
  archive_id uuid not null references public.archives on delete cascade,
  author_id uuid not null references auth.users,
  body text not null check (length(body) between 1 and 4000),
  audio_path text,
  photo_id uuid,
  person_id uuid,
  event_id uuid,
  place_id uuid,
  status public.verification not null default 'pending',
  reviewed_by uuid references auth.users,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check (num_nonnulls(photo_id, person_id, event_id, place_id) >= 1),
  foreign key (photo_id, archive_id)
    references public.photos (id, archive_id) on delete cascade,
  foreign key (person_id, archive_id)
    references public.people (id, archive_id) on delete cascade,
  foreign key (event_id, archive_id)
    references public.events (id, archive_id) on delete cascade,
  foreign key (place_id, archive_id)
    references public.places (id, archive_id) on delete cascade
);

-- Remember Today: new moments

create table public.moments (
  id uuid primary key default gen_random_uuid(),
  archive_id uuid not null references public.archives on delete cascade,
  author_id uuid not null references auth.users,
  note text check (length(note) <= 4000),
  photo_path text,
  audio_path text,
  captured_at timestamptz not null default now(),
  status public.verification not null default 'pending',
  reviewed_by uuid references auth.users,
  reviewed_at timestamptz,
  check (note is not null or photo_path is not null or audio_path is not null)
);

-- Suggestions awaiting caregiver review

create table public.suggestions (
  id uuid primary key default gen_random_uuid(),
  archive_id uuid not null references public.archives on delete cascade,
  kind text not null check (
    kind in (
      'entity_link',
      'place_match',
      'date',
      'face_group',
      'contact',
      'calendar_event',
      'family_photo'
    )
  ),
  origin text not null check (
    origin in (
      'primary_user',
      'rule_based',
      'import',
      'family_upload',
      'face_model'
    )
  ),
  subject_table text not null,
  subject_id uuid,
  target_table text,
  target_id uuid,
  payload jsonb not null default '{}',
  status text not null default 'pending'
    check (status in ('pending','accepted','rejected')),
  created_by uuid references auth.users,
  created_at timestamptz not null default now(),
  decided_by uuid references auth.users,
  decided_at timestamptz
);

-- Dismissed prompts

create table public.prompt_dismissals (
  archive_id uuid not null references public.archives on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  prompt_key text not null check (length(prompt_key) <= 120),
  dismissed_at timestamptz not null default now(),
  primary key (archive_id, user_id, prompt_key)
);

-- Audit history

create table public.audit_logs (
  id bigint generated always as identity primary key,
  archive_id uuid,
  actor_id uuid,
  action text not null,
  table_name text not null,
  record_id uuid,
  before jsonb,
  after jsonb,
  at timestamptz not null default now()
);


-- Timeline: combines dated events and photographs

create view public.timeline_entries
with (security_invoker = true) as

select
  archive_id,
  'event'::text as kind,
  id,
  title,
  starts_on as on_date,
  starts_precision as precision,
  status
from public.events
where starts_on is not null

union all

select
  archive_id,
  'photo',
  id,
  coalesce(title, 'Photograph'),
  taken_on,
  taken_precision,
  status
from public.photos
where taken_on is not null;


-- Audit triggers: record who changed what

create function public.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  cur jsonb;
  prev jsonb;
begin
  cur := case
    when tg_op = 'DELETE' then to_jsonb(old)
    else to_jsonb(new)
  end;

  prev := case
    when tg_op = 'INSERT' then null
    else to_jsonb(old)
  end;

  insert into public.audit_logs (
    archive_id,
    actor_id,
    action,
    table_name,
    record_id,
    before,
    after
  )
  values (
    (cur->>'archive_id')::uuid,
    (select auth.uid()),
    lower(tg_op),
    tg_table_name,
    (cur->>'id')::uuid,
    prev,
    case when tg_op = 'DELETE' then null else cur end
  );

  return null;
end $$;


-- Automatically update modification timestamps

create function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end $$;


-- Attach audit triggers to archive tables

do $$
declare
  t text;
begin
  foreach t in array array[
    'people',
    'places',
    'events',
    'photos',
    'photo_metadata',
    'photo_people',
    'event_people',
    'person_relations',
    'reflections',
    'moments',
    'suggestions',
    'archive_members',
    'invitations'
  ]
  loop
    execute format(
      'create trigger %I after insert or update or delete on public.%I
       for each row execute function public.audit_row()',
      t || '_audit',
      t
    );
  end loop;

  foreach t in array array[
    'people',
    'places',
    'events',
    'photos'
  ]
  loop
    execute format(
      'create trigger %I before update on public.%I
       for each row execute function public.touch_updated_at()',
      t || '_touch',
      t
    );
  end loop;
end $$;


-- Row Level Security (RLS)

revoke all on all tables in schema public from anon;

alter table public.archives enable row level security;
alter table public.archive_members enable row level security;
alter table public.invitations enable row level security;
alter table public.reflections enable row level security;
alter table public.moments enable row level security;
alter table public.suggestions enable row level security;
alter table public.prompt_dismissals enable row level security;
alter table public.audit_logs enable row level security;

-- Archive access

create policy archives_read
on public.archives
for select to authenticated
using (public.is_member(id));

-- Membership access

create policy members_read
on public.archive_members
for select to authenticated
using (
  user_id = (select auth.uid())
  or public.is_caregiver(archive_id)
);

-- Membership and invitation updates are server-only.
revoke update on public.archive_members from authenticated;
revoke update on public.invitations from authenticated;

-- No insert policy: memberships are created by the server.

-- Invitations

create policy invites_read
on public.invitations
for select to authenticated
using (public.is_owner(archive_id));

create policy invites_insert
on public.invitations
for insert to authenticated
with check (
  public.is_owner(archive_id)
  and invited_by = (select auth.uid())
);

-- Caregiver-only archive records

do $$
declare
  t text;
begin
  foreach t in array array[
    'people',
    'places',
    'events',
    'photos',
    'photo_metadata',
    'photo_people',
    'event_people',
    'person_relations'
  ]
  loop
    execute format(
      'alter table public.%I enable row level security', t
    );

    execute format(
      'create policy %I on public.%I for select to authenticated
       using (public.is_member(archive_id))',
      t || '_read', t
    );

    execute format(
      'create policy %I on public.%I for insert to authenticated
       with check (public.is_caregiver(archive_id))',
      t || '_ins', t
    );

    execute format(
      'create policy %I on public.%I for update to authenticated
       using (public.is_caregiver(archive_id))
       with check (public.is_caregiver(archive_id))',
      t || '_upd', t
    );

    execute format(
      'create policy %I on public.%I for delete to authenticated
       using (public.is_caregiver(archive_id))',
      t || '_del', t
    );
  end loop;
end $$;

-- Reflections and moments

do $$
declare
  t text;
begin
  foreach t in array array['reflections','moments']
  loop
    execute format(
      'create policy %I on public.%I for select to authenticated
       using (public.is_member(archive_id))',
      t || '_read', t
    );

    execute format(
      'create policy %I on public.%I for insert to authenticated
       with check (
         author_id = (select auth.uid())
         and reviewed_by is null
         and (
           public.is_caregiver(archive_id)
           or (public.is_member(archive_id) and status = ''pending'')
         )
       )',
      t || '_ins', t
    );

    execute format(
      'create policy %I on public.%I for update to authenticated
       using (public.is_caregiver(archive_id))
       with check (public.is_caregiver(archive_id))',
      t || '_upd', t
    );

    execute format(
      'create policy %I on public.%I for delete to authenticated
       using (public.is_caregiver(archive_id))',
      t || '_del', t
    );
  end loop;
end $$;

-- Suggestions

create policy suggestions_read
on public.suggestions
for select to authenticated
using (public.is_caregiver(archive_id));

create policy suggestions_ins
on public.suggestions
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and status = 'pending'
  and (
    public.is_caregiver(archive_id)
    or (
      public.is_member(archive_id)
      and origin in ('primary_user','rule_based')
    )
  )
);

create policy suggestions_upd
on public.suggestions
for update to authenticated
using (public.is_caregiver(archive_id))
with check (public.is_caregiver(archive_id));

-- Prompt dismissals

create policy dismiss_read
on public.prompt_dismissals
for select to authenticated
using (
  user_id = (select auth.uid())
  and public.is_member(archive_id)
);

create policy dismiss_ins
on public.prompt_dismissals
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and public.is_member(archive_id)
);

-- Audit logs

create policy audit_read
on public.audit_logs
for select to authenticated
using (public.is_caregiver(archive_id));

-- No direct write policies for audit logs.


-- Private storage for photographs and audio

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'archive-media',
  'archive-media',
  false,
  15728640,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'audio/webm',
    'audio/mp4',
    'audio/mpeg',
    'audio/ogg'
  ]
)
on conflict (id) do nothing;


-- Members can view files in their own archive

create policy media_read
on storage.objects
for select to authenticated
using (
  bucket_id = 'archive-media'
  and public.is_member(
    public.safe_uuid((storage.foldername(name))[1])
  )
);


-- Caregivers can upload archive photographs and files

create policy media_ins_caregiver
on storage.objects
for insert to authenticated
with check (
  bucket_id = 'archive-media'
  and public.is_caregiver(
    public.safe_uuid((storage.foldername(name))[1])
  )
);


-- Primary users can upload their own new moments

create policy media_ins_moment
on storage.objects
for insert to authenticated
with check (
  bucket_id = 'archive-media'
  and public.is_member(
    public.safe_uuid((storage.foldername(name))[1])
  )
  and (storage.foldername(name))[2] = 'moments'
  and (storage.foldername(name))[3] = (select auth.uid())::text
);


-- Only caregivers can update stored files

create policy media_upd_caregiver
on storage.objects
for update to authenticated
using (
  bucket_id = 'archive-media'
  and public.is_caregiver(
    public.safe_uuid((storage.foldername(name))[1])
  )
);


-- Only caregivers can delete stored files

create policy media_del_caregiver
on storage.objects
for delete to authenticated
using (
  bucket_id = 'archive-media'
  and public.is_caregiver(
    public.safe_uuid((storage.foldername(name))[1])
  )
);
