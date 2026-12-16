-- Planejador Peregrino: assinaturas do Peregrino Empresas (módulo à parte, veja EMPRESAS.md).
-- Rode uma vez no Supabase em SQL Editor > New query > Run. Pode rodar de novo: o que já existe não muda.
-- Igual à tabela "assinaturas" do Peregrino+: cada pessoa só LÊ a própria linha, e só as funções do servidor escrevem.
-- No Mercado Pago, estas assinaturas têm external_reference "emp:<id da pessoa>".

create table if not exists public.assinaturas_empresas (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plano text not null default 'gratis' check (plano in ('gratis', 'empresas')),
  status text not null default 'inactive',          -- pending, authorized, paused, cancelled, refunded
  periodo text check (periodo in ('mes', 'ano')),
  valido_ate timestamptz,                            -- fim do período já pago
  provedor text not null default 'mercadopago',
  cliente_id text,
  assinatura_id text unique,
  valor numeric,
  ultimo_pagamento timestamptz,
  proxima_cobranca timestamptz,
  atualizado timestamptz not null default now()
);

alter table public.assinaturas_empresas enable row level security;

revoke all on public.assinaturas_empresas from anon, authenticated;
grant select on public.assinaturas_empresas to authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete on public.assinaturas_empresas to service_role;

drop policy if exists "ler a propria assinatura de empresas" on public.assinaturas_empresas;
create policy "ler a propria assinatura de empresas" on public.assinaturas_empresas
  for select to authenticated using ((select auth.uid()) = user_id);
