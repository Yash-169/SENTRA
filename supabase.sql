-- Optional: run in Supabase SQL editor, then set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env
create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('lighting','footpath','isolated','help_point','other')),
  lat_cell numeric not null,   -- grid-snapped (~100 m), never raw coordinates
  lng_cell numeric not null,
  note text check (char_length(note) <= 140),
  status text not null default 'open' check (status in ('open','acknowledged','awaiting','resolved','cleared')),
  confirmations int not null default 1,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days',
  status_changed_at timestamptz,
  still_broken int not null default 0,   -- citizen votes that a 'fixed' report is still broken
  reopened_count int not null default 0, -- times citizens reopened it
  moderation text not null default 'pending' check (moderation in ('pending','approved','dismissed')),
  flags int not null default 0,
  clear_votes int not null default 0
);

-- Hackathon demo policy: anyone can read and write. Lock this down before any real use.
alter table reports enable row level security;
create policy "demo read"   on reports for select using (true);
create policy "demo insert" on reports for insert with check (true);
create policy "demo update" on reports for update using (true);
