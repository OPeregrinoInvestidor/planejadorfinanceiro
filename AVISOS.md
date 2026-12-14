# Avisos (notificações)

O app manda avisos para o celular e o computador, mesmo com o app fechado. Só para quem tem conta.

## O que a pessoa recebe

Ela escolhe no **Perfil > Avisos**, em cada aparelho, e escolhe um horário (das 6h às 23h, no fuso do aparelho):

- **Anotar os gastos:** "Já anotou seus gastos hoje?", só se ela ainda não anotou nada no dia.
- **Acertos:** quem tem que pagar hoje (parcela do valor a receber ou prazo da conta dividida), quem não pagou ontem e, às segundas, quanto falta receber dos atrasados.
- **Começo do mês:** no dia 1, para montar o orçamento (não manda se o orçamento do mês já tem valores).

Cada aviso vai no máximo uma vez por dia. Ao tocar no aviso, o app abre na página certa. O botão **Enviar um aviso de teste** confere se está tudo funcionando.

**iPhone e iPad:** só funciona com o app na tela de início (Safari > Compartilhar > Adicionar à Tela de Início), no iOS 16.4 ou mais novo. O Perfil explica isso para quem abre pelo Safari.

Ao sair da conta, o aparelho para de receber os avisos dela.

## Como funciona

- `sw.js` mostra o aviso e abre o app ao tocar.
- `index.html` (procure por `Avisos (notificações`) liga e desliga os avisos e salva as escolhas. A chave pública fica em `VAPID_PUB`. Com `VAPID_PUB` vazio, a caixa Avisos some do Perfil.
- `supabase/avisos.sql`: tabela `avisos` (o que cada conta quer e o horário) e `avisos_aparelhos` (os aparelhos que ligaram). Cada pessoa só mexe nas próprias linhas.
- `supabase/functions/avisos/index.ts`: de hora em hora, olha quem escolheu aquela hora, lê os dados da conta e manda os avisos. Não usa serviço pago: o envio passa pelos serviços de push do Google, da Apple, da Mozilla e da Microsoft, de graça.
- `supabase/avisos-agendamento.sql`: o agendamento (pg_cron) que chama a função de hora em hora.

## Passo a passo para ligar

1. **Tabelas:** rode `supabase/avisos.sql` no **SQL Editor** do Supabase.
2. **Segredos:** em **Edge Functions > Secrets**, crie:

   | Nome | Valor |
   | --- | --- |
   | `VAPID_PUBLIC_KEY` | a chave pública (a mesma de `VAPID_PUB` no `index.html`) |
   | `VAPID_PRIVATE_KEY` | a chave privada que forma par com ela (**secreta**: só aqui, nunca no site nem no GitHub) |
   | `AVISOS_SEGREDO` | uma senha longa qualquer, só para o agendamento |

   Para criar um par de chaves novo, rode no terminal `npx web-push generate-vapid-keys` e troque também `VAPID_PUB` no `index.html`. Trocar as chaves desliga os avisos de todo mundo: cada pessoa precisa ligar de novo no Perfil.
3. **Função:** em **Edge Functions > Deploy a new function > Via Editor**, nome `avisos`, cole todo o `supabase/functions/avisos/index.ts` e faça o deploy. Em **Details**, **desligue "Verify JWT"** e salve (a função confere o login sozinha).
4. **Agendamento:** abra `supabase/avisos-agendamento.sql`, troque `COLE_AQUI_O_AVISOS_SEGREDO` pelo mesmo valor do `AVISOS_SEGREDO` e rode no **SQL Editor**.

## Conferir e parar

- **Ver o que seria enviado agora, sem enviar:** chame a função com o cabeçalho `x-avisos: <AVISOS_SEGREDO>` e o corpo `{"simular": true}`.
- **Erros de envio:** em **Edge Functions > avisos > Logs**.
- **Parar os avisos de todo mundo:** rode `select cron.unschedule('avisos-de-hora-em-hora');` no SQL Editor.
