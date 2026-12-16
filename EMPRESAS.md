# Peregrino Empresas

O planejador financeiro do CNPJ. É um módulo à parte, com preço próprio e separado do Peregrino+. Só aparece no Brasil. Todo o código fica em `empresas.js`, e a página é `#empresas` em `index.html`.

## Como a pessoa usa

1. No menu, **Empresas** (entre Acertos e Conteúdo) abre a apresentação: o que é, o que mede, a diferença entre PF e PJ, como funciona, preço e perguntas.
2. No fim da apresentação fica o cadastro. A pessoa digita **só o CNPJ**. O site confere os dígitos e busca os dados públicos na Receita Federal pela [BrasilAPI](https://brasilapi.com.br) (se ela falhar, pela [CNPJ.ws](https://www.cnpj.ws)): razão social, nome fantasia, atividade (CNAE), cidade, data de abertura, situação e se é MEI ou do Simples. Se nenhuma responder, dá para cadastrar com o nome.
3. Precisa estar logado: a empresa fica no e-mail da conta. Sem conta, os botões Entrar e Criar conta levam ao login e, depois de entrar, de volta ao cadastro.
4. Depois do cadastro abre o planejador da empresa. O menu de cima troca as abas pessoais pelas da empresa, e o botão **Peregrino PF** (ou o logo) volta para o planejamento pessoal.

## Abas do planejador da empresa

| Aba | Endereço | O que tem |
| --- | --- | --- |
| Painel | `#empresas/painel` | Caixa hoje e em 30 dias, faturamento, despesas e lucro do mês, a receber e a pagar em 30 dias, ponto de equilíbrio, imposto do mês (ou limite do MEI), gráfico de 12 meses, para onde foi o dinheiro, alertas e próximos vencimentos. Sem lançamentos, mostra os três passos para começar (saldo de hoje, despesas fixas do mês e primeiros lançamentos). |
| Lançamentos | `#empresas/lancamentos` | Receitas e despesas do mês, com filtro, marcar como pago/recebido e baixar em Excel (lançamentos e DRE por mês) para o contador. |
| Fluxo de caixa | `#empresas/caixa` | Saldo previsto dos próximos 90 dias, contas a receber e a pagar em aberto e a tabela mês a mês com o caixa no fim de cada mês. |
| Resultado | `#empresas/resultado` | DRE gerencial (mês, 12 meses ou ano), margem de contribuição, ponto de equilíbrio, margem líquida e peso das despesas fixas. |
| Orçamento | `#empresas/orcamento` | Meta de faturamento por mês e teto por categoria de despesa, com o realizado. |
| Impostos | `#empresas/impostos` | Pelo regime: MEI (DAS, limite do ano, projeção), Simples (RBT12, faixa, alíquota efetiva, DAS estimado, Fator R), Presumido ou Real (alíquota informada pela pessoa). Calendário de obrigações e botão para lançar o DAS como conta a pagar. |
| Empresa | `#empresas/empresa` | Dados do CNPJ, nome, saldo inicial do caixa, trocar de empresa ou cadastrar outra, plano e excluir. |

## Como as contas são feitas

- **Categorias:** cada categoria pertence a um grupo da DRE (`CATS` e `GR` em `empresas.js`): vendas e serviços, receitas financeiras, aportes e empréstimos (entram no caixa, não são receita), impostos sobre vendas, custos variáveis, despesas fixas (inclui o pró-labore), juros e empréstimos, investimentos (equipamentos) e distribuição de lucros (fora do resultado).
- **DRE:** pela data do lançamento, pago ou não (competência). Faturamento − impostos = receita líquida; − custos variáveis = margem de contribuição; − despesas fixas = resultado operacional; + receitas financeiras − juros = lucro líquido.
- **Ponto de equilíbrio:** (despesas fixas + juros) ÷ margem de contribuição em %.
- **Caixa:** saldo inicial (na data informada) + o que foi pago ou recebido depois dela. A previsão soma o que está em aberto na data de vencimento; o atrasado conta como hoje.
- **Simples Nacional:** tabelas da LC 155/2016 (`SIMPLES`). Alíquota efetiva = (RBT12 × alíquota nominal − parcela a deduzir) ÷ RBT12. Empresa com menos de 12 meses usa a média dos meses × 12. Fator R = folha (salários e pró-labore) ÷ receita em 12 meses; com "Anexo III ou V, pelo Fator R", 28% ou mais vai para o III. Meses antes de usar o Peregrino podem ser informados na aba Impostos.
- **MEI:** `MEI` no começo de `empresas.js`. Em 2026: salário mínimo R$ 1.621, DAS de R$ 82,05 (comércio/indústria), R$ 86,05 (serviços) ou R$ 87,05 (os dois), limite de R$ 81 mil por ano (R$ 6.750 por mês no ano da abertura). **Atualize todo ano** (salário mínimo e, se o Congresso aprovar, o novo teto).

## Onde ficam os dados

No mesmo planejamento da conta (tabela `planos`, coluna `dados`), em `S.emp = {inicio, atual, lista:[empresa]}`. Cada empresa guarda os dados do CNPJ, o regime, o saldo inicial, a meta, os tetos e os lançamentos (`lanc`). Nada muda no Supabase: não precisa rodar SQL. O planejamento pessoal não lê nem mexe nesses dados. Restaurar do zero, Desfazer e excluir conta funcionam como no resto do app.

## Preço e teste grátis

- `PRECO` em `empresas.js`: R$ 29,90 por mês ou R$ 249 por ano (escolhido pelo Ramon em 16/12/2026).
- `TESTE`: 30 dias grátis a partir do cadastro da primeira empresa, sem cartão.
- Com a cobrança desligada (`COBRANCA_ATIVA=false`), tudo fica liberado.
- **Pagamento:** Mercado Pago, assinatura mensal ou anual no cartão, igual ao Peregrino+. Quem assina durante o teste só paga quando o teste acaba. A assinatura aparece para a pessoa como "Peregrino Empresas mensal" ou "Peregrino Empresas anual". Assinar, ver o plano e cancelar ficam na aba **Empresa** (e na tela de fim do teste). Cancelamento com os mesmos 7 dias de devolução do Peregrino+.
- No Mercado Pago, a assinatura do Empresas tem `external_reference` igual a `emp:<id da pessoa>` e fica na tabela `assinaturas_empresas`. Assim a do Peregrino+ e a do Empresas convivem: uma nunca cancela a outra. Excluir a conta cancela as duas.
- Para ver a tela de fim de teste: abra com `?empresas=fim`. Para simular um assinante: `?empresas=pago`. `?empresas=off` volta ao normal. Na simulação o botão de assinar não abre o pagamento.

### Para ligar (uma vez)

1. No Supabase, em **SQL Editor**, rode `supabase/assinaturas-empresas.sql`.
2. Publique de novo as duas funções, colando o código novo: `supabase/functions/assinatura/index.ts` em `assinatura` e `supabase/functions/pagamento-webhook/index.ts` em `pagamento-webhook` (como em `COBRANCA.md`, passo 4; o "Verify JWT" do webhook continua desligado).
3. Nada muda no Mercado Pago: a mesma aplicação, o mesmo webhook e os mesmos segredos servem para os dois produtos.

Se mudar o preço, mude em `PRECO` (`empresas.js`) e em `PRECOS_EMPRESAS` (`supabase/functions/assinatura/index.ts`).

O começo do teste fica nos dados da própria conta (`S.emp.inicio`). A função `assinatura` lê essa data para marcar a primeira cobrança, sem passar de 30 dias a partir do dia em que a pessoa assina.
