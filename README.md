# O Peregrino Investidor

Planejador financeiro pessoal gratuito: orçamento do mês, registro de gastos, controle de dívidas, reserva de emergência, metas e investimentos, cada um em sua página.

O site é estático (GitHub Pages), em um único arquivo (`index.html`) com as bibliotecas em `vendor/`.

## Onde ficam os dados

- **Sem conta:** os dados ficam só no navegador do visitante (localStorage).
- **Com conta:** e-mail e senha são gerenciados pelo Supabase Auth, e o planejamento fica na tabela `planos` do Supabase, protegida por Row Level Security para que cada pessoa acesse apenas a própria linha. Uma cópia fica no navegador e é apagada ao sair.
- A pessoa pode excluir a conta e todos os dados pelo Perfil (função `excluir_conta`).

A chave do Supabase no código é a chave pública (publishable), feita para ficar no navegador. Nunca coloque a chave secreta (service_role / secret) no site.

## Importar extrato do banco

`importar.js` lê extratos em OFX, CSV, TXT ou Excel (Nubank, Inter, Itaú, BB, Bradesco, Caixa, BTG e outros) direto no navegador: o arquivo nunca é enviado a servidor nenhum. A pessoa revisa os gastos, ajusta categorias e só então eles entram no registro de gastos, como se tivessem sido anotados à mão. Entradas ficam de fora, pagamentos de fatura e o que já foi importado aparecem desmarcados, e as categorias escolhidas são lembradas na próxima importação. O script conversa com a página pelo objeto `window.PI`, definido no fim do script principal de `index.html`.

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
