-- ==============================================================================
-- FlyCRM Initial Database Schema
-- PostgreSQL / Supabase Migration 0001
-- ==============================================================================

-- Extensions
create extension if not exists "pgcrypto";

-- Custom Enums
do $$ begin
  create type public.user_role as enum ('admin', 'employee');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.follow_up_type as enum ('Call', 'WhatsApp', 'Email', 'Meeting', 'Other');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.follow_up_status as enum ('Pending', 'Completed', 'Cancelled');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.note_type as enum ('internal_note', 'call_note', 'logged_message');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.sync_run_status as enum ('running', 'success', 'partial', 'failed');
exception
  when duplicate_object then null;
end $$;

-- ==============================================================================
-- 1. Profiles (extends auth.users)
-- ==============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  role public.user_role not null default 'employee',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_email_lower_idx on public.profiles (lower(email));
create index if not exists profiles_role_active_idx on public.profiles (role, is_active);

-- ==============================================================================
-- 2. Configurable Lead Statuses
-- ==============================================================================
create table if not exists public.lead_statuses (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  color text not null default '#6366f1',
  sort_order integer not null default 0,
  is_won boolean not null default false,
  is_lost boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Seed default lead statuses (Section 6.2)
insert into public.lead_statuses (name, slug, color, sort_order, is_won, is_lost) values
  ('New', 'new', '#3b82f6', 10, false, false),
  ('Assigned', 'assigned', '#6366f1', 20, false, false),
  ('Contacted', 'contacted', '#0ea5e9', 30, false, false),
  ('Interested', 'interested', '#8b5cf6', 40, false, false),
  ('Follow-up Required', 'follow_up_required', '#f59e0b', 50, false, false),
  ('Not Reachable', 'not_reachable', '#64748b', 60, false, false),
  ('Qualified', 'qualified', '#14b8a6', 70, false, false),
  ('Won / Closed', 'won_closed', '#10b981', 80, true, false),
  ('Lost', 'lost', '#ef4444', 90, false, true),
  ('On Hold', 'on_hold', '#a855f7', 100, false, false)
on conflict (name) do nothing;

-- ==============================================================================
-- 3. Leads
-- ==============================================================================
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  external_id text,
  name text not null,
  phone text not null,
  normalized_phone text not null,
  email text,
  company text,
  source text not null default 'Manual',
  campaign text,
  platform text,
  message text,
  status text not null default 'New' references public.lead_statuses(name) on update cascade,
  assigned_to uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_contacted_at timestamptz,
  next_follow_up_at timestamptz,
  closed_at timestamptz,
  closed_reason text,
  notes text,
  sheet_row_number integer,
  raw_source_data jsonb,
  is_archived boolean not null default false,
  archived_at timestamptz
);

-- Unique external_id when present (Section 7.2 & 12)
create unique index if not exists leads_external_id_unique_idx
  on public.leads (external_id)
  where external_id is not null and btrim(external_id) <> '';

-- Fallback lookup index for normalized_phone + source
create index if not exists leads_normalized_phone_source_idx
  on public.leads (normalized_phone, lower(source));

create index if not exists leads_assigned_to_idx on public.leads (assigned_to) where is_archived = false;
create index if not exists leads_status_idx on public.leads (status) where is_archived = false;
create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_next_follow_up_at_idx on public.leads (next_follow_up_at) where is_archived = false;
create index if not exists leads_phone_idx on public.leads (phone);

-- ==============================================================================
-- 4. Follow-ups
-- ==============================================================================
create table if not exists public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  assigned_to uuid not null references public.profiles(id) on delete restrict,
  created_by uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  follow_up_type public.follow_up_type not null default 'Call',
  message text,
  outcome text,
  follow_up_at timestamptz not null,
  status public.follow_up_status not null default 'Pending',
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists follow_ups_lead_id_idx on public.follow_ups (lead_id);
create index if not exists follow_ups_assigned_to_idx on public.follow_ups (assigned_to);
create index if not exists follow_ups_follow_up_at_idx on public.follow_ups (follow_up_at);
create index if not exists follow_ups_status_idx on public.follow_ups (status);

-- ==============================================================================
-- 5. Lead Notes / Messages (chronological CRM notes & logged messages)
-- ==============================================================================
create table if not exists public.lead_notes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  body text not null,
  note_type public.note_type not null default 'internal_note',
  follow_up_type public.follow_up_type,
  outcome text,
  is_sent_externally boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists lead_notes_lead_id_idx on public.lead_notes (lead_id, created_at desc);

