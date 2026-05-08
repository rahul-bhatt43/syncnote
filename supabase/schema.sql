-- ============================================================
-- SyncNote — Supabase Schema
-- Run this in the Supabase SQL editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ── Notes table ────────────────────────────────────────────

create table if not exists notes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  content text not null default '',
  tags text[] not null default '{}',
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  synced_at timestamptz
);

-- ── Todos table ────────────────────────────────────────────

create table if not exists todos (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null default '',
  done boolean not null default false,
  pinned boolean not null default false,
  due_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── Row Level Security ────────────────────────────────────

alter table notes enable row level security;
alter table todos enable row level security;

-- Notes policies
create policy "Users can read own notes"
  on notes for select using (auth.uid() = user_id);

create policy "Users can insert own notes"
  on notes for insert with check (auth.uid() = user_id);

create policy "Users can update own notes"
  on notes for update using (auth.uid() = user_id);

create policy "Users can delete own notes"
  on notes for delete using (auth.uid() = user_id);

-- Todos policies
create policy "Users can read own todos"
  on todos for select using (auth.uid() = user_id);

create policy "Users can insert own todos"
  on todos for insert with check (auth.uid() = user_id);

create policy "Users can update own todos"
  on todos for update using (auth.uid() = user_id);

create policy "Users can delete own todos"
  on todos for delete using (auth.uid() = user_id);

-- ── Indexes ────────────────────────────────────────────────

create index if not exists idx_notes_user_updated on notes(user_id, updated_at desc);
create index if not exists idx_todos_user_created on todos(user_id, created_at asc);

-- ── Auto-update updated_at ────────────────────────────────

create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger notes_updated_at
  before update on notes
  for each row execute function update_updated_at();

create trigger todos_updated_at
  before update on todos
  for each row execute function update_updated_at();

-- ── Realtime ──────────────────────────────────────────────
-- After running this SQL, go to:
-- Supabase Dashboard → Database → Replication
-- and enable realtime for the `notes` and `todos` tables.
