-- Esquema Sunna Atelier con Row Level Security (RLS) obligatorio por usuario autenticado
create table if not exists public.sunna_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.sunna_workspaces enable row level security;

create policy "Usuarios autenticados gestionan solo su taller"
  on public.sunna_workspaces
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
