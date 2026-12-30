-- Planejador Peregrino: acesso às aulas, alunos liberados por CPF, aulas ao vivo e conteúdo (veja AULAS.md).
-- Rode no Supabase em SQL Editor > New query > Run. Pode rodar de novo: o que já existe não muda.
--
-- Quem entra na área de estudos:
--   1. quem assina o Peregrino Estudioso (assinaturas.aulas_ate no futuro), pela própria conta, sem CPF;
--   2. quem o professor liberou pelo CPF e confirmou o CPF na própria conta;
--   3. o professor (tabela aulas_professores).
-- Ninguém lê CPF pelo site, a não ser o professor. Quem digita um CPF recebe sempre a mesma resposta,
-- para não dar para descobrir se o CPF de outra pessoa está na lista.

-- ---------- o terceiro plano, na mesma tabela do Peregrino+ ----------
alter table public.assinaturas drop constraint if exists assinaturas_plano_check;
alter table public.assinaturas add constraint assinaturas_plano_check check (plano in ('gratis', 'plus', 'estudos'));
-- Até quando as aulas valem. Fica guardado mesmo se a pessoa trocar para o Peregrino+ com período já pago.
alter table public.assinaturas add column if not exists aulas_ate timestamptz;

-- ---------- tabelas ----------
create table if not exists public.aulas_professores (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- Alunos liberados pelo professor. O CPF fica preso a uma conta só.
create table if not exists public.aulas_alunos (
  cpf text primary key check (cpf ~ '^[0-9]{11}$'),
  nome text not null default '' check (length(nome) <= 120),
  user_id uuid unique references auth.users (id) on delete cascade,
  confirmado boolean not null default false,        -- a pessoa já digitou este CPF na conta dela
  valido_ate date,                                  -- vazio: sem data para acabar
  criado timestamptz not null default now()
);

-- Quem digitou um CPF e espera o professor confirmar (um pedido por conta).
create table if not exists public.aulas_pedidos (
  user_id uuid primary key references auth.users (id) on delete cascade,
  cpf text check (cpf ~ '^[0-9]{11}$'),             -- vazio: pedido recusado ou já resolvido
  nome text not null default '' check (length(nome) <= 120),
  dia date not null default current_date,
  tentativas int not null default 0,
  criado timestamptz not null default now()
);

create table if not exists public.aulas_ao_vivo (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (length(titulo) between 1 and 160),
  modulo smallint check (modulo between 1 and 12),
  inicio timestamptz not null,
  duracao_min int not null default 60 check (duracao_min between 10 and 480),
  link text check (link is null or (link ~ '^https://' and length(link) <= 500))
);

-- Textos das aulas, questões e dicionário. O conteúdo não vai para o GitHub, que é público.
create table if not exists public.aulas_conteudo (
  chave text primary key,
  dados jsonb not null
);

alter table public.aulas_professores enable row level security;
alter table public.aulas_alunos enable row level security;
alter table public.aulas_pedidos enable row level security;
alter table public.aulas_ao_vivo enable row level security;
alter table public.aulas_conteudo enable row level security;
revoke all on public.aulas_professores, public.aulas_alunos, public.aulas_pedidos, public.aulas_ao_vivo, public.aulas_conteudo from anon, authenticated;

-- ---------- quem pode o quê ----------
create or replace function public.aulas_professor() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.aulas_professores p where p.user_id = (select auth.uid()))
$$;

create or replace function public.aulas_tem_acesso() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.aulas_professor()
    or exists (select 1 from public.assinaturas a where a.user_id = (select auth.uid()) and a.aulas_ate > now())
    or exists (select 1 from public.aulas_alunos l where l.user_id = (select auth.uid()) and l.confirmado
               and (l.valido_ate is null or l.valido_ate >= (now() at time zone 'America/Sao_Paulo')::date))
$$;

-- Só quem tem acesso lê o conteúdo e as aulas ao vivo (com o link da sala). Só o professor marca aulas.
grant select on public.aulas_conteudo to authenticated;
drop policy if exists "aluno le o conteudo" on public.aulas_conteudo;
create policy "aluno le o conteudo" on public.aulas_conteudo for select to authenticated using ((select public.aulas_tem_acesso()));

