-- The class sites' database on Neon: roles, sign-in, and this site's own tables.
-- The assessment forms app keeps its tables in its own neon/schema.sql; run this file first.
-- Run both with `npm run neon:schema`. Safe to re-run.
--
-- The browser never reaches the database. The server routes in server/app.ts connect as
-- viewer_app, which does not own the tables, so row level security applies to it: each
-- request names its session (app.session), and the database decides what that session may
-- read or change. A mistake in a route therefore still returns nothing private.

create extension if not exists pgcrypto;

-- ---------- roles (neon/setup.mjs gives them their passwords) ----------

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'viewer_app') then create role viewer_app login noinherit; end if;
  if not exists (select 1 from pg_roles where rolname = 'forms_app') then create role forms_app login noinherit; end if;
end $$;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema public to viewer_app, forms_app;
grant usage on schema private to viewer_app;

-- ---------- sign-in ----------

-- Who may edit: only emails listed here.
create table if not exists admins (
  email text primary key
);

-- Accounts that can sign in at /edit. The code is stored as a scrypt hash (npm run set-code).
create table if not exists private.accounts (
  email      text primary key,
  code_hash  text,                    -- null until a code is set; the emailed link works without one
  set_at     timestamptz
);

-- Only hashes of the random tokens are stored, so a copy of this table signs nobody in.
create table if not exists private.sessions (
  token_hash text primary key,
  email      text not null references private.accounts(email) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists private.sign_in_links (
  token_hash text primary key,
  email      text not null references private.accounts(email) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

-- Wrong codes, for rate limiting.
create table if not exists private.sign_in_attempts (
  id  bigserial primary key,
  key text not null,                  -- caller IP
  at  timestamptz not null default now()
);
create index if not exists sign_in_attempts_at on private.sign_in_attempts (at);

grant select on private.accounts to viewer_app;
grant select, insert, delete on private.sessions, private.sign_in_links to viewer_app;
grant select, insert, delete on private.sign_in_attempts to viewer_app;
grant usage on sequence private.sign_in_attempts_id_seq to viewer_app;

-- The email of the request's session, or null. app.session is the token's SHA-256, set per transaction.
create or replace function private.session_email() returns text
  language sql stable security definer set search_path = '' as $$
  select s.email from private.sessions s
  where s.token_hash = nullif(current_setting('app.session', true), '') and s.expires_at > now()
$$;

create or replace function public.is_admin() returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where a.email = lower(private.session_email()))
$$;

-- Stricter than is_admin(): also the one account that may see private courses.
create or replace function public.is_owner() returns boolean
  language sql stable security definer set search_path = '' as $$
  select public.is_admin() and lower(private.session_email()) = 'kevin@orpiment.studio'
$$;

revoke all on function private.session_email(), public.is_admin(), public.is_owner() from public;
grant execute on function private.session_email(), public.is_owner() to viewer_app;
grant execute on function public.is_admin() to viewer_app, forms_app;

-- ---------- showcases ----------

create table if not exists showcases (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  title       text not null,
  label_a     text not null default 'a',      -- caption under the first site of each pair
  label_b     text not null default 'b',      -- caption under the second
  is_default  boolean not null default false,
  created_at  timestamptz not null default now(),
  due_date    date,
  term        text not null default '',       -- e.g. F26
  slots       integer not null default 2 check (slots in (1, 2)), -- sites per student
  tile        integer not null default 22     -- flow-gallery tile size (rem)
);
create unique index if not exists showcases_one_default on showcases (is_default) where is_default;

create table if not exists entries (
  id           uuid primary key default gen_random_uuid(),
  showcase_id  uuid not null references showcases(id) on delete cascade,
  name         text not null,                 -- student / group label
  url_a        text not null default '',
  url_b        text not null default '',
  sort         integer not null default 0,
  created_at   timestamptz not null default now(),
  rot_a        integer not null default 0,    -- display rotation (0/90/180/270) for images
  rot_b        integer not null default 0
);
create index if not exists entries_showcase_sort on entries (showcase_id, sort);

-- ---------- releases: students' written permission to show their work ----------
-- Sent from /release (signed out). Holds student emails: a student on the roster may add a row;
-- only an admin may read or change them.

create table if not exists releases (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  course text not null,
  term text not null,
  name text not null,
  email text not null,
  choice text not null check (choice in ('full','first','anonymous','none')),
  show_on_viewer boolean not null default false,
  show_in_program boolean not null default false,
  agreed_name text not null,
  agreed_on date not null default current_date,
  withdrawn_at timestamptz,
  constraint releases_none_shows_nothing
    check (choice <> 'none' or (not show_on_viewer and not show_in_program)),
  constraint releases_gwu_email check (email ~* '^[^[:space:]@]+@(gwmail\.)?gwu\.edu$'),
  constraint releases_lengths check (
    char_length(email) <= 254 and char_length(name) between 1 and 200
    and char_length(agreed_name) between 1 and 200
    and char_length(course) <= 40 and char_length(term) <= 10)
);
create index if not exists releases_created on releases (created_at desc);

-- Students who may send a release. Add one with
--   insert into private.roster (email) values ('netid@gwu.edu');
create table if not exists private.roster (
  email text primary key,            -- lowercase
  added_at timestamptz not null default now()
);

-- A student's GWU id (before the @) matches at either @gwu.edu or @gwmail.gwu.edu.
create or replace function private.on_roster(e text) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.roster r
    where split_part(r.email, '@', 1) = split_part(lower(e), '@', 1)
      and split_part(r.email, '@', 2) in ('gwu.edu', 'gwmail.gwu.edu'))
