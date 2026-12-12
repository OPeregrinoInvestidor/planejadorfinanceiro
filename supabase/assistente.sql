-- O Peregrino Investidor: limites do assistente com IA.
-- Rode uma vez no Supabase em SQL Editor > New query > Run (depois do schema.sql).

-- Quantas perguntas cada pessoa fez em cada dia (horário de Brasília).
create table if not exists public.ia_uso (
  user_id uuid not null references auth.users (id) on delete cascade,
  dia date not null,
  perguntas int not null default 0,
  primary key (user_id, dia)
);
alter table public.ia_uso enable row level security;
-- Sem políticas: ninguém lê ou altera direto pelo site; só a função abaixo mexe aqui.

-- Para uma futura versão paga: quem estiver aqui (com "ate" no futuro) ganha um limite maior.
-- Hoje fica vazia. Para dar acesso a alguém: insert into public.ia_assinantes values ('<id do usuário>', '2027-12-31');
create table if not exists public.ia_assinantes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  ate date not null
);
alter table public.ia_assinantes enable row level security;

-- Conta uma pergunta da pessoa logada e diz se ela ainda pode perguntar hoje.
-- Os limites ficam aqui dentro, então ninguém consegue mudá-los pelo site.
create or replace function public.ia_registrar_pergunta()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  limite_gratis   int := 10;   -- perguntas por dia, por pessoa
  limite_assinante int := 50;  -- perguntas por dia, para quem estiver em ia_assinantes
  limite_site     int := 200;  -- perguntas por dia somando todo mundo (protege a sua conta da Anthropic)
  quem uuid := (select auth.uid());
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  limite int;
  total_site int;
  usadas int;
begin
  if quem is null then
    return jsonb_build_object('permitido', false, 'motivo', 'login');
  end if;

  limite := case when exists (select 1 from public.ia_assinantes a where a.user_id = quem and a.ate >= hoje)
                 then limite_assinante else limite_gratis end;

  select coalesce(sum(perguntas), 0) into total_site from public.ia_uso where dia = hoje;
  if total_site >= limite_site then
    return jsonb_build_object('permitido', false, 'motivo', 'site', 'limite', limite);
  end if;

  insert into public.ia_uso as u (user_id, dia, perguntas) values (quem, hoje, 1)
  on conflict (user_id, dia) do update set perguntas = u.perguntas + 1
  returning perguntas into usadas;

  if usadas > limite then
    update public.ia_uso set perguntas = limite where user_id = quem and dia = hoje;
    return jsonb_build_object('permitido', false, 'motivo', 'pessoa', 'limite', limite);
  end if;

  return jsonb_build_object('permitido', true, 'limite', limite, 'restantes', limite - usadas);
end;
$$;

revoke execute on function public.ia_registrar_pergunta() from public, anon;
grant execute on function public.ia_registrar_pergunta() to authenticated;