grant select, insert, update, delete on public.aulas_ao_vivo to authenticated;
-- A função "avisos" precisa saber quem é o professor para avisá-lo de uma assinatura nova.
grant select on public.aulas_professores to service_role;
drop policy if exists "aluno ve as aulas ao vivo" on public.aulas_ao_vivo;
create policy "aluno ve as aulas ao vivo" on public.aulas_ao_vivo for select to authenticated using ((select public.aulas_tem_acesso()));
drop policy if exists "professor cria aula" on public.aulas_ao_vivo;
create policy "professor cria aula" on public.aulas_ao_vivo for insert to authenticated with check ((select public.aulas_professor()));
drop policy if exists "professor muda aula" on public.aulas_ao_vivo;
create policy "professor muda aula" on public.aulas_ao_vivo for update to authenticated using ((select public.aulas_professor())) with check ((select public.aulas_professor()));
drop policy if exists "professor apaga aula" on public.aulas_ao_vivo;
create policy "professor apaga aula" on public.aulas_ao_vivo for delete to authenticated using ((select public.aulas_professor()));

-- ---------- funções do aluno ----------
create or replace function public.aulas_cpf_ok(p text) returns boolean
language plpgsql immutable set search_path = '' as $$
declare s int; d int; n int;
begin
  if p is null or p !~ '^[0-9]{11}$' or p = repeat(left(p, 1), 11) then return false; end if;
  foreach n in array array[9, 10] loop
    s := 0;
    for i in 1..n loop s := s + substr(p, i, 1)::int * (n + 2 - i); end loop;
    d := (s * 10) % 11; if d = 10 then d := 0; end if;
    if d <> substr(p, n + 1, 1)::int then return false; end if;
  end loop;
  return true;
end $$;

-- A situação da própria conta.
create or replace function public.aulas_acesso() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'acesso', public.aulas_tem_acesso(),
    'professor', public.aulas_professor(),
    'pedido', exists (select 1 from public.aulas_pedidos p where p.user_id = (select auth.uid()) and p.cpf is not null))
$$;

