-- O Peregrino Investidor: assinaturas do Peregrino+.
-- Só precisa rodar quando for ligar a cobrança (veja COBRANCA.md). Rode uma vez no Supabase em SQL Editor > New query > Run.
-- Cada pessoa só consegue LER a própria assinatura. Ninguém consegue criar ou alterar pelo site:
-- quem escreve aqui é só a função do webhook do pagamento (supabase/functions/pagamento-webhook), com a chave secreta do servidor.

create table if not exists public.assinaturas (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plano text not null default 'gratis' check (plano in ('gratis', 'plus')),
  status text not null default 'inactive',          -- pending, authorized, paused, cancelled (os mesmos nomes do Mercado Pago)
  periodo text check (periodo in ('mes', 'ano')),
  valido_ate timestamptz,                            -- fim do período já pago
  provedor text not null default 'mercadopago',
  cliente_id text,                                   -- id de quem paga no Mercado Pago
  assinatura_id text unique,                         -- id da assinatura no meio de pagamento
  atualizado timestamptz not null default now()
);

alter table public.assinaturas enable row level security;

-- Leitura: só a própria linha. Escrita: nenhuma pelo site (sem políticas de insert/update/delete).
revoke all on public.assinaturas from anon, authenticated;
grant select on public.assinaturas to authenticated;
-- As funções do servidor (chave service_role) precisam ler e gravar aqui. Sem isto dá o erro 42501.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.assinaturas to service_role;

drop policy if exists "ler a propria assinatura" on public.assinaturas;
create policy "ler a propria assinatura" on public.assinaturas
  for select to authenticated using ((select auth.uid()) = user_id);

-- Colunas para mostrar o plano ativo no site (valor, último pagamento e próxima cobrança).
-- Pode rodar este arquivo inteiro de novo: o que já existe não muda.
alter table public.assinaturas add column if not exists valor numeric;
alter table public.assinaturas add column if not exists ultimo_pagamento timestamptz;
alter table public.assinaturas add column if not exists proxima_cobranca timestamptz;
