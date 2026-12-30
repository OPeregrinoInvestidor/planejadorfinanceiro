# Aulas e Peregrino Estudioso

A aba **Aulas** (`#aulas`, só no Brasil) apresenta as aulas e leva à área de estudos: painel com a trilha de 12 módulos, aula ao vivo, estudos, questões, mini-provas, provas simuladas, dicionário, materiais e aulas gravadas (por enquanto vazia). O código fica em `aulas.js`; as tabelas e as regras de acesso, em `supabase/aulas.sql`.

## Quem entra

1. **Quem assina o Peregrino Estudioso.** O acesso abre sozinho na conta que assinou, sem pedir CPF.
2. **Quem o professor libera pelo CPF**, para alunos que pagam por fora. A lista fica em `#aulas/alunos` (menu do perfil, item **Alunos**) e só o professor a vê e a muda.

Como funciona o CPF:

- O professor libera o CPF **com o e-mail da conta** do aluno: ele confirma o CPF e entra na hora.
- O professor libera **só o CPF**, ou o aluno ainda não tem conta: quando ele digitar o CPF, aparece um pedido em **Alunos**, com o aviso "CPF está na sua lista", e o professor confirma com um toque.
- Quem digita um CPF recebe sempre a mesma resposta, esteja ele na lista ou não. Assim ninguém descobre se outra pessoa é aluna. São no máximo 5 tentativas por dia por conta.
- Um CPF abre uma conta só. "Vale até" é opcional; passada a data, o acesso fecha. Remover fecha na hora.

A trava é do banco, não do navegador: textos, questões, dicionário e links das aulas ao vivo só saem do Supabase para quem tem acesso.

## O conteúdo não fica neste repositório

O repositório é público e as aulas são pagas. Textos, questões e dicionário ficam na tabela `aulas_conteudo`. O SQL que a preenche (`conteudo.sql`) e a fonte dele ficam nos arquivos do projeto, em `aulas/publicar/`. **Não envie esses arquivos para o GitHub.** Aqui ficam só os nomes dos módulos e dos tópicos, que aparecem na apresentação.

## Para ligar, nesta ordem

1. No SQL Editor do Supabase, rode `supabase/aulas.sql` (pode rodar mais de uma vez).
2. Rode o `conteudo.sql` dos arquivos do projeto.
3. Marque o professor: a última linha de `aulas.sql`, com o e-mail da conta dele no site.
4. Publique de novo as funções `assinatura` e `pagamento-webhook` (esta com "Verify JWT" desligado).
5. Publique o site.

As funções precisam da coluna `aulas_ate`, criada no passo 1. Por isso o SQL vem antes delas.

## Vendas

As vendas estão **abertas** desde 29/12/2026 (`ESTUDOS_ABERTO=true`, em `index.html`). Para fechar, troque por `false`: o cartão volta a mostrar "Em breve", sem preço, e quem já assina continua com acesso.

- **Preço** (R$ 197 por mês ou R$ 1.997 por ano): `PRECOS_ESTUDOS` em `index.html` **e** em `supabase/functions/assinatura/index.ts`. Mude nos dois.
- **Nome:** "Peregrino Estudioso" aparece em `index.html`, `aulas.js`, na função `assinatura`, em `termos.html` e em `privacidade.html`.
- **Sem mês grátis:** a cobrança é na hora. Vale a devolução em 7 dias da primeira assinatura.
- **Inclui o Peregrino+.** Quem tem o Peregrino+ e assina o Estudioso deixa de pagar o Peregrino+, que é cancelado sozinho. O tempo que restava dele não é devolvido.

## Quando alguém assina

- A pessoa volta do Mercado Pago direto para o painel das aulas, com o aviso "Sua primeira aula ao vivo será agendada em até 7 dias". Ele some quando há uma aula na agenda ou depois de 7 dias. Quem ligou os avisos no Perfil também recebe a notificação no aparelho.
- O professor recebe uma notificação nos aparelhos em que ligou os avisos com a conta de professor. Em **Alunos**, a pessoa fica em "Novos assinantes" até ele tocar em "Já agendei".
- As funções `assinatura` e `pagamento-webhook` percebem a assinatura nova e chamam a função `avisos`. Renovação e troca do mensal para o anual não avisam de novo.

## Ver antes, no seu computador

Só em `localhost`: `?planos=estudos` simula um assinante na página Planos. As aulas em si continuam pedindo acesso de verdade.