-- A pessoa digita o CPF. Se o professor já ligou este CPF à conta dela, abre na hora. Em qualquer outro caso, vira um pedido
-- e a resposta é sempre a mesma, esteja o CPF na lista ou não. No máximo 5 tentativas por dia.
create or replace function public.aulas_pedir(p_cpf text, p_nome text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := (select auth.uid()); c text := regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g'); n int;
begin
  if u is null then raise exception 'sem login'; end if;
  if not public.aulas_cpf_ok(c) then return jsonb_build_object('erro', 'cpf'); end if;
  insert into public.aulas_pedidos as p (user_id, tentativas) values (u, 1)
    on conflict (user_id) do update set
      tentativas = case when p.dia = current_date then p.tentativas + 1 else 1 end, dia = current_date
    returning tentativas into n;
  if n > 5 then return jsonb_build_object('erro', 'limite'); end if;
  update public.aulas_alunos set confirmado = true where cpf = c and user_id = u;
  if found then
    update public.aulas_pedidos set cpf = null where user_id = u;
  else
    update public.aulas_pedidos set cpf = c, nome = left(trim(coalesce(p_nome, '')), 120), criado = now() where user_id = u;
  end if;
  return jsonb_build_object('ok', true, 'acesso', public.aulas_tem_acesso());
end $$;

-- ---------- funções do professor (aba Alunos) ----------
create or replace function public.aulas_lista() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.aulas_professor() then raise exception 'só o professor'; end if;
  return jsonb_build_object(
    'alunos', (select coalesce(jsonb_agg(jsonb_build_object('cpf', l.cpf, 'nome', l.nome, 'email', u.email, 'confirmado', l.confirmado, 'ate', l.valido_ate) order by l.criado desc), '[]')
      from public.aulas_alunos l left join auth.users u on u.id = l.user_id),
    'pedidos', (select coalesce(jsonb_agg(jsonb_build_object('id', p.user_id, 'cpf', p.cpf, 'nome', p.nome, 'email', u.email, 'criado', p.criado,
        'confere', exists (select 1 from public.aulas_alunos l where l.cpf = p.cpf and l.user_id is null),
        'outra', exists (select 1 from public.aulas_alunos l where l.cpf = p.cpf and l.user_id is not null and l.user_id <> p.user_id)) order by p.criado), '[]')
      from public.aulas_pedidos p join auth.users u on u.id = p.user_id where p.cpf is not null),
    'assinantes', (select coalesce(jsonb_agg(jsonb_build_object('email', u.email, 'ate', a.aulas_ate, 'status', a.status) order by a.aulas_ate desc), '[]')
      from public.assinaturas a join auth.users u on u.id = a.user_id where a.aulas_ate > now()));
end $$;

-- Põe um CPF na lista. Com o e-mail de uma conta que já existe, liga o CPF a ela: a pessoa só confirma o CPF e entra.
create or replace function public.aulas_liberar(p_cpf text, p_nome text, p_email text, p_ate date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c text := regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g'); u uuid;
begin
  if not public.aulas_professor() then raise exception 'só o professor'; end if;
  if not public.aulas_cpf_ok(c) then return jsonb_build_object('erro', 'cpf'); end if;
  if coalesce(trim(p_email), '') <> '' then
    select id into u from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  end if;
  if u is not null and exists (select 1 from public.aulas_alunos where user_id = u and cpf <> c) then return jsonb_build_object('erro', 'conta'); end if;
  insert into public.aulas_alunos as l (cpf, nome, user_id, valido_ate) values (c, left(trim(coalesce(p_nome, '')), 120), u, p_ate)
    on conflict (cpf) do update set
      nome = excluded.nome, valido_ate = excluded.valido_ate,
      confirmado = l.confirmado and (excluded.user_id is null or excluded.user_id = l.user_id),
      user_id = coalesce(excluded.user_id, l.user_id);
  -- Se esta mesma conta já tinha digitado este CPF, entra direto.
  if u is not null then
    update public.aulas_alunos l set confirmado = true where l.cpf = c and exists (select 1 from public.aulas_pedidos p where p.user_id = u and p.cpf = c);
    if found then update public.aulas_pedidos set cpf = null where user_id = u; end if;
  end if;
  return jsonb_build_object('ok', true, 'conta', u is not null);
end $$;

-- Aceita ou recusa um pedido. Aceitar liga o CPF do pedido à conta que pediu.
create or replace function public.aulas_responder(p_user uuid, p_cpf text, p_aceitar boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.aulas_pedidos;
begin
  if not public.aulas_professor() then raise exception 'só o professor'; end if;
  select * into r from public.aulas_pedidos where user_id = p_user and cpf = p_cpf for update;
  if not found then return jsonb_build_object('erro', 'mudou'); end if;
  if p_aceitar then
    if exists (select 1 from public.aulas_alunos where cpf = r.cpf and user_id is not null and user_id <> p_user) then return jsonb_build_object('erro', 'outra'); end if;
    delete from public.aulas_alunos where user_id = p_user and cpf <> r.cpf;
    insert into public.aulas_alunos as l (cpf, nome, user_id, confirmado) values (r.cpf, r.nome, p_user, true)
      on conflict (cpf) do update set user_id = p_user, confirmado = true, nome = case when l.nome = '' then excluded.nome else l.nome end;
  end if;
  update public.aulas_pedidos set cpf = null where user_id = p_user;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.aulas_remover(p_cpf text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.aulas_professor() then raise exception 'só o professor'; end if;
  delete from public.aulas_alunos where cpf = p_cpf;
end $$;

-- O Supabase libera funções novas para todos por padrão: aqui só quem está logado pode chamar.
revoke all on function public.aulas_professor(), public.aulas_tem_acesso(), public.aulas_cpf_ok(text), public.aulas_acesso(), public.aulas_pedir(text, text),
  public.aulas_lista(), public.aulas_liberar(text, text, text, date), public.aulas_responder(uuid, text, boolean), public.aulas_remover(text) from public, anon;
grant execute on function public.aulas_professor(), public.aulas_tem_acesso(), public.aulas_acesso(), public.aulas_pedir(text, text),
  public.aulas_lista(), public.aulas_liberar(text, text, text, date), public.aulas_responder(uuid, text, boolean), public.aulas_remover(text) to authenticated;

-- ---------- quem é o professor (troque pelo e-mail da conta do Ramon no site e rode só esta linha) ----------
-- insert into public.aulas_professores select id from auth.users where lower(email) = lower('EMAIL_DO_RAMON') on conflict do nothing;
