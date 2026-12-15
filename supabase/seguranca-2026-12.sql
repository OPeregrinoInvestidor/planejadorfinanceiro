-- Planejador Peregrino: ajustes de segurança (dezembro de 2026).
-- Rode uma vez no Supabase em SQL Editor > New query > Run. Pode rodar de novo.

-- 1) Excluir a conta agora passa pela função "assinatura", que cancela o Peregrino+ no Mercado Pago antes de apagar a conta.
--    A função antiga deixa de ser chamada pelo site (assim ninguém exclui a conta e continua sendo cobrado).
revoke execute on function public.excluir_conta() from public, anon, authenticated;

-- 2) Avisos: só aceita aparelhos dos serviços oficiais de notificação (Google/Chrome, Firefox, Apple, Windows).
create or replace function public.avisos_registrar(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then raise exception 'sem login'; end if;
  if p_endpoint !~ '^https://(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)/'
     or length(p_endpoint) > 1000 or length(p_p256dh) > 200 or length(p_auth) > 100 then
    raise exception 'aparelho inválido';
  end if;
  insert into public.avisos_aparelhos (endpoint, user_id, p256dh, auth) values (p_endpoint, (select auth.uid()), p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, criado = now();
end;
$$;
revoke execute on function public.avisos_registrar(text, text, text) from public, anon;
grant execute on function public.avisos_registrar(text, text, text) to authenticated;

-- 3) Feedback: limite por pessoa. Quem está logado envia até 5 mensagens a cada 10 minutos;
--    sem conta, até 10 a cada 10 minutos somando todos (assim um abuso sem conta não bloqueia quem tem conta).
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

-- 4) Arrumação: o site nunca usa estas permissões na tabela planos.
revoke truncate, references, trigger on public.planos from anon, authenticated;
