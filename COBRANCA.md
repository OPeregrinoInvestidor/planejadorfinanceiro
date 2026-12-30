# Cobrança e planos

A cobrança está **ligada** desde 12/12/2026 (`COBRANCA_ATIVA=true`). Para desligar, volte para `false`: todo mundo passa a usar tudo de graça e a página Planos some dos menus.
A estrutura já está pronta para, quando você quiser, ligar a cobrança mudando poucas linhas.

## Como funciona

- **Peregrino Empresas** é outro produto, com assinatura própria (tabela `assinaturas_empresas`). Veja `EMPRESAS.md`.

- **Três planos:** Grátis, Peregrino+ e Peregrino Estudioso. O Peregrino+ sempre tem todos os módulos. O Estudioso é o Peregrino+ mais as aulas; as vendas dele abrem em `ESTUDOS_ABERTO`. Os dois ficam na mesma tabela e um substitui o outro. Veja `AULAS.md`.
- **Cada parte do app é um módulo.** A lista fica em `MODULOS`, no `index.html` (procure por `const MODULOS`). Ao lado de cada módulo está o plano dele, `'gratis'` ou `'plus'`. Para mover um módulo de plano, troque só essa palavra.
- **Quem está no Grátis, já sem o mês de teste,** só vê no menu e nos cartões do Início o que pode usar. O Conteúdo é grátis. Aulas continua no menu com cadeado (outros módulos pagos podem ficar assim: lista `VITRINE`, no `index.html`), Empresas continua porque é vendida à parte, e a aba **Peregrino+** aparece no fim e leva aos planos. Quem abre pelo endereço uma página que não tem vê o convite para o Peregrino+. Os dados dele continuam guardados e voltam quando a pessoa assina.
- **Mês grátis:** todo mundo ganha `TESTE_DIAS` (30) dias de Peregrino+ a partir do primeiro acesso: com conta, conta da data de criação da conta; sem conta, do primeiro acesso naquele aparelho. Ao ligar a cobrança, preencha `INICIO_COBRANCA` com a data do dia, para quem já usava também ganhar os 30 dias a partir dali. Não pede cartão e não cobra nada no fim.
- **Aviso do fim do mês grátis:** 7 dias antes, e de novo no último dia, o Início mostra a data, o que continua grátis e o botão para assinar (`renderFim`). O × esconde até a próxima etapa. Quem assina não vê.
- **Preços:** em `PRECOS` (`index.html`) e em `supabase/functions/assinatura/index.ts`. Mude nos dois lugares.
- **Pagamento:** Mercado Pago, assinatura no cartão de crédito, mensal ou anual. Só na versão Brasil. A versão dos EUA mostra "Em breve".
- **Quem é assinante** fica na tabela `assinaturas` do Supabase. O site só consegue ler a própria linha, e só o servidor consegue escrever. Ninguém consegue se dar o Peregrino+ pelo navegador.
- **"Quero ser avisado":** enquanto a cobrança está desligada, quem abrir a página Planos pode deixar o e-mail. Os pedidos chegam na tabela `feedback`, com a mensagem começando por `[Peregrino+]`.

## Ver como fica antes de ligar

Abra o site com `?planos=gratis` no fim do endereço (por exemplo `planejadorperegrino.com.br/?planos=gratis`). Seu navegador passa a simular uma conta no Grátis, com os cadeados. Use `?planos=plus` para simular um assinante e `?planos=off` para voltar ao normal. Isso só muda o seu navegador.

Para testar o pagamento de verdade antes de ligar para todos, use `?planos=real`: a cobrança liga só no seu navegador, com o Mercado Pago de verdade (use o Access Token de teste e uma conta de comprador de teste). `?planos=off` desliga.

## Passo a passo para ligar a cobrança

### 1. No Mercado Pago

