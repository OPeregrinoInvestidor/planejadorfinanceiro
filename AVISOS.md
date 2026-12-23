# Avisos (notificações)

O app manda avisos para o celular e o computador, mesmo com o app fechado. Só para quem tem conta.

## O que a pessoa recebe

Ela escolhe no **Perfil > Avisos**, em cada aparelho, e escolhe um horário (das 6h às 23h, no fuso do aparelho):

- **Anotar os gastos:** "Já anotou seus gastos hoje?", só se ela ainda não anotou nada no dia.
- **Acertos:** quem tem que pagar hoje (parcela do valor a receber ou prazo da conta dividida), quem não pagou ontem e, às segundas, quanto falta receber dos atrasados.
- **Fatura do cartão:** 3 dias antes e no dia do vencimento de cada cartão cadastrado em Gastos com "Avisar" marcado, com o valor da fatura. Não tem caixa no Perfil: liga e desliga em cada cartão.
- **Contas fixas:** na véspera e no dia do vencimento de cada conta fixa ainda não paga, com o valor. Não tem caixa no Perfil: liga e desliga em cada conta ("Avisar", já vem marcado).
- **Começo do mês:** no dia 1, para montar o orçamento (não manda se o orçamento do mês já tem valores).

**Banner na página inicial:** enquanto os avisos não estão ligados naquele aparelho, o Início mostra um convite com o botão **Ativar avisos** (que já pede a permissão e liga). O × esconde até a pessoa fechar o app; na próxima vez ele volta. Sem conta, o botão leva para entrar; no iPhone fora da tela de início, mostra como instalar o app; com os avisos bloqueados, leva às instruções do Perfil.

Cada aviso vai no máximo uma vez por dia. Ao tocar no aviso, o app abre na página certa. O botão **Enviar um aviso de teste** confere se está tudo funcionando.

**iPhone e iPad:** só funciona com o app na tela de início (Safari > Compartilhar > Adicionar à Tela de Início), no iOS 16.4 ou mais novo. O Perfil explica isso para quem abre pelo Safari.

Ao sair da conta, o aparelho para de receber os avisos dela.

## Como funciona

- `sw.js` mostra o aviso e abre o app ao tocar.
- `index.html` (procure por `Avisos (notificações`) liga e desliga os avisos e salva as escolhas. A chave pública fica em `VAPID_PUB`. Com `VAPID_PUB` vazio, a caixa Avisos some do Perfil.
- `supabase/avisos.sql`: tabela `avisos` (o que cada conta quer e o horário) e `avisos_aparelhos` (os aparelhos que ligaram). Cada pessoa só mexe nas próprias linhas.
- `supabase/functions/avisos/index.ts`: de hora em hora, olha quem escolheu aquela hora, lê os dados da conta e manda os avisos. Não usa serviço pago: o envio passa pelos serviços de push do Google, da Apple, da Mozilla e da Microsoft, de graça.
- `supabase/avisos-agendamento.sql`: o agendamento (pg_cron) que chama a função de hora em hora.

## Como está ligado (desde 14/12/2026)

- Tabelas e funções de `supabase/avisos.sql` criadas no Supabase.
- Função `avisos` no ar, com **Verify JWT desligado** (a função confere o login sozinha).
- As chaves ficam no cofre do Supabase (**Vault**), com os nomes `avisos_vapid_publica`, `avisos_vapid_privada` e `avisos_segredo`. Só o servidor consegue ler (função `avisos_chaves`). A chave pública é a mesma de `VAPID_PUB` no `index.html`. A privada é secreta: nunca vai para o site nem para o GitHub.
- O agendamento de `supabase/avisos-agendamento.sql` roda no minuto 0 de cada hora.

Se preferir usar os segredos da função em vez do Vault, crie em **Edge Functions > Secrets** `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `AVISOS_SEGREDO`: eles têm prioridade sobre o Vault.

**Trocar as chaves** (`npx web-push generate-vapid-keys`): atualize os dois valores no Vault e `VAPID_PUB` no `index.html`. Isso desliga os avisos de todo mundo, e cada pessoa precisa ligar de novo no Perfil.

### Para montar de novo do zero (outro projeto do Supabase)

1. Rode `supabase/avisos.sql` no **SQL Editor**.
2. Guarde as chaves no Vault: `select vault.create_secret('<valor>', '<nome>');` para cada um dos três nomes acima.
3. Em **Edge Functions > Deploy a new function > Via Editor**, nome `avisos`, cole `supabase/functions/avisos/index.ts`, faça o deploy e **desligue "Verify JWT"** em Details.
4. Rode `supabase/avisos-agendamento.sql` (troque `COLE_AQUI_O_AVISOS_SEGREDO` pelo valor do `avisos_segredo`, ou apague o bloco `do $$ ... $$` se ele já estiver no Vault).

## Conferir e parar

- **Ver o que seria enviado agora, sem enviar:** chame a função com o cabeçalho `x-avisos: <avisos_segredo>` e o corpo `{"simular": true}`.
- **Erros de envio:** em **Edge Functions > avisos > Logs**.
- **Parar os avisos de todo mundo:** rode `select cron.unschedule('avisos-de-hora-em-hora');` no SQL Editor.
