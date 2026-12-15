-- Planejador Peregrino: mensagens da bolha "Sugestões e bugs".
-- Rode uma vez no Supabase em SQL Editor > New query > Run.
-- Qualquer pessoa (com ou sem conta) pode ENVIAR uma mensagem; ninguém consegue LER pelo site.
-- Para ler as mensagens, abra o Supabase em Table Editor > feedback.

create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  criado timestamptz not null default now(),
  tipo text not null check (tipo in ('sugestao', 'ideia', 'bug')),
  mensagem text not null check (char_length(mensagem) between 3 and 2000),
  contato text check (char_length(contato) <= 200),
  pagina text check (char_length(pagina) <= 300),
  aparelho text check (char_length(aparelho) <= 400),
  lido boolean not null default false
);

alter table public.feedback enable row level security;

-- Só permite inserir (enviar). Sem permissão de ler, alterar ou apagar pelo site.
revoke all on public.feedback from anon, authenticated;
grant insert (tipo, mensagem, contato, pagina, aparelho) on public.feedback to anon, authenticated;

drop policy if exists "qualquer pessoa envia feedback" on public.feedback;
create policy "qualquer pessoa envia feedback" on public.feedback
  for insert to anon, authenticated with check (lido = false);

-- Proteção contra spam: até 5 mensagens a cada 10 minutos por conta, 10 a cada 10 minutos somando quem está sem conta, e 5.000 guardadas.
alter table public.feedback add column if not exists user_id uuid default auth.uid() references auth.users (id) on delete set null;

create or replace function public.feedback_limite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.user_id := (select auth.uid());
  if new.user_id is not null then
    if (select count(*) from public.feedback where user_id = new.user_id and criado > now() - interval '10 minutes') >= 5 then
      raise exception 'Muitas mensagens agora. Tente mais tarde.';
    end if;
  elsif (select count(*) from public.feedback where user_id is null and criado > now() - interval '10 minutes') >= 10 then
    raise exception 'Muitas mensagens agora. Tente mais tarde.';
  end if;
  if (select count(*) from public.feedback) >= 5000 then
    raise exception 'Limite de mensagens atingido.';
  end if;
  return new;
end;
$$;
revoke execute on function public.feedback_limite() from public, anon, authenticated;

drop trigger if exists feedback_limite on public.feedback;
create trigger feedback_limite before insert on public.feedback
  for each row execute function public.feedback_limite();