1. Entre em [mercadopago.com.br/developers](https://www.mercadopago.com.br/developers) com a sua conta e vá em **Suas integrações > Criar aplicação**.
   - Nome: `Planejador Peregrino`. Se a aplicação já foi criada com outro nome, dá para trocar em **Suas integrações > (a aplicação) > Editar**. As assinaturas aparecem para a pessoa como "Peregrino+ mensal" ou "Peregrino+ anual".
   - Tipo de pagamento: **Pagamentos online**. Produto: **Assinaturas**.
2. Na aplicação, abra **Credenciais de teste** e copie o **Access Token** de teste (começa com `TEST-`). Depois, para cobrar de verdade, ative as **Credenciais de produção** (o Mercado Pago pede dados do negócio e do site) e use o Access Token de produção (começa com `APP_USR-`).
   - **O Access Token é secreto.** Não cole no site, no GitHub nem em conversa. Ele vai só nos segredos do Supabase (passo 3).
3. Em **Webhooks > Configurar notificações**, coloque o endereço
   `https://scninmlzjckxxxqnoexh.supabase.co/functions/v1/pagamento-webhook`
   e marque os eventos de **Planos e assinaturas** e de **Pagamentos** (este último é para cancelar sozinho quando você devolver um pagamento). Copie a **assinatura secreta** que aparece ali.
4. Para testar sem dinheiro de verdade, crie **contas de teste** (um vendedor e um comprador) em **Contas de teste**. Assinaturas não aceitam as "credenciais de teste" (`TEST-`) da sua conta real: entre no painel de desenvolvedor com o **vendedor de teste**, crie a aplicação lá e use as **credenciais de produção** dele (`APP_USR-`) no `MP_ACCESS_TOKEN`. Pague logado como o **comprador de teste**, com os cartões de teste. O e-mail do comprador de teste é `test_user_<User ID>@testuser.com`.

Para testar com dinheiro de verdade: use o Access Token de produção, crie o segredo `PRECO_TESTE` no Supabase (por exemplo `2`, em reais) e pague com **outra** conta do Mercado Pago (o Mercado Pago não deixa pagar a si mesmo). Depois, cancele a assinatura, devolva o pagamento no Mercado Pago e apague o segredo `PRECO_TESTE`.

Para trocar do CPF para o CNPJ do MEI depois: crie a aplicação na conta do CNPJ e troque os dois segredos no Supabase. Nada no site muda. Quem já assina pela conta do CPF continua sendo cobrado lá até cancelar.

### 2. No Supabase: a tabela

Rode `supabase/assinaturas.sql` no **SQL Editor**.

### 3. No Supabase: os segredos

Em **Edge Functions > Secrets**, crie:

| Nome | Valor |
| --- | --- |
| `MP_ACCESS_TOKEN` | o Access Token do Mercado Pago |
| `MP_WEBHOOK_SECRET` | a assinatura secreta dos webhooks |
| `SITE_URL` | o endereço do site, terminando em `/` |

### 4. No Supabase: as funções

Pelo próprio site do Supabase, em **Edge Functions > Deploy a new function > Via Editor**:

1. Nome `assinatura`: apague o código de exemplo, cole todo o `supabase/functions/assinatura/index.ts` e clique em **Deploy function**.
2. Nome `pagamento-webhook`: cole todo o `supabase/functions/pagamento-webhook/index.ts` e faça o deploy. Depois, em **Details** dessa função, **desligue "Verify JWT"** (quem chama é o Mercado Pago, não um usuário) e salve.

Ou, com o [Supabase CLI](https://supabase.com/docs/guides/cli): `supabase functions deploy assinatura` e `supabase functions deploy pagamento-webhook --no-verify-jwt`.

- `assinatura`: o site chama para assinar (abre o pagamento do Mercado Pago), cancelar e conferir.
- `pagamento-webhook`: o Mercado Pago chama quando uma assinatura é criada, renovada, pausada ou cancelada. A função sempre busca a assinatura no próprio Mercado Pago antes de gravar, então um aviso falso não libera nada.

### 5. No site

Em `index.html`, mude `const COBRANCA_ATIVA=false;` para `true`, preencha `INICIO_COBRANCA` com a data do dia, confira em `MODULOS` o que fica no Grátis e publique.

## Bom saber

- Antes de assinar, a pessoa confirma o e-mail da conta dela no Mercado Pago (vem preenchido com o e-mail do Peregrino). O Mercado Pago pode recusar o pagamento se ela pagar logada com outro e-mail.
- A assinatura no Mercado Pago é no cartão de crédito. Pix não serve para cobrança recorrente automática.
- Depois de cancelar, a pessoa continua com o Peregrino+ até o fim do período já pago. Se uma renovação falhar, há 3 dias de folga antes de voltar para o Grátis.
- Antes de cobrar de verdade, atualize a política de privacidade (dados enviados ao Mercado Pago) e crie os termos de uso com as regras de cancelamento e reembolso. Pelo Código de Defesa do Consumidor, compras pela internet têm 7 dias de arrependimento.