$$;
revoke all on function private.on_roster(text) from public;
grant execute on function private.on_roster(text) to viewer_app;

-- ---------- private courses: only the owner's account can read them ----------
-- No course, person or work is named here: this file is public.

create table if not exists private_courses (
  slug text primary key,
  code text not null default '',
  title text not null,
  term text not null default '',
  description text,
  sort integer not null default 0,
  assignments jsonb not null default '[]'  -- PrivateAssignment[] in src/lib/privateCourses.ts
);
alter table private_courses add column if not exists assignments jsonb not null default '[]';

create table if not exists private_work (
  id uuid primary key default gen_random_uuid(),
  course text not null references private_courses(slug) on delete cascade,
  slug text not null,
  name text not null,
  title text,
  sections jsonb not null default '[]',  -- PrivateSection[] in src/lib/privateCourses.ts
  sort integer not null default 0,
  unique (course, slug)
);

-- ---------- row level security ----------

alter table admins          enable row level security;
alter table showcases       enable row level security;
alter table entries         enable row level security;
alter table releases        enable row level security;
alter table private_courses enable row level security;
alter table private_work    enable row level security;

grant select on admins, private_courses, private_work to viewer_app;
grant select, insert, update, delete on showcases, entries to viewer_app;
grant select, delete on releases to viewer_app;
-- Only the form's own columns, and only the withdrawal date afterwards: no forged dates or ids.
grant insert (course, term, name, email, choice, show_on_viewer, show_in_program, agreed_name) on releases to viewer_app;
grant update (withdrawn_at) on releases to viewer_app;

drop policy if exists "public read showcases" on showcases;
create policy "public read showcases" on showcases for select to viewer_app using (true);
drop policy if exists "admins write showcases" on showcases;
create policy "admins write showcases" on showcases for all to viewer_app using (is_admin()) with check (is_admin());

drop policy if exists "public read entries" on entries;
create policy "public read entries" on entries for select to viewer_app using (true);
drop policy if exists "admins write entries" on entries;
create policy "admins write entries" on entries for all to viewer_app using (is_admin()) with check (is_admin());

drop policy if exists "admins read admins" on admins;
create policy "admins read admins" on admins for select to viewer_app using (is_admin());

drop policy if exists "students submit releases" on releases;
create policy "students submit releases" on releases for insert to viewer_app
  with check (withdrawn_at is null and (private.on_roster(email) or is_admin()));
drop policy if exists "admins read releases" on releases;
create policy "admins read releases" on releases for select to viewer_app using (is_admin());
drop policy if exists "admins update releases" on releases;
create policy "admins update releases" on releases for update to viewer_app using (is_admin()) with check (is_admin());
drop policy if exists "admins delete releases" on releases;
create policy "admins delete releases" on releases for delete to viewer_app using (is_admin());

drop policy if exists "owner reads private courses" on private_courses;
create policy "owner reads private courses" on private_courses for select to viewer_app using (is_owner());
drop policy if exists "owner reads private work" on private_work;
create policy "owner reads private work" on private_work for select to viewer_app using (is_owner());

-- ---------- the move from Supabase ----------
-- One row once the live sites use this database. neon/copy.mjs then refuses to run, so a late
-- copy can't overwrite new work.
create table if not exists private.went_live (
  id int primary key default 1 check (id = 1),
  at timestamptz not null default now()
);
