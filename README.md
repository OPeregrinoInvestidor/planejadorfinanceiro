# O Peregrino Investidor

Planejador financeiro pessoal gratuito: orçamento do mês, registro de gastos, controle de dívidas, reserva de emergência, metas e investimentos, cada um em sua página.

O site é estático (GitHub Pages), em um único arquivo (`index.html`) com as bibliotecas em `vendor/`.

## Onde ficam os dados

- **Sem conta:** os dados ficam só no navegador do visitante (localStorage).
- **Com conta:** e-mail e senha são gerenciados pelo Supabase Auth, e o planejamento fica na tabela `planos` do Supabase, protegida por Row Level Security para que cada pessoa acesse apenas a própria linha. Uma cópia fica no navegador e é apagada ao sair.
- A pessoa pode excluir a conta e todos os dados pelo Perfil (função `excluir_conta`).

A chave do Supabase no código é a chave pública (publishable), feita para ficar no navegador. Nunca coloque a chave secreta (service_role / secret) no site.

## Configuração do Supabase

Rode `supabase/schema.sql` uma vez no SQL Editor do Supabase. Ele cria a tabela, as regras de acesso e a função de excluir conta.

Política de privacidade: `privacidade.html`.

## App instalável (PWA)

O site também funciona como app: no celular, "Adicionar à tela inicial" (iPhone) ou "Instalar app" (Android/Chrome). Arquivos:

- `manifest.webmanifest`: nome, cores e ícones do app.
- `icons/`: ícones gerados a partir de `icons/icon.svg` e `icons/maskable.svg`.
- `sw.js`: guarda só os arquivos do próprio site para abrir rápido e sem internet. Não guarda nada do Supabase nem de outros endereços, então os dados de uma conta nunca ficam no cache. Ao mudar bibliotecas ou ícones, aumente `VERSAO` em `sw.js`.

O mesmo código pode ser embrulhado depois com Capacitor para as lojas.

## Google (SEO)

- Título, descrição, imagem de compartilhamento (`icons/og-image.png`, 1200×630) e dados estruturados ficam no `<head>` de `index.html`.
- `sitemap.xml` lista as páginas; envie pelo Google Search Console. Ao criar uma página nova, inclua-a lá.
- `robots.txt` só é lido pelo Google na raiz do domínio, então hoje vale apenas se o site ganhar domínio próprio.

## Assistente com IA

A página **Assistente** responde dúvidas sobre o planejamento ("dá para viajar em julho?") usando o Claude, da Anthropic. Só funciona com conta.

- O site monta um resumo do planejamento e chama a função `supabase/functions/assistente` (Supabase Edge Function). A função confere o login, conta o uso e pergunta ao Claude.
- A chave da Anthropic fica só no Supabase, como segredo `ANTHROPIC_API_KEY`. Nunca coloque essa chave no site.
- Limites (em `supabase/assistente.sql`, função `ia_registrar_pergunta`): 10 perguntas por dia por pessoa, 50 para quem estiver na tabela `ia_assinantes` (pensada para uma futura versão paga) e 200 por dia somando todo mundo. Para mudar, edite os números e rode o arquivo de novo.
- O modelo fica na constante `MODELO` no começo da função.

### Como ligar

1. Na Anthropic (console.anthropic.com): crie a conta, adicione créditos em Billing, defina um limite de gasto mensal em Limits e crie uma chave em API Keys.
2. No Supabase, em SQL Editor, rode `supabase/assistente.sql`.
3. No Supabase, em Edge Functions > Secrets, crie o segredo `ANTHROPIC_API_KEY` com a chave.
4. Em Edge Functions > Deploy a new function > Via Editor, dê o nome `assistente`, cole o conteúdo de `supabase/functions/assistente/index.ts` e clique em Deploy.
