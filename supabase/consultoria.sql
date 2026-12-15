-- Planejador Peregrino: pedidos de consultoria de planejamento financeiro (bolha com a foto do Ramon, consultoria.js).
-- Os pedidos vão para a mesma tabela "feedback", com tipo 'consultoria'. Rode uma vez no Supabase em SQL Editor > New query > Run.
-- Antes de rodar, o site continua funcionando: o pedido entra como tipo 'ideia', com "[Consultoria]" no começo da mensagem.
-- Para ver só os pedidos: Table Editor > feedback, filtrando tipo = consultoria. Nome e o que a pessoa quer resolver ficam em "mensagem"; WhatsApp ou e-mail em "contato".

alter table public.feedback drop constraint if exists feedback_tipo_check;
alter table public.feedback add constraint feedback_tipo_check
  check (tipo in ('sugestao', 'ideia', 'bug', 'consultoria'));
