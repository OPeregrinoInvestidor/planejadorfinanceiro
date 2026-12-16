-- O Peregrino: cadastros por anúncio (de onde veio cada conta).
-- Só lê dados, não muda nada. Rode no Supabase em SQL Editor > New query > Run.
-- A origem é gravada no cadastro a partir do link do anúncio (utm_campaign e utm_content).
-- Contas criadas antes desta medição, ou sem link com utm, aparecem como "sem origem" ou pelo site de onde vieram.
-- Para olhar só um período, troque a data em "desde" abaixo.
with params as (
  select '2026-12-01'::date as desde
), base as (
  select
    u.created_at, u.email_confirmed_at, u.last_sign_in_at,
    coalesce(
      nullif(u.raw_user_meta_data -> 'origem' ->> 'campaign', ''),
      nullif(u.raw_user_meta_data -> 'origem' ->> 'source', ''),
      'sem origem'
    ) as campanha,
    coalesce(nullif(u.raw_user_meta_data -> 'origem' ->> 'content', ''), '-') as anuncio,
    p.atualizado as salvou,
    coalesce(a.plano = 'plus' and case when a.valido_ate is not null then a.valido_ate > now() else a.status = 'authorized' end, false) as assinou
  from auth.users u
  left join public.planos p on p.user_id = u.id
  left join public.assinaturas a on a.user_id = u.id
  , params
  where u.deleted_at is null and not coalesce(u.is_anonymous, false)
    and (u.created_at at time zone 'America/Sao_Paulo')::date >= params.desde
)
select
  case when grouping(campanha, anuncio) > 0 then 'TOTAL' else campanha end as campanha,
  case when grouping(campanha, anuncio) > 0 then '' else anuncio end as anuncio,
  count(*) as cadastros,
  count(*) filter (where email_confirmed_at is not null) as confirmaram_email,
  count(*) filter (where salvou is not null) as preencheram_o_app,
  count(*) filter (where greatest(salvou, last_sign_in_at) > created_at + interval '2 days') as voltaram_depois_de_2_dias,
  count(*) filter (where assinou) as assinaram_peregrino_plus,
  min((created_at at time zone 'America/Sao_Paulo')::date) as primeiro,
  max((created_at at time zone 'America/Sao_Paulo')::date) as ultimo
from base
group by rollup ((campanha, anuncio))
order by grouping(campanha, anuncio), cadastros desc;
