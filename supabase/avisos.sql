-- Planejador Peregrino: avisos (notificações no celular e no computador).
-- Rode uma vez no Supabase em SQL Editor > New query > Run. Pode rodar de novo: o que já existe não muda.
-- Como ligar tudo, passo a passo: AVISOS.md.

-- O que cada pessoa quer receber e em que horário (um por conta).
create table if not exists public.avisos (
  user_id uuid primary key references auth.users (id) on delete cascade,
  gastos boolean not null default true,     -- "Já anotou seus gastos hoje?" (só se ainda não anotou nada no dia)
  acertos boolean not null default true,    -- parcelas e contas divididas que vencem hoje, que venceram ontem e o resumo de segunda
  mes boolean not null default true,        -- dia 1: montar o orçamento do mês
  hora smallint not null default 20 check (hora between 0 and 23),
  fuso text not null default 'America/Sao_Paulo',
  enviados jsonb not null default '{}'::jsonb,  -- último dia (no fuso da pessoa) em que cada aviso foi enviado
  atualizado timestamptz not null default now()
);

-- Os aparelhos que ligaram os avisos (um celular, um computador...). Os dados vêm do navegador (PushSubscription).
create table if not exists public.avisos_aparelhos (
  endpoint text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  criado timestamptz not null default now()
);
create index if not exists avisos_aparelhos_user on public.avisos_aparelhos (user_id);

alter table public.avisos enable row level security;
alter table public.avisos_aparelhos enable row level security;

-- Preferências: cada pessoa lê e muda só as próprias. A coluna "enviados" é só do servidor.
revoke all on public.avisos from anon, authenticated;
grant select, delete on public.avisos to authenticated;
grant insert (user_id, gastos, acertos, mes, hora, fuso, atualizado) on public.avisos to authenticated;
grant update (user_id, gastos, acertos, mes, hora, fuso, atualizado) on public.avisos to authenticated;

drop policy if exists "ler os proprios avisos" on public.avisos;
create policy "ler os proprios avisos" on public.avisos for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "criar os proprios avisos" on public.avisos;
create policy "criar os proprios avisos" on public.avisos for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "mudar os proprios avisos" on public.avisos;
create policy "mudar os proprios avisos" on public.avisos for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "apagar os proprios avisos" on public.avisos;
create policy "apagar os proprios avisos" on public.avisos for delete to authenticated using ((select auth.uid()) = user_id);

-- Aparelhos: o site não mexe direto na tabela, só pelas duas funções abaixo.
revoke all on public.avisos_aparelhos from anon, authenticated;

-- Liga os avisos neste aparelho para quem está logado. Se o aparelho era de outra conta (alguém saiu e outra pessoa entrou), passa para a conta atual.
create or replace function public.avisos_registrar(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then raise exception 'sem login'; end if;
  if p_endpoint !~ '^https://(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)/' or length(p_endpoint) > 1000 or length(p_p256dh) > 200 or length(p_auth) > 100 then raise exception 'aparelho inválido'; end if;
  insert into public.avisos_aparelhos (endpoint, user_id, p256dh, auth) values (p_endpoint, (select auth.uid()), p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, criado = now();
end;
$$;

-- Desliga os avisos neste aparelho (só apaga se o aparelho for da conta logada).
create or replace function public.avisos_remover(p_endpoint text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.avisos_aparelhos where endpoint = p_endpoint and user_id = (select auth.uid());
$$;

revoke execute on function public.avisos_registrar(text, text, text) from public, anon;
revoke execute on function public.avisos_remover(text) from public, anon;
grant execute on function public.avisos_registrar(text, text, text) to authenticated;
grant execute on function public.avisos_remover(text) to authenticated;

-- A função "avisos" (servidor, chave service_role) lê e grava aqui.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.avisos, public.avisos_aparelhos to service_role;
grant select on public.planos to service_role;

-- As chaves dos avisos podem ficar no cofre do Supabase (Vault) em vez dos segredos da função:
-- avisos_vapid_publica, avisos_vapid_privada e avisos_segredo. Só o servidor (service_role) consegue ler.
create or replace function public.avisos_chaves()
returns table (pub text, priv text, seg text)
language sql
security definer
set search_path = ''
as $$
  select
    (select decrypted_secret from vault.decrypted_secrets where name = 'avisos_vapid_publica'),
    (select decrypted_secret from vault.decrypted_secrets where name = 'avisos_vapid_privada'),
    (select decrypted_secret from vault.decrypted_secrets where name = 'avisos_segredo');
$$;
revoke execute on function public.avisos_chaves() from public, anon, authenticated;
grant execute on function public.avisos_chaves() to service_role;
