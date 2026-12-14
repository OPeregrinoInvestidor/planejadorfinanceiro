-- Planejador Peregrino: chama a função "avisos" de hora em hora (no minuto 0).
-- Rode uma vez no SQL Editor, depois de criar a função e os segredos (veja AVISOS.md).
-- Antes de rodar, troque COLE_AQUI_O_AVISOS_SEGREDO pelo mesmo valor do segredo AVISOS_SEGREDO da função.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Guarda a senha do agendamento no cofre do Supabase (Vault), para ela não ficar escrita no agendamento.
-- Se já existir, troca pelo valor novo.
do $$
begin
  if exists (select 1 from vault.secrets where name = 'avisos_segredo') then
    perform vault.update_secret((select id from vault.secrets where name = 'avisos_segredo'), 'COLE_AQUI_O_AVISOS_SEGREDO');
  else
    perform vault.create_secret('COLE_AQUI_O_AVISOS_SEGREDO', 'avisos_segredo');
  end if;
end $$;

-- Rodar de novo só atualiza o agendamento (mesmo nome).
select cron.schedule('avisos-de-hora-em-hora', '0 * * * *', $cron$
  select net.http_post(
    url := 'https://scninmlzjckxxxqnoexh.supabase.co/functions/v1/avisos',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-avisos', (select decrypted_secret from vault.decrypted_secrets where name = 'avisos_segredo')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
$cron$);

-- Para parar os avisos de todo mundo: select cron.unschedule('avisos-de-hora-em-hora');
