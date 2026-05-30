-- Create board and note tables for the static digital scrapboard MVP

create extension if not exists pgcrypto;

create table if not exists boards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  title text not null default 'My Scrapboard',
  description text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists boards_owner_id_idx on boards(owner_id);

create table if not exists notes (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references boards(id) on delete cascade,
  content text,
  image_url text,
  theme text not null default 'yellow',
  x int not null default 40,
  y int not null default 40,
  width int not null default 260,
  height int not null default 180,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists notes_board_id_idx on notes(board_id);

-- Enable row-level security for Supabase auth
alter table if exists boards enable row level security;
alter table if exists notes enable row level security;

create policy if not exists "Boards are visible to owner" on boards
  for select using (auth.uid() = owner_id);
create policy if not exists "Boards are editable by owner" on boards
  for insert with check (auth.uid() = owner_id);
create policy if not exists "Boards are updateable by owner" on boards
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy if not exists "Boards are deletable by owner" on boards
  for delete using (auth.uid() = owner_id);

create policy if not exists "Notes are visible to board owner" on notes
  for select using (
    exists (select 1 from boards where boards.id = board_id and boards.owner_id = auth.uid())
  );
create policy if not exists "Notes are insertable by board owner" on notes
  for insert with check (
    exists (select 1 from boards where boards.id = board_id and boards.owner_id = auth.uid())
  );
create policy if not exists "Notes are updateable by board owner" on notes
  for update using (
    exists (select 1 from boards where boards.id = board_id and boards.owner_id = auth.uid())
  ) with check (
    exists (select 1 from boards where boards.id = board_id and boards.owner_id = auth.uid())
  );
create policy if not exists "Notes are deletable by board owner" on notes
  for delete using (
    exists (select 1 from boards where boards.id = board_id and boards.owner_id = auth.uid())
  );
