-- O Peregrino Investidor: números do painel do dono do site (admin.html).
-- Rode uma vez no Supabase em SQL Editor > New query > Run. Pode rodar de novo sem problema.
--
-- Segurança:
--   * A lista "admins" diz quem pode ver o painel. Ninguém consegue ler ou mudar essa lista pelo site.
--   * A função painel_admin() só devolve TOTAIS (contagens e somas), nunca e-mails ou dados de uma pessoa.
--   * Quem não está na lista "admins" recebe "Acesso restrito." e não vê nenhum número.
--
-- Depois de rodar este arquivo, coloque a sua conta na lista (troque pelo e-mail com que você entra no site):
--   insert into public.admins (user_id) select id from auth.users where email = 'SEU-EMAIL-AQUI' on conflict do nothing;

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.painel_admin()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  -- Igual a TESTE_DIAS e INICIO_COBRANCA em index.html e na função "assinatura".
  inicio_cobranca constant timestamptz := '2026-12-12T00:00:00-03:00';
  dias_teste constant int := 30;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  r jsonb;
begin
  if not exists (select 1 from public.admins where user_id = (select auth.uid())) then
    raise exception 'Acesso restrito.' using errcode = '42501';
  end if;

  with base as (
    select
      u.created_at,
      u.email_confirmed_at,
      u.last_sign_in_at,
      p.atualizado as salvou,
      a.status,
      a.periodo,
      a.valor,
      a.ultimo_pagamento,
      greatest(u.created_at, inicio_cobranca) + make_interval(days => dias_teste) as fim_teste,
      -- Mesma regra do site: vale o Peregrino+ até o fim do período pago, mesmo depois de cancelar.
      coalesce(a.plano = 'plus' and case when a.valido_ate is not null then a.valido_ate > now() else a.status = 'authorized' end, false) as pago
    from auth.users u
    left join public.planos p on p.user_id = u.id
    left join public.assinaturas a on a.user_id = u.id
    where u.deleted_at is null and not coalesce(u.is_anonymous, false)
  )
  select jsonb_build_object(
    'atualizado', now(),
    'inscritos', count(*),
    'confirmados', count(*) filter (where email_confirmed_at is not null),
    'novos_hoje', count(*) filter (where (created_at at time zone 'America/Sao_Paulo')::date = hoje),
    'novos_7d', count(*) filter (where created_at > now() - interval '7 days'),
    'novos_30d', count(*) filter (where created_at > now() - interval '30 days'),
    'com_dados', count(*) filter (where salvou is not null),
    'usando_hoje', count(*) filter (where salvou > now() - interval '1 day'),
    'usando_7d', count(*) filter (where salvou > now() - interval '7 days'),
    'ativos_30d', count(*) filter (where greatest(salvou, last_sign_in_at) > now() - interval '30 days'),
    'pagos', count(*) filter (where pago),
    'pagos_mes', count(*) filter (where pago and periodo = 'mes'),
    'pagos_ano', count(*) filter (where pago and periodo = 'ano'),
    'pagos_ainda_no_teste', count(*) filter (where pago and ultimo_pagamento is null and fim_teste > now()),
    'pagos_cancelando', count(*) filter (where pago and status <> 'authorized'),
    'teste', count(*) filter (where not pago and fim_teste > now()),
    'teste_acaba_7d', count(*) filter (where not pago and fim_teste > now() and fim_teste <= now() + interval '7 days'),
    'gratis', count(*) filter (where not pago and fim_teste <= now()),
    'cancelados', count(*) filter (where status in ('cancelled', 'refunded')),
    'receita_mensal', coalesce(sum(case when pago and status = 'authorized' then case when periodo = 'ano' then valor / 12 else valor end end), 0)
  ) into r
  from base;

  -- Cadastros por dia nos últimos 30 dias (horário de Brasília).
  r := r || jsonb_build_object('por_dia', (
    select coalesce(jsonb_agg(jsonb_build_object('dia', d.dia::date, 'n', coalesce(c.n, 0)) order by d.dia), '[]'::jsonb)
    from generate_series(hoje - 29, hoje, interval '1 day') as d(dia)
    left join (
      select (created_at at time zone 'America/Sao_Paulo')::date as dia, count(*) as n
      from auth.users
      where deleted_at is null and not coalesce(is_anonymous, false)
      group by 1
    ) c on c.dia = d.dia::date
  ));
  return r;
end;
$$;

revoke execute on function public.painel_admin() from public, anon;
grant execute on function public.painel_admin() to authenticated;