-- ==============================================================================
-- 6. Lead Status History
-- ==============================================================================
create table if not exists public.lead_status_history (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  changed_by uuid references public.profiles(id) on delete set null,
  old_status text,
  new_status text not null,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists lead_status_history_lead_id_idx
  on public.lead_status_history (lead_id, created_at desc);

-- ==============================================================================
-- 7. Activity Logs (Append-only Audit Trail)
-- ==============================================================================
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles(id) on delete set null,
  action_type text not null,
  entity_type text not null,
  entity_id text not null,
  lead_id uuid references public.leads(id) on delete set null,
  summary text not null,
  old_values jsonb,
  new_values jsonb,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists activity_logs_actor_idx on public.activity_logs (actor_user_id, created_at desc);
create index if not exists activity_logs_lead_idx on public.activity_logs (lead_id, created_at desc);
create index if not exists activity_logs_action_idx on public.activity_logs (action_type, created_at desc);
create index if not exists activity_logs_created_at_idx on public.activity_logs (created_at desc);

-- ==============================================================================
-- 8. Google Sheet Integrations & Sync Logs
-- ==============================================================================
create table if not exists public.google_sheet_integrations (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Primary Lead Sheet',
  sheet_url text not null,
  spreadsheet_id text,
  sheet_tab text default 'Sheet1',
  column_mapping jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  last_synced_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sync_logs (
  id uuid primary key default gen_random_uuid(),
  integration_id uuid not null references public.google_sheet_integrations(id) on delete cascade,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  status public.sync_run_status not null default 'running',
  inserted_count integer not null default 0,
  updated_count integer not null default 0,
  skipped_count integer not null default 0,
  error_summary text,
  error_details jsonb,
  created_by uuid references public.profiles(id) on delete set null
);

create index if not exists sync_logs_integration_idx on public.sync_logs (integration_id, started_at desc);

-- ==============================================================================
-- 9. Application Settings
-- ==============================================================================
create table if not exists public.app_settings (
  id uuid primary key default gen_random_uuid(),
  business_name text not null default 'FlyCRM',
  business_timezone text not null default 'Asia/Kolkata',
  follow_up_defaults jsonb not null default '{"defaultType":"Call","defaultReminderHour":10}'::jsonb,
  ui_preferences jsonb not null default '{"celebrateOnWon":true}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.app_settings (business_name, business_timezone)
select 'FlyCRM', 'Asia/Kolkata'
where not exists (select 1 from public.app_settings);

-- ==============================================================================
-- Helper Triggers (updated_at, next_follow_up_at sync, profile provisioning)
-- ==============================================================================
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists set_lead_statuses_updated_at on public.lead_statuses;
create trigger set_lead_statuses_updated_at
  before update on public.lead_statuses
  for each row execute function public.handle_updated_at();

drop trigger if exists set_leads_updated_at on public.leads;
create trigger set_leads_updated_at
  before update on public.leads
  for each row execute function public.handle_updated_at();

drop trigger if exists set_follow_ups_updated_at on public.follow_ups;
create trigger set_follow_ups_updated_at
  before update on public.follow_ups
  for each row execute function public.handle_updated_at();

drop trigger if exists set_lead_notes_updated_at on public.lead_notes;
create trigger set_lead_notes_updated_at
  before update on public.lead_notes
  for each row execute function public.handle_updated_at();

drop trigger if exists set_google_sheet_integrations_updated_at on public.google_sheet_integrations;
create trigger set_google_sheet_integrations_updated_at
  before update on public.google_sheet_integrations
  for each row execute function public.handle_updated_at();

drop trigger if exists set_app_settings_updated_at on public.app_settings;
create trigger set_app_settings_updated_at
  before update on public.app_settings
  for each row execute function public.handle_updated_at();

-- Recalculate leads.next_follow_up_at whenever follow_ups change
create or replace function public.recalculate_lead_next_follow_up()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_lead_id uuid;
  next_ts timestamptz;
begin
  target_lead_id := coalesce(new.lead_id, old.lead_id);

  select min(f.follow_up_at)
    into next_ts
  from public.follow_ups f
  where f.lead_id = target_lead_id
    and f.status = 'Pending';

  update public.leads
     set next_follow_up_at = next_ts
   where id = target_lead_id;

  return coalesce(new, old);
end;
$$;

drop trigger if exists sync_lead_next_follow_up on public.follow_ups;
create trigger sync_lead_next_follow_up
  after insert or update or delete on public.follow_ups
  for each row execute function public.recalculate_lead_next_follow_up();

-- Provision a profile row automatically when an auth user is created.
-- Always defaults role to 'employee' unless explicitly updated by service role/admin.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role, is_active)
  values (
    new.id,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    new.email,
    'employee',
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();
