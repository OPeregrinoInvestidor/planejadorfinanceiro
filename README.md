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
