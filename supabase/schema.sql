-- O Peregrino Investidor: tabela com os dados de cada pessoa.
-- Rode uma vez no Supabase em SQL Editor > New query > Run.

create table if not exists public.planos (
  user_id uuid primary key references auth.users (id) on delete cascade,
  dados jsonb not null,
  atualizado timestamptz not null default now()
);

-- Permite que usuários logados usem a tabela (as regras abaixo limitam a cada um).
grant select, insert, update, delete on public.planos to authenticated;

-- Cada pessoa só enxerga e altera a própria linha.
alter table public.planos enable row level security;

create policy "ler o proprio plano" on public.planos
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "criar o proprio plano" on public.planos
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "atualizar o proprio plano" on public.planos
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "apagar o proprio plano" on public.planos
  for delete to authenticated using ((select auth.uid()) = user_id);
