/* País, idioma e moeda do planejador.
   A pessoa escolhe o país no Perfil (ou na tela de entrar). Daí saem a língua, a moeda e o formato de números e datas.
   - O código do app continua escrito em português. Na versão em inglês:
     - T('texto') troca um texto exato pela tradução;
     - tl`texto com ${valor}` troca frases com valores no meio (veja as chaves com {0}, {1}... no dicionário EN);
     - um observador troca na hora os textos fixos que aparecem na página (e placeholder, aria-label, title).
   - No Brasil nada é traduzido: T e tl devolvem o próprio texto.
   - Elementos com translate="no" (nomes e descrições digitados pela pessoa) nunca são traduzidos.
   Para criar um país novo: adicione em PAISES e escreva o dicionário do idioma. */
(function () {
'use strict';
var PAISES = {
  BR: { pais: 'BR', lang: 'pt-BR', cur: 'BRL', bandeira: '<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#009c3b"/><path d="M15 2.5 27 10 15 17.5 3 10Z" fill="#ffdf00"/><circle cx="15" cy="10" r="4.6" fill="#002776"/><path d="M10.6 9.2q4.6-1.4 8.8 1.4" stroke="#fff" stroke-width=".8" fill="none"/></svg>', moeda: 'R$', idioma: 'Português', nome: 'Brasil · Português · R$' },
  US: { pais: 'US', lang: 'en-US', cur: 'USD', bandeira: '<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#fff"/><path d="M0 0h30v1.54H0zM0 3.08h30v1.54H0zM0 6.15h30v1.54H0zM0 9.23h30v1.54H0zM0 12.31h30v1.54H0zM0 15.38h30v1.54H0zM0 18.46h30V20H0z" fill="#b22234"/><rect width="13" height="10.77" fill="#3c3b6e"/><g fill="#fff"><circle cx="2.2" cy="2" r=".6"/><circle cx="5.4" cy="2" r=".6"/><circle cx="8.6" cy="2" r=".6"/><circle cx="11" cy="2" r=".6"/><circle cx="3.8" cy="4.2" r=".6"/><circle cx="7" cy="4.2" r=".6"/><circle cx="10" cy="4.2" r=".6"/><circle cx="2.2" cy="6.4" r=".6"/><circle cx="5.4" cy="6.4" r=".6"/><circle cx="8.6" cy="6.4" r=".6"/><circle cx="11" cy="6.4" r=".6"/><circle cx="3.8" cy="8.6" r=".6"/><circle cx="7" cy="8.6" r=".6"/><circle cx="10" cy="8.6" r=".6"/></g></svg>', moeda: 'US$', idioma: 'English', nome: 'United States · English · US$' }
};
var guardado = null;
try { guardado = localStorage.getItem('pi-pais'); } catch (e) {}
var explicit = !!PAISES[guardado], p = explicit ? guardado : null;
if (!p) {
  /* Primeira visita: quem já usa o app continua no Brasil; um visitante novo com o navegador em outra língua abre em inglês. */
  var temDados = false;
  try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('peregrino-investidor-v1') === 0) { temDados = true; break; } } } catch (e) {}
  var nl = (navigator.languages && navigator.languages[0]) || navigator.language || 'pt-BR';
  /* Robôs de busca (Google, Bing...) abrem com o navegador em inglês: para eles o site fica sempre em português. */
  var robo = /bot|crawl|spider|slurp|google-inspectiontool|googleother|lighthouse|facebookexternalhit|whatsapp|telegram/i.test(navigator.userAgent || '');
  p = (!temDados && !robo && !/^pt/i.test(nl)) ? 'US' : 'BR';
}
var LOC = { explicit: explicit };
for (var c in PAISES[p]) LOC[c] = PAISES[p][c];
LOC.en = LOC.lang.slice(0, 2) === 'en';
window.PI_PAISES = PAISES;
window.PI_LOC = LOC;
document.documentElement.lang = LOC.lang;
document.documentElement.setAttribute('data-pais', LOC.pais);

var EN = {
/* ---------- topo, menu e tela de entrar ---------- */
'Páginas': 'Pages', 'Início': 'Home', 'Orçamento': 'Budget', 'Gastos': 'Spending', 'Reserva': 'Emergency fund', 'Investimentos': 'Investments',
'Metas': 'Goals', 'Dívidas': 'Debts', 'Conteúdo': 'Articles', 'Abrir menu do perfil': 'Open profile menu', 'Perfil': 'Profile',
'Ver o tutorial': 'Watch the tutorial', 'Instalar app no celular': 'Install the app on your phone', 'Sair': 'Sign out', 'Entrar': 'Sign in',
'Planejamento financeiro pessoal': 'Personal financial planning', 'Planejador financeiro pessoal': 'Personal finance planner', 'Sua jornada financeira, passo a passo': 'Your financial journey, step by step',
'Orçamento nas seis categorias que importam': 'A budget built on the six categories that matter',
'Gastos registrados por chat, escrevendo ou falando': 'Log spending by chat, typing or talking',
'Dívidas, reserva de emergência e metas mês a mês': 'Debts, emergency fund and goals, month by month',
'País e idioma': 'Country and language', 'Bem-vindo de volta': 'Welcome back',
'Seus dados ficam guardados na sua conta e só você tem acesso.': 'Your data is stored in your account and only you can see it.',
'Criar conta': 'Create account', 'E-mail': 'Email', 'Senha': 'Password', 'Mostrar senha': 'Show password', 'Ocultar senha': 'Hide password',
'Mostrar': 'Show', 'Ocultar': 'Hide', 'Esqueci minha senha': 'I forgot my password', 'ou': 'or',
'Usar sem conta (os dados ficam só neste aparelho)': 'Use without an account (data stays on this device only)',
'Ao criar a conta você concorda com a': 'By creating an account you agree to the', 'política de privacidade': 'privacy policy',
'Voltar para entrar': 'Back to sign in', 'Crie sua conta': 'Create your account', 'Recuperar senha': 'Reset password',
'Crie uma nova senha': 'Create a new password', 'Enviar link de recuperação': 'Send reset link', 'Salvar nova senha': 'Save new password',
'Nova senha': 'New password', 'Crie uma senha (mínimo 8 caracteres)': 'Create a password (at least 8 characters)',
'E-mail ou senha incorretos.': 'Wrong email or password.',
'Confirme seu e-mail pelo link que enviamos antes de entrar.': 'Please confirm your email using the link we sent before signing in.',
'Já existe uma conta com este e-mail. Use Entrar.': 'There is already an account with this email. Use Sign in.',
'A senha precisa ter pelo menos 8 caracteres.': 'Your password needs at least 8 characters.',
'Não foi possível enviar e-mail para este endereço agora. Avise o administrador do site.': 'We could not send an email to this address right now. Please let the site owner know.',
'Muitas tentativas. Aguarde alguns minutos e tente de novo.': 'Too many attempts. Wait a few minutes and try again.',
'Não deu certo:': 'Something went wrong:', 'erro desconhecido': 'unknown error', 'Digite um e-mail válido.': 'Enter a valid email.',
'Aguarde...': 'Please wait...', 'Carregando...': 'Loading...', 'Senha alterada.': 'Password changed.', 'Digite sua nova senha.': 'Enter your new password.',
'Carregando seus dados...': 'Loading your data...', 'Não foi possível carregar seus dados:': 'Could not load your data:',
'Não foi possível conectar. Verifique a internet e recarregue a página.': 'Could not connect. Check your internet and reload the page.',
'Minha conta': 'My account', 'Sem conta': 'No account', 'Os dados ficam só neste aparelho': 'Data stays on this device only',
'Entrar ou criar conta': 'Sign in or create an account',
'Salvo na sua conta.': 'Saved to your account.', 'Salvando...': 'Saving...',
'Sem conexão: salvo neste aparelho, envio quando voltar.': 'Offline: saved on this device, will sync when you are back online.',
'Seus dados ficam salvos na sua conta.': 'Your data is saved to your account.',
'Seus dados ficam salvos só neste navegador, neste aparelho.': 'Your data is saved only in this browser, on this device.',
'Planejador Peregrino · Organização e planejamento financeiro': 'Planejador Peregrino · Money organization and financial planning',

/* ---------- barra do mês ---------- */
'Mês de referência': 'Month', 'Mês anterior': 'Previous month', 'Próximo mês': 'Next month', 'Ocultar valores': 'Hide amounts', 'Mostrar valores': 'Show amounts',
'Mês atual.': 'Current month.', 'Orçamento salvo': 'Budget saved', 'Sem orçamento': 'No budget',
' · {0} gasto registrado': ' · {0} expense logged', ' · {0} gastos registrados': ' · {0} expenses logged',

/* ---------- início ---------- */
'Receitas do mês': 'Income this month', 'Gastos do mês': 'Spending this month', 'Sobra do mês': 'Left this month', 'Taxa de poupança': 'Savings rate',
'Trilha da reserva e das metas até o topo da montanha': 'Trail of your emergency fund and goals up to the mountain top',
'Escolha por onde seguir': 'Choose where to go next', 'Baixar em Excel': 'Download Excel', 'Baixar em PDF': 'Download PDF', 'Gerando...': 'Generating...',
'Histórico': 'History',
'Cada mês com orçamento ou gastos registrados. A barra mostra o gasto real sobre a receita; a marca preta é o total planejado. Toque em um mês para usá-lo como referência.':
  'Every month with a budget or logged spending. The bar shows actual spending against income; the black mark is the planned total. Tap a month to switch to it.',
'Mês': 'Month', 'Gasto real / receita': 'Actual spending / income', 'Gasto real': 'Actual spending', 'Planejado': 'Planned', 'Receitas': 'Income',
'<p class="note">O histórico aparece quando você montar o primeiro orçamento ou registrar gastos.</p>': '<p class="note">Your history shows up once you build your first budget or log spending.</p>',
'Comece pelo orçamento: lance suas receitas e defina os percentuais.': 'Start with the budget: add your income and set the percentages.',
'Você guarda {0} da sua renda.': 'You save {0} of your income.', 'Bom ritmo para subir a montanha.': 'Great pace to climb the mountain.', 'Mire em pelo menos 20%.': 'Aim for at least 20%.',
'Receitas de {0}': '{0} income',
'Registro de gastos': 'Spending log', 'Reserva de emergência': 'Emergency fund', 'Controle de dívidas': 'Debt tracker',
'Comece aqui': 'Start here', 'o plano do mês': 'your plan for the month', 'Sobram {0}': '{0} left', 'Faltam {0}': '{0} short',
'gastos em {0} de {1} planejados': 'spent in {0} of {1} planned', 'gastos em {0}': 'spent in {0}', 'de {0}': 'of {0}', 'defina sua meta': 'set your target',
'1 ativo na carteira': '1 holding in your portfolio', '{0} ativos na carteira': '{0} holdings in your portfolio', 'lance sua primeira compra': 'add your first purchase',
'1 meta': '1 goal', '{0} metas': '{0} goals', 'pedem {0} por mês': 'need {0} a month', 'crie a primeira': 'create your first one',
'Sem dívidas': 'No debts', 'parcelas não cobrem os juros': 'payments do not cover the interest', 'livre em {0}': 'debt-free in {0}', 'cadastre se tiver alguma': 'add any you have',
'Abrir →': 'Open →', 'Você {0}': 'You {0}', 'Reserva': 'Emergency fund', 'Meta': 'Goal',

/* ---------- orçamento ---------- */
'Orçamento do mês': 'Monthly budget',
'O plano do mês: lance o que entra e defina quanto da receita vai para cada uma das seis categorias. O valor de cada categoria é calculado pelo percentual.':
  'Your plan for the month: add what comes in and decide how much of your income goes to each of the six categories. Each category amount is calculated from its percentage.',
'Entenda as seis categorias': 'Learn about the six categories', '+ Adicionar receita': '+ Add income', 'Despesas por categoria': 'Expenses by category',
'<h3>Ainda não há orçamento para {0}</h3>': '<h3>No budget for {0} yet</h3>',
'Você pode partir do orçamento de {0} e ajustar o que mudou.': 'You can start from the {0} budget and adjust what changed.',
'Comece lançando suas receitas e despesas planejadas.': 'Start by adding your income and planned expenses.',
'Copiar de {0}': 'Copy from {0}', 'Começar em branco': 'Start from scratch',
'Descrição': 'Description', 'Categoria': 'Category', 'Valor': 'Amount', 'Remover': 'Remove', 'Linha removida.': 'Line removed.',
'Sobram {0} este mês': '{0} left this month', 'Faltam {0} este mês': '{0} short this month',
'Lance as receitas para ver quanto vai para cada categoria.': 'Add your income to see how much goes to each category.',
'Os percentuais somam 100% da receita.': 'The percentages add up to 100% of income.',
'Faltam {0} para fechar 100% da receita ({1} sem destino).': '{0} left to reach 100% of income ({1} unassigned).',
'Os percentuais passam de 100% em {0}. Reduza alguma categoria.': 'The percentages go over 100% by {0}. Lower one of the categories.',
'% da receita': '% of income', 'Total': 'Total', 'Percentual da receita para {0}': 'Percent of income for {0}',
/* categorias */
'Custos fixos': 'Fixed costs', 'Conforto': 'Comfort', 'Prazeres': 'Fun', 'Liberdade financeira': 'Financial freedom', 'Conhecimento': 'Knowledge',
'Salário': 'Salary', 'Renda extra': 'Side income', 'Aluguéis': 'Rental income', 'Pró-labore': "Owner's draw", 'Empresa / CNPJ': 'Business (company)', 'Outros': 'Other',

/* ---------- gastos ---------- */
'Escreva ou fale o gasto, como numa conversa, e ele é anotado na hora. Depois compare com o que você planejou no orçamento.':
  'Type or say what you spent, like in a chat, and it gets logged right away. Then compare it with what you planned in your budget.',
'Ex.: gastei 45 no mercado': 'E.g. spent 45 on groceries', 'Escreva um gasto': 'Type an expense', 'Falar o gasto': 'Say the expense', 'Parar de ouvir': 'Stop listening',
'Enviar': 'Send', 'Planejado x gasto real': 'Planned vs. actual',
'Cada barra enche conforme você registra gastos na categoria, até o valor planejado no orçamento.': 'Each bar fills up as you log spending in that category, up to the amount planned in your budget.',
'Gasto removido.': 'Expense removed.', '1ª parcela': '1st installment', 'Editar gasto': 'Edit expense', 'Salvar': 'Save', 'Valor da parcela': 'Installment amount', 'Clique duas vezes para editar': 'Double-click to edit', 'Toque duas vezes num gasto para mudar descrição, valor, data ou categoria.': 'Double-tap an expense to change its description, amount, date or category.', 'Clique duas vezes num gasto para mudar descrição, valor, data ou categoria.': 'Double-click an expense to change its description, amount, date or category.', 'Parcela {0} de {1}. Descrição, valor, categoria e pagamento mudam em todas as parcelas; mudando a data, as outras parcelas andam junto.': 'Installment {0} of {1}. Description, amount, category and payment change on every installment; if you change the date, the other installments move with it.', 'Digite um valor maior que zero.': 'Enter an amount greater than zero.', 'Escolha uma data.': 'Pick a date.', 'Gasto alterado.': 'Expense updated.', 'Gasto alterado e movido para {0}.': 'Expense updated and moved to {0}.', 'Remover gasto': 'Remove expense', 'Total do mês': 'Month total',
'{0} gastos de {1} planejados': '{0} spent of {1} planned', '{0} gastos em {1}': '{0} spent in {1}',
'<p class="note">Nenhum gasto anotado em {0}. Escreva no chat acima a cada compra.</p>': '<p class="note">No spending logged in {0}. Use the chat above after each purchase.</p>',
'Passou {0}': '{0} over', 'Restam {0}': '{0} left',
'<div class="msg b">Olá! Me conte seus gastos do jeito que falaria com alguém. Ex.: "gastei 45 no mercado", "uber 23,50 ontem" ou "paguei 120 de luz dia 5". Compra parcelada também: "geladeira 1200 em 12x" anota uma parcela em cada mês. Também entendo data e cartão: "20 no mercado dia 10 de dezembro no cartão Nubank" entra na fatura certa. Pix, débito e dinheiro também: "uber 23 no pix". Errou? Diga "na verdade foi 25" ou "era no Nubank". Somo para você: "uber shopping 14 + 14" anota 28. Pode mandar vários de uma vez.</div>':
  '<div class="msg b">Hi! Tell me what you spent the way you would tell a friend. E.g. "spent 45 on groceries", "uber 23.50 yesterday" or "paid 120 for electricity on the 5th". Installments too: "fridge 1200 in 12x" logs one payment in each month. Dates and cards work too: "20 at the grocery store on December 10 on my Chase card" goes into the right statement. Debit and cash too: "uber 23 with debit". Made a mistake? Say "actually it was 25". I add it up for you: "uber 14 + 14" logs 28. You can send several at once.</div>',
'Compra parcelada anotada: <b>{0}x de {1}</b> (total {2})': 'Installment purchase logged: <b>{0} payments of {1}</b> ({2} total)',
'Uma parcela em cada mês, de {0} a {1}.': 'One payment each month, from {0} to {1}.',
'parcela {0} de {1}': 'payment {0} of {1}', 'Compra parcelada removida.': 'Installment purchase removed.',
'Remover compra parcelada (todas as parcelas)': 'Remove installment purchase (all payments)',
'Cartões de crédito': 'Credit cards', 'opcional': 'optional', '+ Cartão': '+ Card', 'Cartão': 'Card', 'Sem cartão': 'No card',
'Cadastre seus cartões para ver a fatura de cada mês, já com as parcelas. Para ligar um gasto ao cartão, escreva o nome dele no chat (“geladeira 1200 em 12x no nubank”) ou escolha o cartão na resposta do chat. Com os avisos ligados no Perfil, você recebe um lembrete 3 dias antes e no dia do vencimento.':
  'Add your cards to see each month’s bill, installments included. To link an expense to a card, type its name in the chat (“fridge 1200 in 12x on chase”) or pick the card in the chat reply. With notifications on in your Profile, you get a reminder 3 days before and on the due date.',
'Nome do cartão (ex.: Nubank)': 'Card name (e.g. Chase)', 'Nome do cartão': 'Card name', 'Remover cartão': 'Remove card',
'Dia que fecha': 'Closing day', 'Dia que vence': 'Due day', 'Avisar 3 dias antes e no dia do vencimento': 'Remind me 3 days before and on the due date',
'Informe o dia do vencimento para ver a fatura.': 'Enter the due day to see the bill.', 'Fatura de {0}': '{0} bill', 'Fecha {0} · vence {1}': 'Closes {0} · due {1}',
'Próximas': 'Next', 'Não informado': 'Not set', 'Cartão de crédito': 'Credit card', 'Pix': 'Pix / transfer', 'Dinheiro': 'Cash', 'Débito': 'Debit',
'Forma de pagamento': 'Payment method', 'forma de pagamento': 'payment method', 'Pagamento': 'Payment', 'Por onde saiu o dinheiro': 'How the money went out',
'{0} dos gastos do mês': '{0} of this month’s spending', 'Sem gastos neste mês ainda.': 'No expenses this month yet.', 'Por onde saiu': 'Payment methods', '% do mês': '% of month',
'Por onde saiu o dinheiro em {0}': 'How the money went out in {0}', 'Diga no chat como pagou (“no pix”, “no débito”, “em dinheiro”, “no Nubank”) ou mude depois com dois cliques no gasto.': 'Tell the chat how you paid (“with debit”, “cash”, “on Chase”) or change it later by double-clicking the expense.', 'Próximas faturas': 'Upcoming bills', 'Total {0}': 'Total {0}', 'vence {0}': 'due {0}', 'Ver 1 compra': 'See 1 purchase', 'Ver {0} compras': 'See {0} purchases',
'Cartão removido. Os gastos continuam anotados.': 'Card removed. The expenses are still logged.',
'Anotado: <b>{0}</b>': 'Logged: <b>{0}</b>', ' em <span translate="no">{0}</span>': ' for <span translate="no">{0}</span>', ' (fica no histórico de {0})': ' (saved in the {0} history)', ' (entra nos gastos de {0})': ' (goes into {0} spending)',
'Lançamento removido.': 'Entry removed.', 'Desfazer': 'Undo',
'Pronto, apaguei o último lançamento.': 'Done, I deleted the last entry.', 'Não há lançamento para desfazer.': 'There is nothing to undo.',
'Em {0} você gastou {1} de {2} planejados. Maiores categorias: {3}.': 'In {0} you spent {1} of {2} planned. Top categories: {3}.',
'Em {0} você gastou {1}. Maiores categorias: {2}.': 'In {0} you spent {1}. Top categories: {2}.',
'Ainda não há gastos anotados em {0}.': 'No spending logged in {0} yet.',
'Não encontrei o valor. Tente algo como "gastei 30 na farmácia".': 'I could not find the amount. Try something like "spent 30 at the pharmacy".',
'Não entendi o valor em "{0}".': 'I did not understand the amount in "{0}".',
'Não achei o cartão "{0}" nos seus cartões. Escolha o cartão abaixo ou cadastre em Cartões de crédito, logo abaixo do chat.': 'I could not find the card "{0}" in your cards. Pick the card below or add it under Credit cards, right below the chat.',
'Você ainda não tem o cartão "{0}" cadastrado. Cadastre em Cartões de crédito, logo abaixo do chat, com os dias de fechamento e vencimento, e depois escolha o cartão aqui.': 'You have not added the card "{0}" yet. Add it under Credit cards, right below the chat, with its closing and due days, then pick it here.',
'Em qual cartão? Escolha abaixo para a compra entrar na fatura certa.': 'Which card? Pick it below so the purchase goes into the right statement.',
'Você ainda não tem cartão cadastrado. Cadastre em Cartões de crédito, logo abaixo do chat, com os dias de fechamento e vencimento, e depois escolha o cartão aqui.': 'You have not added a card yet. Add it under Credit cards, right below the chat, with its closing and due days, then pick it here.',
'A 1ª parcela entra na fatura de {0} (fecha {1}, vence {2}).': 'The 1st payment goes into the {0} statement (closes {1}, due {2}).',
'Entra na fatura de {0} (fecha {1}, vence {2}).': 'Goes into the {0} statement (closes {1}, due {2}).',
'Ouvindo… fale o gasto': 'Listening… say the expense',
'Cadastrar cartão': 'Add card', 'Cartão "{0}" não cadastrado': 'Card "{0}" not added yet', 'Nenhum cartão cadastrado': 'No card added yet',
'Não há lançamento para corrigir.': 'There is no entry to fix.', 'valor da parcela': 'installment amount', 'valor': 'amount', 'data': 'date', 'cartão': 'card', 'categoria': 'category', 'descrição': 'description',
'Não entendi o que corrigir. Tente "na verdade foi 25", "era no Nubank" ou "foi ontem".': 'I did not get what to fix. Try "actually it was 25", "it was on my Chase card" or "it was yesterday".',
'Corrigi: {0}.': 'Fixed: {0}.',
'Cartão "{0}" criado e ligado ao gasto. Falta só preencher o dia que fecha e o dia que vence.': 'Card "{0}" created and linked to the expense. Just fill in the closing day and the due day.',
'O microfone parou antes de ouvir. Toque nele de novo e fale logo depois.': 'The microphone stopped before hearing anything. Tap it again and speak right after.',
'Não tenho permissão para usar o microfone. Libere nas configurações do navegador ou digite o gasto.': 'I do not have permission to use the microphone. Allow it in your browser settings or type the expense.',
'Não tenho permissão para usar o microfone. No iPhone, ative o Ditado em Ajustes > Geral > Teclado e permita o microfone para o site. Ou toque na caixa de texto e use o microfone do teclado.': 'I do not have permission to use the microphone. On iPhone, turn on Dictation in Settings > General > Keyboard and allow the microphone for this site. Or tap the text box and use the keyboard microphone.',
'O reconhecimento de voz deste navegador não respondeu (ele precisa de internet, e alguns navegadores não oferecem esse serviço). Toque na caixa de texto e use o microfone do teclado, ou abra o planejador no Chrome.': 'Speech recognition in this browser did not respond (it needs internet, and some browsers do not offer it). Tap the text box and use the keyboard microphone, or open the planner in Chrome.',
'Não encontrei um microfone funcionando. Confira se outro app não está usando o microfone e tente de novo.': 'I could not find a working microphone. Check that no other app is using it and try again.',
'Não ouvi nada. Toque no microfone e fale logo em seguida, por exemplo: "gastei 45 no mercado".': 'I did not hear anything. Tap the microphone and speak right away, for example: "spent 45 at the grocery store".',
'No iPhone, o app instalado na tela de início não pode usar o reconhecimento de voz (é um limite da Apple). Toque na caixa de texto e use o microfone do teclado, ou abra o planejador pelo Safari.': 'On iPhone, the app installed on the Home Screen cannot use speech recognition (an Apple limitation). Tap the text box and use the keyboard microphone, or open the planner in Safari.',
'O microfone não funcionou neste navegador. Toque na caixa de texto e use o microfone do teclado para ditar o gasto.': 'The microphone did not work in this browser. Tap the text box and use the keyboard microphone to dictate the expense.',

/* ---------- dívidas ---------- */
'Liste cada dívida com saldo, juros e parcela. O plano mostra a ordem de quitação e quando você fica livre.': 'List each debt with its balance, interest and monthly payment. The plan shows the payoff order and when you will be debt-free.',
'Como sair das dívidas': 'How to get out of debt', '+ Nova dívida': '+ New debt', 'Plano de quitação': 'Payoff plan',
'Avalanche: maior juros primeiro': 'Avalanche: highest interest first', 'Bola de neve: menor saldo primeiro': 'Snowball: smallest balance first',
'Valor extra por mês para as dívidas': 'Extra money per month for debts',
'Quando uma dívida acaba, a parcela dela passa a reforçar a próxima da fila. A avalanche paga menos juros; a bola de neve dá vitórias mais rápidas.':
  'When a debt is paid off, its payment goes to the next one in line. The avalanche pays less interest; the snowball gives you quicker wins.',
'<h3>Nenhuma dívida registrada em {0}</h3>': '<h3>No debts recorded in {0}</h3>',
'Em {0} você tinha 1 dívida. Traga para este mês já com a parcela descontada do saldo, ou copie igual.': 'In {0} you had 1 debt. Bring it to this month with the payment already taken off the balance, or copy it as is.',
'Em {0} você tinha {1} dívidas. Traga para este mês já com a parcela descontada do saldo, ou copie igual.': 'In {0} you had {1} debts. Bring them to this month with the payment already taken off the balance, or copy them as is.',
'Se você tem alguma dívida, cadastre para montar o plano de quitação.': 'If you have any debt, add it to build your payoff plan.',
'Trazer de {0} descontando a parcela': 'Bring from {0} minus the payment', 'Copiar igual': 'Copy as is', 'Cadastrar dívida': 'Add a debt', 'Não tenho dívidas': 'I have no debts',
'Nome da dívida': 'Debt name', 'Credor ou nome': 'Lender or name', 'Remover dívida': 'Remove debt', 'Saldo devedor': 'Balance', 'Juros (% ao mês)': 'Interest (% per month)',
'Parcela mensal': 'Monthly payment',
'<p class="note">Nenhuma dívida cadastrada. Se você não deve nada, ótimo: siga para a reserva de emergência.</p>': '<p class="note">No debts added. If you owe nothing, great: move on to your emergency fund.</p>',
'Dívida removida.': 'Debt removed.', '<span class="note">Informe o saldo devedor.</span>': '<span class="note">Enter the balance.</span>', 'Informe o saldo devedor.': 'Enter the balance.',
'<span class="alert">A parcela não cobre os juros de {0} por mês: a dívida só cresce.</span>': '<span class="alert">The payment does not cover the {0} monthly interest: this debt keeps growing.</span>',
'Sozinha, termina em <b>{0}</b><br><span class="note">Juros deste mês: {1}</span>': 'On its own, it ends in <b>{0}</b><br><span class="note">Interest this month: {1}</span>',
'{0} em dívidas, sem data para quitar': '{0} in debt, no payoff date', 'Livre das dívidas em {0}': 'Debt-free in {0}',
'Total devido': 'Total owed', 'Atenção': 'Heads up', 'Aumente as parcelas ou o valor extra': 'Raise the payments or the extra amount', 'Quitação': 'Payoff',
'Juros a pagar': 'Interest to pay', 'Economia de juros com o plano': 'Interest saved with the plan', 'Dívida': 'Debt', 'quitada em {0}': 'paid off in {0}',
'<p class="note">A ordem de quitação aparece aqui quando as parcelas cobrem os juros.</p>': '<p class="note">The payoff order shows up here once the payments cover the interest.</p>',

/* ---------- reserva ---------- */
'Dinheiro guardado em aplicação segura e de resgate rápido, para atravessar imprevistos sem dívida.': 'Money kept somewhere safe and easy to withdraw, so you can get through surprises without going into debt.',
'Quanto guardar e onde deixar': 'How much to save and where to keep it', 'Seu perfil de renda': 'Your income type',
'Servidor público, renda estável (3 meses)': 'Government job, stable income (3 months)', 'CLT (6 meses)': 'Salaried employee (6 months)',
'Autônomo ou empresário (12 meses)': 'Self-employed or business owner (12 months)', 'Personalizado': 'Custom',
'Meses de cobertura': 'Months of coverage', 'Custo essencial por mês': 'Essential costs per month', 'Já tenho guardado': 'Already saved',
'Aporte mensal na reserva': 'Monthly contribution', 'Deixe o custo em branco para usar a soma dos Custos fixos do orçamento.': 'Leave the cost blank to use the Fixed costs total from your budget.',
'Meta da reserva': 'Emergency fund target', 'Do orçamento: {0}': 'From budget: {0}', 'Sua reserva está em {0}': 'Your emergency fund is at {0}',
'Informe o custo essencial e os meses de cobertura.': 'Enter your essential costs and the months of coverage.',
'Reserva completa: {0} cobrem {1} meses de custos essenciais. Daqui em diante, o aporte pode ir para as metas.': 'Emergency fund complete: {0} covers {1} months of essential costs. From now on, your contributions can go to your goals.',
'Você tem {0}. Faltam {1}, que chegam em {2} aportando {3} por mês (sem contar o rendimento).': 'You have {0}. {1} to go, which you will reach in {2} by adding {3} a month (not counting returns).',
'Você tem {0}. Faltam {1}. Defina um aporte mensal para ver em quanto tempo completa.': 'You have {0}. {1} to go. Set a monthly contribution to see how long it will take.',

/* ---------- metas ---------- */
'Para cada sonho, quanto falta e quanto guardar por mês até o prazo.': 'For each dream, how much is left and how much to save each month until the deadline.',
'Rendimento (% ao ano)': 'Return (% per year)', '+ Nova meta': '+ New goal', 'Nome da meta': 'Goal name', 'Remover meta': 'Remove goal', 'Valor da meta': 'Goal amount',
'Já guardado': 'Already saved', 'Prazo': 'Deadline',
'<p class="note">Nenhuma meta ainda. Uma viagem, a entrada de um imóvel, a troca do carro: cada sonho vira um marco na trilha.</p>': '<p class="note">No goals yet. A trip, a down payment on a home, a new car: every dream becomes a milestone on the trail.</p>',
'Meta removida.': 'Goal removed.', '<span class="note">Defina o valor da meta.</span>': '<span class="note">Set the goal amount.</span>', '<b>Meta alcançada.</b>': '<b>Goal reached.</b>',
'<span class="alert">O prazo é este mês.</span> Faltam {0}.': '<span class="alert">The deadline is this month.</span> {0} to go.',
'<span class="alert">Prazo vencido.</span> Faltam {0}.': '<span class="alert">Deadline passed.</span> {0} to go.',
'<b>{0}</b> por mês durante {1}<br><span class="note">{2} guardado, faltam {3}</span>': '<b>{0}</b> a month for {1}<br><span class="note">{2} saved, {3} to go</span>',
'1 meta pede {0} por mês': '1 goal needs {0} a month', '{0} metas pedem {1} por mês': '{0} goals need {1} a month',
'Aporte mensal para as metas': 'Monthly saving for goals', 'Metas e Liberdade financeira do orçamento': 'Goals and Financial freedom in your budget', 'Folga': 'Room to spare', 'Falta por mês': 'Short per month',

/* ---------- investimentos ---------- */
'Lance cada compra de ação e cada aplicação em renda fixa. A carteira atual soma tudo e mostra quanto vale hoje.': 'Add each stock purchase and each fixed income investment. Your portfolio adds it all up and shows what it is worth today.',
'Por onde começar a investir': 'Where to start investing', 'Novo lançamento': 'New entry', 'Tipo de lançamento': 'Entry type',
'Ações · renda variável': 'Stocks · equities', 'CDB e porquinho · renda fixa': 'CDs and savings · fixed income',
'Código da ação': 'Ticker', 'Ex.: PETR4': 'E.g. AAPL', 'Cotação atual': 'Current price', 'informe o código': 'enter the ticker', 'buscando...': 'searching...',
'Data da compra': 'Purchase date', 'Quantidade': 'Shares', 'Preço unitário (R$)': 'Price per share ($)', 'Total da compra': 'Purchase total',
'Nome': 'Name', 'Ex.: CDB Banco X, porquinho do Nubank': 'E.g. 12-month CD, high-yield savings', 'Data da aplicação': 'Date invested', 'Valor aplicado (R$)': 'Amount invested ($)',
'Juros': 'Interest', '% do CDI': '% of CDI', '% ao ano (taxa fixa)': '% per year (fixed rate)', 'Quanto do CDI (%)': 'Share of CDI (%)', 'Taxa (% ao ano)': 'Rate (% per year)',
'Lançar': 'Add', 'Lançamentos': 'Entries', 'Carteira atual': 'Current portfolio',
'Cotações ao vivo por enquanto só para ações da bolsa brasileira. O valor de hoje das suas ações usa o preço que você pagou.': 'Live quotes are only available for Brazilian stocks for now. Today’s value of your stocks uses the price you paid.',
'Ações do Brasil': 'Brazilian stocks', 'Ações EUA · stocks, ETFs e REITs': 'Stocks · ETFs and REITs', 'Ações EUA': 'US stocks', 'Ação EUA': 'US stock', 'EUA': 'US',
'As ações usam a cotação do dia, com atraso de alguns minutos.': 'Stocks use today’s price, delayed by a few minutes.', 'Ex.: AAPL, VOO ou O': 'E.g. AAPL, VOO or O',
'Preço unitário (US$)': 'Price per share (US$)', 'Para uma compra antiga, digite o preço que você pagou.': 'For an older purchase, enter the price you paid.', 'Dólar a {0}.': 'Dollar at {0}.',
'Atualizando cotações...': 'Updating quotes...', 'Não foi possível buscar as cotações agora (': 'Could not get quotes right now (', '). Tente de novo mais tarde.': '). Try again later.',
'Sem cotação para': 'No quote for', 'Cotações atualizadas às': 'Quotes updated at', 'cotação indisponível': 'quote unavailable', 'código não encontrado': 'ticker not found',
'sem conexão com a cotação': 'could not reach the quote service',
'Atualizar cotações': 'Update quotes', 'CDI atual (% ao ano)': 'Current CDI (% per year)', 'Ações': 'Stocks', 'Renda fixa': 'Fixed income', 'Renda variável': 'Equities',
'Renda fixa x Renda variável': 'Fixed income vs. equities',
'O valor de hoje da renda fixa é uma estimativa com juros compostos desde a data da aplicação, antes do imposto de renda. Rentabilidade passada não garante rentabilidade futura.':
  'Today’s value of fixed income is an estimate with compound interest since the date invested, before taxes. Past performance does not guarantee future results.',
'Preencha o código, a quantidade e o preço unitário.': 'Fill in the ticker, the number of shares and the price per share.',
'Preencha o valor aplicado e os juros.': 'Fill in the amount invested and the interest rate.', 'Aplicação lançada.': 'Investment added.',
'Rende {0} ao ano.': 'Earns {0} per year.', 'Compra de {0} {1} lançada.': 'Purchase of {0} {1} added.', '{0} investidos': '{0} invested',
'Patrimônio hoje': 'Net worth today', 'Ganho total': 'Total gain', 'Perda total': 'Total loss', '1 lançamento': '1 entry', '{0} lançamentos': '{0} entries',
'Ação': 'Stock', 'Venda': 'Sale', 'Desdobro ou bonificação': 'Split or bonus', 'Ajuste pela posição': 'Position adjustment', 'ações': 'shares', '+{0} ações': '+{0} shares', 'Remover lançamento': 'Remove entry', '{0} do CDI': '{0} of CDI', '{0} ao ano': '{0} per year', '{0} a.a.': '{0} p.a.', 'desde {0}': 'since {0}',
'<p class="note" style="margin:0">Nenhum lançamento ainda. Use o formulário ao lado para lançar a primeira compra ou aplicação.</p>': '<p class="note" style="margin:0">No entries yet. Use the form next to this to add your first purchase or investment.</p>',
'Qtd': 'Shares', 'Preço médio': 'Avg. price', 'Cotação': 'Price', 'Valor hoje': 'Value today', 'Ganho': 'Gain',
'<p class="note" style="margin:0">Nenhuma ação lançada.</p>': '<p class="note" style="margin:0">No stocks added.</p>',
'Aplicação': 'Investment', 'Aplicado': 'Invested',
'<p class="note" style="margin:0">Nenhuma aplicação em renda fixa lançada.</p>': '<p class="note" style="margin:0">No fixed income investments added.</p>',
'Renda fixa {0}': 'Fixed income {0}', 'Renda variável {0}': 'Equities {0}',
'Preço de fechamento de {0}. Confira com o valor que você pagou.': 'Closing price on {0}. Check it against what you paid.',

/* ---------- perfil ---------- */
'Sua conta, a aparência do site e suas preferências.': 'Your account, the look of the site and your preferences.', 'Conta': 'Account',
'Escolher foto': 'Choose photo', 'Remover foto': 'Remove photo', 'Como você quer ser chamado': 'What should we call you', 'Seu nome': 'Your name',
'Enviamos um link para o seu e-mail. Ao abrir o link, você cria a nova senha.': 'We will email you a link. Open it to create your new password.',
'Enviar link para alterar a senha': 'Send link to change password', 'Excluir conta': 'Delete account',
'Apaga sua conta e todos os seus dados para sempre. Não dá para desfazer.': 'Deletes your account and all your data forever. This cannot be undone.',
'Excluir minha conta': 'Delete my account', 'Cancelar': 'Cancel', 'Preferências': 'Preferences', 'País, idioma e moeda': 'Country, language and currency',
'Muda a língua do app, a moeda e o jeito de escrever números e datas. Os valores que você já lançou não são convertidos.': 'Changes the app language, the currency and how numbers and dates are written. Amounts you already entered are not converted.',
'Idioma e moeda': 'Language and currency', 'Os valores já lançados são convertidos pelo dólar do dia.': 'Amounts you already entered are converted at today’s dollar rate.',
'Muda a língua do app, a moeda e o jeito de escrever números e datas. Os valores que você já lançou são convertidos pelo dólar do dia.': 'Changes the app language, the currency and how numbers and dates are written. Amounts you already entered are converted at today’s dollar rate.',
'Não consegui buscar o dólar de hoje para converter os valores. Verifique a internet e tente de novo.': 'I could not get today’s dollar rate to convert your amounts. Check your internet and try again.',
'Valores convertidos para dólar, com o dólar a {0}.': 'Amounts converted to dollars, with the dollar at {0}.', 'Valores convertidos para real, com o dólar a {0}.': 'Amounts converted to reais, with the dollar at {0}.',
'Avisos': 'Notifications',
'Receba um lembrete no celular ou no computador, mesmo com o app fechado.': 'Get a reminder on your phone or computer, even with the app closed.',
'Anotar os gastos': 'Log your spending',
'Se você ainda não anotou nada no dia.': 'If you haven’t logged anything that day.',
'Quando alguém tem que te pagar hoje, quando atrasou e, às segundas, quanto falta receber.': 'When someone owes you a payment today, when it’s late and, on Mondays, how much is still to collect.',
'Começo do mês': 'Start of the month',
'No dia 1, para montar o orçamento.': 'On the 1st, to set up your budget.',
'Horário dos avisos': 'Notification time',
'Ligar avisos neste aparelho': 'Turn on notifications on this device',
'Enviar um aviso de teste': 'Send a test notification',
'Desligar neste aparelho': 'Turn off on this device',
'No iPhone e no iPad, os avisos só funcionam com o app na tela de início. No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início. Abra o app pelo ícone, entre na sua conta e volte aqui no Perfil.': 'On iPhone and iPad, notifications only work with the app on your Home Screen. In Safari, tap Share and then Add to Home Screen. Open the app from its icon, sign in and come back here to Profile.',
'Este navegador não recebe avisos. Use o Chrome, o Edge, o Firefox ou o Safari atualizado.': 'This browser can’t receive notifications. Use an up-to-date Chrome, Edge, Firefox or Safari.',
'Entre na sua conta para receber avisos: eles olham os dados salvos na sua conta.': 'Sign in to get notifications: they use the data saved in your account.',
'Os avisos estão bloqueados para este app. Para liberar, abra os Ajustes do iPhone, toque em Notificações, escolha Peregrino e ligue Permitir Notificações.': 'Notifications are blocked for this app. To allow them, open iPhone Settings, tap Notifications, choose Peregrino and turn on Allow Notifications.',
'Os avisos estão bloqueados neste navegador. Para liberar, toque no cadeado (ou no ícone de ajustes) ao lado do endereço do site, permita as Notificações e recarregue a página.': 'Notifications are blocked in this browser. To allow them, tap the lock (or settings icon) next to the site address, allow Notifications and reload the page.',
'Não foi possível carregar seus avisos agora. Verifique a internet.': 'Couldn’t load your notifications right now. Check your internet.',
'Avisos ligados neste aparelho. Escolha o que quer receber:': 'Notifications are on for this device. Choose what you want to get:',
'Os avisos estão desligados neste aparelho.': 'Notifications are off on this device.',
'Ligando...': 'Turning on...',
'Para ligar, toque em Permitir quando o aparelho perguntar.': 'To turn them on, tap Allow when your device asks.',
'Pronto! Os avisos estão ligados neste aparelho.': 'Done! Notifications are on for this device.',
'Não foi possível ligar os avisos agora. Verifique a internet e tente de novo.': 'Couldn’t turn on notifications right now. Check your internet and try again.',
'Salvo.': 'Saved.',
'Não foi possível salvar agora. Verifique a internet e tente de novo.': 'Couldn’t save right now. Check your internet and try again.',
'Enviado. O aviso chega em alguns segundos.': 'Sent. The notification should arrive in a few seconds.',
'Não foi possível enviar o aviso de teste agora. Tente de novo mais tarde.': 'Couldn’t send the test notification right now. Try again later.',
'Desligando...': 'Turning off...',
'Avisos desligados neste aparelho.': 'Notifications turned off on this device.',
'Ative os avisos': 'Turn on notifications',
'Receba um lembrete para anotar os gastos, saber quem te deve e montar o orçamento do mês.': 'Get a reminder to log your spending, see who owes you and set up your monthly budget.',
'Ativar avisos': 'Turn on',
'Agora não': 'Not now',
'Ver como liberar': 'See how to allow',
'Entrar e ativar': 'Sign in to turn on',
'No iPhone, os avisos chegam pelo app. Coloque o Peregrino na tela de início e ative por lá.': 'On iPhone, notifications come through the app. Add Peregrino to your Home Screen and turn them on there.',
'Os avisos estão bloqueados neste aparelho. Veja como liberar no Perfil.': 'Notifications are blocked on this device. See how to allow them in Profile.',
"Apagar": "Delete", "App bloqueado": "App locked", "Digite seu PIN para ver seus números.": "Enter your PIN to see your numbers.", "Esqueci o PIN": "I forgot my PIN", "Muitas tentativas. Tente de novo em {0} s.": "Too many attempts. Try again in {0} s.", "PIN errado. Falta 1 tentativa antes de esperar.": "Wrong PIN. 1 attempt left before you have to wait.", "PIN errado. Restam {0} tentativas antes de esperar.": "Wrong PIN. {0} attempts left before you have to wait.", "Saia da conta neste aparelho e entre de novo com seu e-mail e senha. Seus dados estão salvos na conta. Depois, se quiser, crie um PIN novo no Perfil.": "Sign out on this device and sign in again with your email and password. Your data is saved in your account. Then, if you like, create a new PIN in Profile.", "Sair e entrar com a senha": "Sign out and use my password", "Saindo...": "Signing out...", "Sem conta, seus dados ficam só neste aparelho e o PIN protege esses dados. Para usar o app sem o PIN, é preciso apagar os dados deste aparelho e começar de novo.": "Without an account, your data lives only on this device and the PIN protects it. To use the app without the PIN, you need to erase the data on this device and start over.", "Apagar os dados deste aparelho": "Erase the data on this device", "Sim, apagar tudo": "Yes, erase everything", "Peça um PIN toda vez que abrir ou voltar para o app, para ninguém ver seus números se pegar seu celular ou computador.": "Ask for a PIN every time you open or return to the app, so nobody sees your numbers if they pick up your phone or computer.", "Criar PIN e ligar o bloqueio": "Create a PIN and turn on the lock", "Use de 4 a 8 números. Não use a data do seu aniversário nem números em sequência.": "Use 4 to 8 digits. Avoid your birthday or numbers in a row.", "PIN atual": "Current PIN", "PIN novo": "New PIN", "PIN": "PIN", "Repita o PIN": "Repeat the PIN", "Salvar PIN novo": "Save new PIN", "Ligar o bloqueio": "Turn on the lock", "Digite o PIN atual para desligar o bloqueio neste aparelho.": "Enter your current PIN to turn off the lock on this device.", "Desligar o bloqueio": "Turn off the lock", "Assim que sair do app": "As soon as I leave the app", "Depois de 1 minuto fora do app": "After 1 minute away from the app", "Depois de 5 minutos fora do app": "After 5 minutes away from the app", "Ligado neste aparelho. O app pede o PIN ao abrir e ao voltar para ele.": "On for this device. The app asks for the PIN when you open it and when you come back to it.", "Bloquear": "Lock", "Bloquear agora": "Lock now", "Trocar o PIN": "Change PIN", "Pronto, salvo.": "Done, saved.", "O PIN precisa ter de 4 a 8 números.": "The PIN must have 4 to 8 digits.", "Esse PIN é fácil de adivinhar. Escolha outro.": "That PIN is easy to guess. Choose another one.", "Os dois PINs não são iguais. Digite de novo.": "The two PINs don't match. Type them again.", "Este navegador não consegue guardar o PIN com segurança. Atualize o navegador e tente de novo.": "This browser can't store the PIN safely. Update your browser and try again.", "O PIN atual está errado.": "The current PIN is wrong.", "PIN trocado.": "PIN changed.", "Bloqueio ligado. Na próxima vez que você sair do app, ele vai pedir o PIN.": "Lock is on. Next time you leave the app, it will ask for the PIN.", "Não foi possível salvar o PIN. Tente de novo.": "Couldn't save the PIN. Please try again.", "Bloqueio desligado neste aparelho.": "Lock turned off on this device.", "Não foi possível conferir o PIN. Tente de novo.": "Couldn't check the PIN. Please try again.", "Bloqueio com PIN": "PIN lock", "Proteja seus números com um PIN": "Protect your numbers with a PIN", "Se quiser, o app pode pedir um PIN toda vez que você abrir, para ninguém ver seus números se pegar seu celular ou computador.": "If you like, the app can ask for a PIN every time you open it, so nobody sees your numbers if they pick up your phone or computer.", "Ligar agora": "Turn on now", "Desligar": "Turn off", "O PIN vale só para este aparelho. Ele não substitui a senha da sua conta.": "The PIN only applies to this device. It doesn't replace your account password.", 'Abrir o site em': 'Open the site on', 'Modo discreto: esconder os valores na tela (bom para usar em público)': 'Privacy mode: hide amounts on screen (good for public places)',
'Seus dados': 'Your data', 'Seu peregrino': 'Your pilgrim', 'Escolha quem sobe a montanha com você na página inicial.': 'Choose who climbs the mountain with you on the home page.',
'Aparência': 'Appearance', 'Escolha um tema pronto ou monte o seu. A mudança vale na hora e fica salva na sua conta.': 'Pick a ready-made theme or build your own. Changes apply right away and are saved to your account.',
'Cor principal (faixas e menu)': 'Main color (bands and menu)', 'Fundo': 'Background', 'Destaque (botões e realces)': 'Accent (buttons and highlights)',
'Conta conectada: seus dados ficam salvos na nuvem.': 'Account connected: your data is saved in the cloud.',
'Usando sem conta: os dados ficam só neste aparelho.': 'Using without an account: data stays on this device only.',
'Não foi possível abrir essa imagem. Tente outra (JPG ou PNG).': 'Could not open this image. Try another one (JPG or PNG).',
'Enviando...': 'Sending...', 'Excluindo...': 'Deleting...', 'Sim, excluir tudo': 'Yes, delete everything',
'Tem certeza? Sua conta e todos os seus dados serão apagados.': 'Are you sure? Your account and all your data will be deleted.',
'Não foi possível excluir agora. Tente de novo mais tarde.': 'Could not delete right now. Try again later.',
'Enviamos um link de confirmação para {0}. Depois de confirmar, entre aqui.': 'We sent a confirmation link to {0}. After confirming, sign in here.',
'Se existir uma conta com {0}, enviamos um link para criar uma nova senha.': 'If there is an account for {0}, we sent a link to create a new password.',
'Pronto. Enviamos o link para {0}. Abra o e-mail neste aparelho para criar a nova senha.': 'Done. We sent the link to {0}. Open the email on this device to create your new password.',
/* temas */
'Claro': 'Light', 'Padrão do site': 'Site default', 'Escuro': 'Dark', 'Fundo escuro para a noite': 'Dark background for nighttime', 'Automático': 'Automatic',
'Segue o claro/escuro do aparelho': 'Follows your device light/dark setting', 'Oceano': 'Ocean', 'Azul profundo': 'Deep blue', 'Vinho': 'Wine', 'Bordô elegante': 'Elegant burgundy',
'Terra': 'Earth', 'Marrom e mostarda': 'Brown and mustard', 'Grafite': 'Graphite', 'Cinza escuro e laranja': 'Dark gray and orange', 'Você escolhe as cores': 'You pick the colors',
'Outra cor': 'Another color',
/* peregrino */
'Prévia do seu peregrino': 'Preview of your pilgrim', 'Personagem': 'Character', 'Homem': 'Man', 'Mulher': 'Woman', 'Tigre': 'Tiger', 'Urso': 'Bear', 'Raposa': 'Fox',
'Coruja': 'Owl', 'Cachorro': 'Dog', 'Gato': 'Cat', 'Leão': 'Lion', 'Tom de pele': 'Skin tone', 'Cabelo': 'Hair', 'Curto': 'Short', 'Longo': 'Long', 'Preso': 'Tied up',
'Careca': 'Bald', 'Cor do cabelo': 'Hair color', 'Pelagem': 'Fur', 'Cor da roupa': 'Outfit color', 'Acessórios': 'Accessories', 'Cajado': 'Staff', 'Mochila': 'Backpack', 'Chapéu': 'Hat',
'✓ Cajado': '✓ Staff', '✓ Mochila': '✓ Backpack', '✓ Chapéu': '✓ Hat',

/* ---------- rodapé, avisos, instalar ---------- */
'Conteúdo do Peregrino Investidor': 'Peregrino Investidor articles', 'Privacidade': 'Privacy', 'Instalar app': 'Install app', 'Apagar tudo': 'Delete everything',
'Confirmar: apagar tudo': 'Confirm: delete everything', 'Tudo apagado.': 'Everything deleted.',
/* ---------- restaurar do zero (por aba) ---------- */
'Restaurar do zero': 'Start over', 'Restaurar do zero: Orçamento': 'Start over: Budget', 'Restaurar do zero: Gastos': 'Start over: Spending',
'Restaurar do zero: Dívidas': 'Start over: Debts', 'Restaurar do zero: Reserva': 'Start over: Emergency fund', 'Restaurar do zero: Metas': 'Start over: Goals',
'Apagar todos os lançamentos': 'Delete all entries', 'Apagar lançamentos de investimentos': 'Delete investment entries',
'Sim, apagar': 'Yes, delete', 'Nada para apagar': 'Nothing to delete',
'Logo depois de apagar, aparece o botão Desfazer por alguns segundos, caso tenha sido engano.': 'Right after deleting, an Undo button shows up for a few seconds in case it was a mistake.',
'Apaga as receitas lançadas no orçamento. Os gastos, as dívidas e as outras abas continuam como estão.': 'Deletes the income entered in the budget. Spending, debts and the other tabs stay as they are.',
'Apaga os gastos registrados. O orçamento, as dívidas e as outras abas continuam como estão.': 'Deletes the logged expenses. The budget, debts and the other tabs stay as they are.',
'Apaga as dívidas cadastradas e o plano de quitação. O orçamento, os gastos e as outras abas continuam como estão.': 'Deletes your debts and the payoff plan. The budget, spending and the other tabs stay as they are.',
'Volta o perfil de renda, os meses de cobertura e os valores da reserva para o começo. As outras abas continuam como estão.': 'Resets the income profile, months of coverage and emergency fund amounts. The other tabs stay as they are.',
'Use quando importou a planilha errada ou quer recomeçar a carteira. A carteira e os gráficos são refeitos a partir do que sobrar. As outras abas continuam como estão.': 'Use it if you imported the wrong file or want to rebuild your portfolio. The portfolio and charts are recalculated from what is left. The other tabs stay as they are.',
'Apaga todas as metas. As outras abas continuam como estão.': 'Deletes all goals. The other tabs stay as they are.',
'Escolha o que voltar ao começo. Só a parte escolhida é apagada.': 'Choose what to start over. Only the part you choose is deleted.',
'Só o orçamento de {0}': 'Only the {0} budget', 'O orçamento de todos os meses': 'The budget for every month',
'Só os gastos de {0}': 'Only {0} expenses', 'Os gastos de todos os meses': 'Expenses for every month', 'Só os que vieram do extrato do banco': 'Only those imported from a bank statement',
'Só as dívidas de {0}': 'Only {0} debts', 'As dívidas de todos os meses': 'Debts for every month',
'Os dados da reserva de emergência': 'Your emergency fund data', 'Todos os lançamentos': 'All entries', 'Só os que vieram da planilha da B3': 'Only those imported from the B3 spreadsheet',
'Todas as metas': 'All goals', 'Tudo, em todas as abas': 'Everything, in every tab',
'Este mês não tem orçamento': 'This month has no budget', 'Já está no padrão': 'Already at the default', 'Perfil, custo, valor guardado e aporte': 'Profile, cost, amount saved and monthly deposit',
'as porcentagens das categorias voltam ao padrão': 'category percentages go back to the default', 'a conversa também é limpa': 'the chat is cleared too', 'de todos os meses': 'from every month',
'o valor extra e o plano voltam ao padrão': 'the extra amount and the plan go back to the default',
'O site volta a ficar como no primeiro dia. Seu perfil, tema e idioma continuam.': 'The app goes back to day one. Your profile, theme and language stay.',
'1 receita': '1 income item', 'receitas': 'income items', '1 mês': '1 month', 'meses': 'months', '1 gasto': '1 expense', 'gastos': 'expenses',
'1 dívida': '1 debt', 'dívidas': 'debts', 'lançamentos': 'entries', '1 meta': '1 goal', 'metas': 'goals',
'Orçamento do mês apagado.': 'Month budget deleted.', 'Orçamento apagado.': 'Budget deleted.', 'Gastos do mês apagados.': 'Month expenses deleted.', 'Gastos apagados.': 'Expenses deleted.',
'Gastos do extrato apagados.': 'Statement expenses deleted.', 'Dívidas do mês apagadas.': 'Month debts deleted.', 'Dívidas apagadas.': 'Debts deleted.', 'Reserva restaurada.': 'Emergency fund reset.',
'Lançamentos apagados.': 'Entries deleted.', 'Lançamentos da B3 apagados.': 'B3 entries deleted.', 'Metas apagadas.': 'Goals deleted.',
'Não foi possível gerar o arquivo. Tente de novo.': 'Could not create the file. Please try again.',
'Instalar o app': 'Install the app', 'Fica na tela inicial, abre em tela cheia e usa a mesma conta do site.': 'It sits on your home screen, opens full screen and uses the same account as the site.',
'No iPhone ou iPad (Safari)': 'On iPhone or iPad (Safari)', 'Toque no botão Compartilhar (o quadrado com a seta para cima).': 'Tap the Share button (the square with the arrow pointing up).',
'Escolha': 'Choose', 'Adicionar à Tela de Início': 'Add to Home Screen', 'Toque em': 'Tap', 'Adicionar': 'Add', 'No Android (Chrome)': 'On Android (Chrome)',
'Toque nos três pontinhos no canto de cima.': 'Tap the three dots in the top corner.', 'Adicionar à tela inicial': 'Add to Home screen', 'Confirme em': 'Confirm with',
'Instalar': 'Install', 'No computador (Chrome ou Edge)': 'On a computer (Chrome or Edge)', 'Clique no ícone de instalar na barra de endereço, à direita.': 'Click the install icon on the right side of the address bar.',
'Seus dados continuam guardados na sua conta: o que você lança no app aparece no site, e o contrário também.': 'Your data stays in your account: what you add in the app shows up on the site, and the other way around.',
'Entendi': 'Got it',
'Instale o Peregrino': 'Install Peregrino', 'É grátis, leve e usa a mesma conta do site.': 'It is free, light and uses the same account as the site.',
'Abre direto pelo ícone na tela inicial, em tela cheia.': 'Opens straight from the icon on your home screen, full screen.',
'Registrar um gasto fica a um toque de distância.': 'Logging an expense is one tap away.',
'Recebe os avisos de contas e faturas.': 'Get reminders for bills and card statements.',
'Para instalar no iPhone ou iPad': 'To install on iPhone or iPad', 'Para instalar': 'To install',
'Toque nos três pontinhos ou no menu do navegador.': 'Tap the three dots or the browser menu.',

/* ---------- tour e dicas ---------- */
'Pular': 'Skip', 'Voltar': 'Back', 'Próximo': 'Next', 'Começar a usar': 'Get started', 'Boas-vindas': 'Welcome', 'Passo {0} de {1}': 'Step {0} of {1}',
'Comece pelo Orçamento': 'Start with the Budget',
'Aqui você lança quanto ganha no mês e vê quanto pode ir para cada parte: contas fixas, metas, prazeres e as outras.': 'Here you add what you earn each month and see how much can go to each part: fixed bills, goals, fun and the rest.',
'Anote os gastos conversando': 'Log spending by chatting',
'Na aba Gastos, escreva o que gastou como numa mensagem, por exemplo “mercado 80” ou “uber 23,50 ontem”. O app entende e anota na hora.': 'In the Spending tab, type what you spent like a text message, for example “groceries 80” or “uber 23.50 yesterday”. The app understands it and logs it right away.',
'Monte sua reserva de emergência': 'Build your emergency fund',
'Diga quanto custa seu mês essencial e quanto já tem guardado. O app mostra a meta e em quanto tempo você chega lá.': 'Enter what your essential month costs and how much you have saved. The app shows your target and how long it will take to get there.',
'Mande sugestões e problemas': 'Send ideas and problems',
'Achou um erro ou teve uma ideia? Toque neste botão e me conte. Eu leio todas as mensagens.': 'Found a bug or have an idea? Tap this button and tell me. I read every message.',
'Pronto, é só começar': 'All set, just get started',
'Conhecer o app': 'Get to know the app', 'Fechar ✕': 'Close ✕', 'Vídeo tutorial': 'Video tutorial',
'Este é o Início': 'This is Home',
'Aqui fica o resumo do mês: quanto entrou, quanto saiu, quanto sobrou e a trilha até as suas metas. Vamos passar por cada aba.': 'Here is your month at a glance: what came in, what went out, what is left and the trail to your goals. Let’s go through each tab.',
'Acompanhe seus investimentos': 'Track your investments',
'Lance suas compras de ações, fundos, Tesouro e CDB. O app monta a carteira, calcula o preço médio e mostra quanto ela rendeu.': 'Add your purchases of stocks, funds and bonds. The app builds your portfolio, works out your average price and shows how much it has grown.',
'Defina suas metas': 'Set your goals',
/* Acertos (aba de contas divididas e valores a receber) */
'Acertos': 'Settle up', 'O que as pessoas te devem: contas divididas, vendas e parcelas. Marque quem já pagou e guarde o histórico.': 'What people owe you: split bills, sales and installments. Check off who has paid and keep the history.',
'+ Dividir uma conta': '+ Split a bill', '+ Valor a receber': '+ Money owed to you', 'Quem te deve': 'Who owes you', 'Quanto já entrou': 'How much has come in', 'Suas cobranças': 'Your receivables', 'Filtrar cobranças': 'Filter receivables',
'Em aberto': 'Open', 'Recebidas': 'Paid in full', 'Todas': 'All', 'Restaurar do zero: Acertos': 'Start over: Settle up',
'Conta dividida': 'Split bill', 'Valor a receber': 'Money owed to you', 'Recebido': 'Received', 'Nome do acontecimento': 'Event name', 'O que é': 'What it is', 'Ex.: Churrasco de sábado': 'E.g. Saturday BBQ', 'Ex.: Tênis vendido': 'E.g. Sneakers sold',
'Remover cobrança': 'Remove receivable', 'O que foi gasto': 'What was spent', 'Descrição do gasto': 'Expense description', 'Ex.: Carne': 'E.g. Meat', 'Remover item': 'Remove item', '+ Adicionar item': '+ Add item',
'Pessoas na divisão': 'People splitting', 'Eu também entro na divisão': 'I am part of the split too', 'De quem': 'From whom', 'Nome da pessoa': 'Person’s name', '1º pagamento': '1st payment', 'Valor total': 'Total amount', 'Em quantas vezes': 'Number of payments', 'Pagamentos': 'Payments',
'Pessoa {0}': 'Person {0}', 'Parcela {0} de {1}': 'Payment {0} of {1}', 'Pagamento único': 'Single payment', 'Desmarcar pagamento': 'Unmark payment', 'Marcar como pago': 'Mark as paid',
'Pagou em {0}': 'Paid on {0}', 'Venceu em {0}': 'Was due {0}', 'Vence em {0}': 'Due {0}', 'Ainda não pagou': 'Not paid yet',
'Só você na divisão. Aumente o número de pessoas.': 'Only you in the split. Increase the number of people.', 'Diga quantas pessoas dividem a conta.': 'Enter how many people split the bill.',
'Lance o que foi gasto para ver quanto cada um paga.': 'Enter what was spent to see how much each person pays.', 'Cada um paga <b>{0}</b>.': 'Each person pays <b>{0}</b>.', 'Você recebe {0} de 1 pessoa.': 'You get {0} from 1 person.', 'Você recebe {0} de {1} pessoas.': 'You get {0} from {1} people.',
'Sem valor para receber ainda.': 'Nothing to receive yet.', 'Informe o valor para acompanhar.': 'Enter the amount to track it.', 'Tudo recebido.': 'All received.', '<b>{0}</b> de {1} recebidos': '<b>{0}</b> of {1} received', '{0} de {1} pagaram': '{0} of {1} paid', '{0} de {1} pagas': '{0} of {1} paid',
'Copiar cobrança': 'Copy reminder', 'Nenhuma cobrança ainda. Dividiu um churrasco, vendeu alguma coisa ou emprestou dinheiro? Lance aqui e marque quem já pagou.': 'No receivables yet. Split a BBQ, sold something or lent money? Add it here and check off who has paid.',
'Nenhuma cobrança recebida por completo ainda.': 'Nothing paid in full yet.', 'Nada em aberto. Todo mundo já pagou.': 'Nothing open. Everyone has paid.', 'Sem nome': 'No name',
'Falta receber': 'Still to receive', '1 pessoa te deve': '1 person owes you', '{0} pessoas te devem': '{0} people owe you', 'Ninguém te deve agora': 'No one owes you right now', 'Já recebido': 'Received', '<b>{0}</b> de {1}': '<b>{0}</b> of {1}',
'Cobranças': 'Receivables', '1 em aberto': '1 open', '{0} em aberto': '{0} open', 'Mais antiga em aberto': 'Oldest open', 'há {0} dias': '{0} days ago', 'ontem': 'yesterday', 'hoje': 'today', 'amanhã': 'tomorrow', 'daqui a {0} dias': 'in {0} days', 'Nada pendente': 'Nothing pending',
'e mais {0} pessoas': 'and {0} more people', 'Ninguém te deve nada agora.': 'No one owes you anything right now.', 'recebido': 'received', 'Lance os valores para ver o gráfico.': 'Enter amounts to see the chart.',
'Total: {0} · {1} pessoas · {2} para cada': 'Total: {0} · {1} people · {2} each', 'Já pagaram': 'Already paid', 'Falta pagar': 'Not paid yet', 'De: {0}': 'From: {0}', 'Total: {0} em {1} vezes': 'Total: {0} in {1} payments', 'Total: {0}': 'Total: {0}', 'pago em {0}': 'paid on {0}', 'vence em {0}': 'due {0}', 'Falta receber: {0}': 'Still to receive: {0}',
'Cobrança copiada. É só colar no WhatsApp.': 'Reminder copied. Just paste it in a message.', 'Não consegui copiar. Tente de novo.': 'Could not copy. Try again.', 'Cobrança removida.': 'Receivable removed.',
'{0} a receber': '{0} to receive', 'todo mundo pagou': 'everyone has paid', 'divida uma conta ou cobre alguém': 'split a bill or track a debt',
'Apaga as cobranças e o histórico de quem pagou. As outras abas continuam como estão.': 'Deletes the receivables and the payment history. The other tabs stay as they are.', 'Todas as cobranças': 'All receivables', '1 cobrança': '1 receivable', 'cobranças': 'receivables', 'Cobranças apagadas.': 'Receivables deleted.', 'Só as que já foram recebidas': 'Only those paid in full', 'Cobranças recebidas apagadas.': 'Paid receivables deleted.',
'Acertos: contas divididas e cobranças': 'Settle up: split bills and money owed', 'Controle o que te devem': 'Track what you are owed',
'Dividiu um churrasco, vendeu alguma coisa ou alguém te paga em parcelas? Lance em Acertos: o app divide a conta, você marca quem já pagou e o histórico fica guardado.': 'Split a BBQ, sold something, or someone pays you in installments? Add it in Settle up: the app splits the bill, you check off who has paid and the history is kept.',
'Toque em <b>+ Dividir uma conta</b> para rachar um churrasco ou uma viagem (dá até para colar a lista de gastos do WhatsApp), ou em <b>+ Valor a receber</b> para uma venda, um empréstimo ou parcelas.': 'Tap <b>+ Split a bill</b> to split a BBQ or a trip (you can even paste the list from WhatsApp), or <b>+ Money owed to you</b> for a sale, a loan or installments.',
'Valor desta pessoa': 'This person’s amount', 'Cobrar no WhatsApp': 'Send a reminder on WhatsApp', 'Os outros pagam <b>{0}</b> cada.': 'The others pay <b>{0}</b> each.',
'Oi, {0}!': 'Hi {0}!', 'Oi!': 'Hi!', 'Total: {0} · {1} pessoas': 'Total: {0} · {1} people', '{0} Sua parte em {1} ficou {2}.': '{0} Your share of {1} is {2}.', '{0} Passando para lembrar da {1} de {2}: {3}, com vencimento em {4}.': '{0} Just a reminder about {1} for {2}: {3}, due {4}.', '{0} Passando para lembrar de {1}: {2}, com vencimento em {3}.': '{0} Just a reminder about {1}: {2}, due {3}.',
'Sua chave Pix, para ir junto na cobrança': 'Your Pix key, sent with the reminder', 'CPF, celular, e-mail ou chave aleatória': 'CPF, phone, email or random key',
'Data do evento': 'Event date', 'atrasado': 'overdue', 'Pagar até': 'Pay by', 'Data limite para pagar': 'Deadline to pay', 'Pagar até {0}': 'Pay by {0}', '{0} Sua parte em {1} ficou {2}, para pagar até {3}.': '{0} Your share of {1} is {2}, to pay by {3}.', 'Colar texto': 'Paste text', 'Texto com o que foi gasto': 'Text with what was spent', 'Cole aqui a mensagem do WhatsApp ou escreva do seu jeito: carne 480, refri 60, carvão 35': 'Paste a WhatsApp message here or type it your way: meat 120, soda 15, charcoal 10',
'Adicionar itens': 'Add items', 'Adicionar 1 item': 'Add 1 item', 'Adicionar {0} itens': 'Add {0} items', 'Cancelar': 'Cancel', 'Soma': 'Sum', 'Bate com o total do texto ({0}).': 'Matches the total in the text ({0}).',
'O texto fala em total de {0}, mas os itens somam {1}. Confira depois de adicionar.': 'The text says the total is {0}, but the items add up to {1}. Check after adding.', 'Os itens aparecem aqui conforme você escreve.': 'Items show up here as you type.',
'1 item adicionado.': '1 item added.', '{0} itens adicionados.': '{0} items added.',
'Cobrança': 'Receivable', 'Quem': 'Who', 'Situação': 'Status', 'Pago': 'Paid', 'Pago em / vence em': 'Paid on / due',
'Viagem, carro, casa: diga quanto quer juntar e até quando. O app calcula quanto guardar por mês, e cada meta vira uma bandeira na trilha do Início.': 'A trip, a car, a home: enter how much you want to save and by when. The app works out how much to set aside each month, and each goal becomes a flag on the Home trail.',
'Saia das dívidas com um plano': 'Get out of debt with a plan',
'Liste cada dívida com saldo, juros e parcela. O app mostra a ordem para quitar e quando você fica livre de cada uma.': 'List each debt with its balance, interest and payment. The app shows the order to pay them off and when you will be free of each one.',
'Ajuda e sugestões': 'Help and ideas',
'Ficou com dúvida, achou um erro ou teve uma ideia? Toque neste botão e me conte. Eu leio todas as mensagens.': 'Have a question, found a bug or have an idea? Tap this button and tell me. I read every message.',
'Seu menu': 'Your menu',
'Toque na sua foto para abrir este menu: Perfil, Planos, o vídeo tutorial, este passo a passo e Sair.': 'Tap your photo to open this menu: Profile, Plans, the video tutorial, this walkthrough and Sign out.',
'Toque na sua foto para abrir este menu: Perfil, Planos, o vídeo tutorial, este passo a passo e Entrar ou criar conta.': 'Tap your photo to open this menu: Profile, Plans, the video tutorial, this walkthrough and Sign in or create an account.',
'Sua conta': 'Your account', 'Entre ou crie sua conta': 'Sign in or create an account',
'No Perfil você troca a foto, o nome e a senha e vê o seu plano. Mais abaixo ficam o país e o idioma, o seu peregrino da trilha e as cores do app.': 'In Profile you change your photo, name and password and see your plan. Further down are your country and language, your trail hiker and the app colors.',
'Você está usando sem conta, então os dados ficam só neste aparelho. Crie uma conta grátis para guardar tudo com segurança e usar no celular e no computador. Mais abaixo ficam o país e o idioma, o seu peregrino da trilha e as cores do app.': 'You are using the app without an account, so your data stays only on this device. Create a free account to keep everything safe and use it on your phone and computer. Further down are your country and language, your trail hiker and the app colors.',
'Planos e mês grátis': 'Plans and free month',
'Você assina o Peregrino+. Aqui você vê o seu plano, a próxima cobrança e pode cancelar quando quiser.': 'You subscribe to Peregrino+. Here you see your plan and next charge, and you can cancel any time.',
'Você está no mês grátis do Peregrino+, com todos os módulos liberados. Faltam {0} dias. No fim, a conta volta sozinha para o Grátis, sem cobrança nenhuma.': 'You are in your free month of Peregrino+, with every module unlocked. {0} days left. At the end, your account goes back to Free on its own, with no charge at all.',
'O Grátis tem orçamento e registro de gastos. O Peregrino+ libera todos os módulos, e no primeiro acesso você ganha 30 dias grátis, sem cartão de crédito.': 'Free includes the budget and spending log. Peregrino+ unlocks every module, and you get 30 free days on your first visit, no credit card needed.',
'Para rever, toque em “Ver o tutorial” no Início para assistir ao vídeo, ou no “?” ao lado dele para fazer este passo a passo de novo.': 'To see it again, tap “Watch the tutorial” on Home for the video, or the “?” next to it to take this walkthrough again.',
'Para ver este tutorial de novo, use o botão “Ver o tutorial” no Início ou toque na sua foto aqui em cima.': 'To see this tutorial again, use the “Watch the tutorial” button on Home or tap your photo up here.',
'Comece adicionando sua renda em <b>Receitas</b>. O valor de cada categoria aparece sozinho.': 'Start by adding your income under <b>Income</b>. Each category amount fills in on its own.',
'Toque em <b>Começar em branco</b> e depois lance sua renda. O valor de cada categoria aparece sozinho.': 'Tap <b>Start from scratch</b> and then add your income. Each category amount fills in on its own.',
'Escreva no chat o que você gastou, como numa mensagem: “mercado 80”.': 'Type what you spent in the chat, like a text message: “groceries 80”.',
'Escolha seu perfil de renda e diga quanto já tem guardado. A meta é calculada para você.': 'Pick your income type and enter how much you have saved. Your target is calculated for you.',
'Lance sua primeira compra de ação ou aplicação em <b>Novo lançamento</b>.': 'Add your first stock purchase or investment under <b>New entry</b>.',
'Toque em <b>+ Nova meta</b> e diga quanto quer juntar e até quando.': 'Tap <b>+ New goal</b> and enter how much you want to save and by when.',
'Não tem dívidas? Ótimo, pode pular esta aba. Se tem, cadastre cada uma para ver a melhor ordem de pagar.': 'No debts? Great, you can skip this tab. If you have some, add each one to see the best order to pay them off.',

/* ---------- arquivos Excel e PDF ---------- */
'Resumo': 'Summary', 'Indicador': 'Indicator', 'Item': 'Item', 'Despesas planejadas': 'Planned expenses', 'Taxa de poupança (%)': 'Savings rate (%)', 'Gastos registrados': 'Logged spending',
'Total em dívidas': 'Total debt', 'Reserva guardada': 'Emergency fund saved', 'Sem previsão': 'No estimate', 'Aporte mensal': 'Monthly contribution', 'Progresso (%)': 'Progress (%)',
'Falta': 'To go', 'Tipo': 'Type', 'Receita': 'Income', 'Despesa': 'Expense', 'Data': 'Date', 'Valor (R$)': 'Amount ($)', 'Saldo (R$)': 'Balance ($)', 'Juros (% a.m.)': 'Interest (% per month)',
'Parcela (R$)': 'Payment ($)', 'Quitação prevista': 'Expected payoff', 'Valor (R$) ': 'Amount ($)', 'Guardado (R$)': 'Saved ($)', 'Falta (R$)': 'To go ($)', 'Aporte mensal (R$)': 'Monthly saving ($)',
'Gerado em': 'Created on', 'Receitas (R$)': 'Income ($)', 'Planejado (R$)': 'Planned ($)', 'Gasto real (R$)': 'Actual spending ($)', 'Sobra real (R$)': 'Actual left over ($)',
'Ativo': 'Asset', 'Juros / tipo': 'Interest / type', 'Classe': 'Class', 'Preço médio (R$)': 'Avg. price ($)', 'Cotação (R$)': 'Price ($)', 'Aplicado (R$)': 'Invested ($)',
'Valor hoje (R$)': 'Value today ($)', 'Preço unitário (R$) ': 'Price per share ($)', 'Total (R$)': 'Total ($)', 'Nada cadastrado': 'Nothing added', 'Sobra real': 'Actual left over',
'Receitas do mês ': 'Income this month', '{0} da receita': '{0} of income', 'Referência: {0}  ·  gerado em {1}': 'Month: {0}  ·  created on {1}',
'Orçamento de {0}': '{0} budget', 'Gastos de {0}': '{0} spending', 'Dívidas em {0}': 'Debts in {0}', 'Página {0} de {1}': 'Page {0} of {1}', 'Valor ': 'Amount',

/* ---------- bolha de sugestões (feedback.js) ---------- */
'Sugestões, ideias e bugs': 'Ideas, suggestions and bugs', 'Enviar sugestão, ideia ou problema': 'Send a suggestion, idea or problem', 'Ajude a melhorar o app': 'Help improve the app',
'Conte o que você achou. Eu leio todas as mensagens.': 'Tell me what you think. I read every message.', 'Fechar': 'Close', 'O que você quer enviar?': 'What do you want to send?',
'Sugestão': 'Suggestion', 'Ideia': 'Idea', 'Problema / bug': 'Problem / bug', 'Sua mensagem': 'Your message', 'Descreva o problema': 'Describe the problem', 'Escreva aqui': 'Write here',
'O que poderia ficar melhor?': 'What could be better?', 'Qual ideia você tem para o app?': 'What idea do you have for the app?',
'O que aconteceu? O que você estava fazendo quando deu o problema?': 'What happened? What were you doing when the problem appeared?',
'Contato (opcional)': 'Contact (optional)', 'E-mail ou @ do Instagram': 'Email or Instagram @', 'Só se quiser que eu responda.': 'Only if you want a reply.',
'Junto vão a página aberta e o tipo de aparelho e navegador, para ajudar a achar problemas. Veja a': 'The open page and your device and browser type are sent along to help find problems. See the',
'Enviando…': 'Sending…', 'Escreva um pouco mais antes de enviar.': 'Write a little more before sending.', 'Espere alguns segundos antes de enviar outra mensagem.': 'Wait a few seconds before sending another message.',
'Você já enviou muitas mensagens hoje. Tente de novo amanhã.': 'You have sent many messages today. Try again tomorrow.',
'Sem internet agora. Tente de novo quando conectar.': 'No internet right now. Try again when you are connected.', 'Não foi possível enviar. Tente de novo em instantes.': 'Could not send. Try again in a moment.',
'Obrigado!': 'Thank you!', 'Sua mensagem foi enviada.': 'Your message was sent.', 'Não preencha': 'Do not fill in',
/* ---------- investimentos: resumo, gráficos e carteira ---------- */
'Veja quanto seu dinheiro vale hoje, onde ele está e como cresceu. Para lançar uma compra ou aplicação, desça até Novo lançamento.': 'See what your money is worth today, where it is and how it has grown. To add a purchase or deposit, scroll down to New entry.',
'Evolução do patrimônio': 'Net worth over time', '3 meses': '3 months', 'Tudo': 'All', 'Desde o início': 'Since the start', 'Período': 'Period',
'Composição da carteira': 'Portfolio mix', 'Por tipo': 'By type', 'Por ativo': 'By holding', 'Ver por': 'View by',
'Patrimônio': 'Net worth', 'Valor aplicado': 'Amount invested', 'Perda': 'Loss',
'Cada compra de ação e cada aplicação em renda fixa. A carteira acima soma tudo.': 'Every stock purchase and fixed-income deposit. The portfolio above adds them all up.',
'% carteira': '% of portfolio', 'Últimos 3 meses': 'Last 3 months', 'sobre {0} aplicados': 'on {0} invested', 'Rentabilidade total': 'Total return',
'<b>{0}</b> da carteira': '<b>{0}</b> of portfolio', '1 ativo': '1 holding', '{0} ativos': '{0} holdings', '1 aplicação': '1 deposit', '{0} aplicações': '{0} deposits',
'Ações Brasil': 'Brazilian stocks', 'FIIs e ETFs': 'REITs and ETFs', 'FII / ETF': 'REIT / ETF', '1 tipo': '1 type', '{0} tipos': '{0} types',
'Ir para Novo lançamento': 'Go to New entry', 'Lance sua primeira compra para ver seu patrimônio crescer aqui.': 'Add your first purchase to watch your net worth grow here.',
'Sua carteira aparece aqui, separada por tipo e por ativo.': 'Your portfolio shows up here, split by type and by holding.',
'ações pelo preço de compra': 'stocks at purchase price',
'Até {0}, parte das ações aparece pelo preço de compra, porque o app ainda não tinha a cotação desses meses. Daqui para frente, o fechamento de cada mês fica guardado.': 'Through {0}, some stocks show at their purchase price because the app did not have prices for those months yet. From now on, each month’s closing price is saved.',
/* ---------- gráficos das abas ---------- */
'Receitas e gastos por mês': 'Income and spending by month', 'Gastos registrados': 'Logged spending', 'Para onde vai a receita': 'Where your income goes',
'Receita do mês': 'Income this month', '1 fonte de renda': '1 income source', '{0} fontes de renda': '{0} income sources', 'Planejado nas categorias': 'Planned across categories',
'<b>{0}</b> da receita': '<b>{0}</b> of income', 'Gasto até agora': 'Spent so far', '<b>{0}</b> do planejado': '<b>{0}</b> of plan', 'sem orçamento': 'no budget',
'Falta no mês': 'Short this month', 'Lance as receitas para ver o gráfico dos meses.': 'Add your income to see the monthly chart.', 'Sobra': 'Left over',
'Resumo do mês': 'Month summary', 'Resumo de {0}': '{0} summary', 'do planejado': 'of plan', 'Gasto': 'Spent', 'Ainda pode gastar': 'Still available', 'Passou do plano': 'Over plan',
'Por dia até o fim do mês': 'Per day until month end', 'Média por dia': 'Daily average', 'Gasto acumulado': 'Spent to date', 'Ritmo planejado': 'Planned pace', 'Gasto acumulado no mês': 'Spending so far this month',
'Registre um gasto no chat para ver o gráfico do mês.': 'Log an expense in the chat to see this month’s chart.', 'Dia {0}': 'Day {0}',
'da meta': 'of target', 'Guardado': 'Saved', 'Completa em': 'Complete by', 'Completa': 'Complete', 'Mês {0}': 'Month {0}',
'Caminho até a meta': 'Path to your target', 'Quantos meses você aguenta': 'How many months you can cover', 'Cobertura de hoje': 'Coverage today', 'Meta de cobertura': 'Coverage target',
'{0} meses': '{0} months', '{0} mês': '{0} month', '1 mês': '1 month',
'Seu guardado cobre <b>{0} de {1} meses</b> de custos essenciais ({2} por mês).': 'Your savings cover <b>{0} of {1} months</b> of essential costs ({2} a month).',
'Informe o custo essencial para ver quantos meses o guardado cobre.': 'Enter your essential costs to see how many months your savings cover.',
'Meta {0}': 'Target {0}', 'Reserva completa. Daqui em diante, o aporte pode ir para as metas.': 'Fund complete. From now on, your contributions can go to your goals.',
'No ritmo atual leva {0}. O gráfico mostra os próximos 5 anos.': 'At this pace it takes {0}. The chart shows the next 5 years.', 'Aportando {0} por mês, sem contar o rendimento.': 'Adding {0} a month, not counting interest.',
'Defina um aporte mensal para ver a reserva crescer mês a mês.': 'Set a monthly contribution to watch the fund grow month by month.',
'Progresso de cada meta': 'Progress on each goal', 'Quanto já foi atingido': 'How much you have reached', 'Suas metas': 'Your goals', 'Total das metas': 'All goals combined', 'atingido': 'reached',
'Alcançadas': 'Reached', '<b>{0}</b> do total': '<b>{0}</b> of the total', 'Falta guardar': 'Still to save', 'Aporte por mês': 'Monthly contribution', 'O orçamento separa <b>{0}</b>': 'Your budget sets aside <b>{0}</b>',
'Folga': 'Spare', '{0} de {1} · faltam {2}': '{0} of {1} · {2} to go', '{0} · meta alcançada': '{0} · goal reached', '{0} de {1}': '{0} of {1}', 'Defina o valor da meta.': 'Set the goal amount.',
'do total guardado': 'of the total saved', 'Defina o valor das metas para ver o gráfico.': 'Set your goal amounts to see the chart.',
'1 dívida': '1 debt', '{0} dívidas': '{0} debts', 'Economia com o plano': 'Saved with the plan', 'Parcelas por mês': 'Monthly payments', '{0} + {1} extra': '{0} + {1} extra', 'sem valor extra': 'no extra amount',
'Juros por mês': 'Interest per month', '<b>{0}</b> do que você paga vira juros': '<b>{0}</b> of what you pay goes to interest', 'Livre das dívidas': 'Debt-free', 'Sem data': 'No date',
'As parcelas não cobrem os juros.': 'Payments do not cover the interest.', 'em <b>{0}</b>': 'in <b>{0}</b>', 'O gráfico aparece quando as parcelas cobrem os juros.': 'The chart appears once payments cover the interest.',
'Saldo devedor mês a mês': 'Balance owed month by month', 'Com o plano de quitação': 'With the payoff plan', 'Pagando só as parcelas': 'Paying only the minimums', 'Com o plano': 'With the plan', 'Só as parcelas': 'Minimums only',
'Quem você deve': 'Who you owe', '{0} · {1} a.m.': '{0} · {1}/mo',
/* ---------- planos ---------- */
'Planos': 'Plans', 'Seu plano:': 'Your plan:', 'Ver planos': 'See plans', 'Gerenciar assinatura': 'Manage subscription', 'Grátis': 'Free', 'Seu plano': 'Your plan',
'Comece pelo Grátis, com orçamento e registro de gastos. O Peregrino+ libera todos os módulos para cuidar do dinheiro inteiro.': 'Start with Free, with your budget and spending log. Peregrino+ unlocks every module so you can manage all your money.',
'Para sempre, sem cartão de crédito.': 'Forever, no credit card needed.', 'Em breve': 'Coming soon', 'Novo': 'New', 'Período': 'Billing period', 'Mensal': 'Monthly', 'Anual': 'Yearly',
'Todos os módulos do Peregrino:': 'Every Peregrino module:', 'Quer saber quando abrir?': 'Want to know when it opens?', 'Seu e-mail': 'Your email', 'Quero ser avisado': 'Notify me',
'Assinar o Peregrino+': 'Subscribe to Peregrino+', 'Entre na sua conta para assinar': 'Sign in to subscribe', 'Cancelar assinatura': 'Cancel subscription', 'Toque de novo para confirmar': 'Tap again to confirm',
'por ano': 'per year', 'por mês': 'per month', 'Cancele quando quiser.': 'Cancel anytime.', 'Dá {0} por mês. Economia de {1}% sobre o mensal.': 'That is {0} a month. You save {1}% over monthly.',
'Orçamento do mês': 'Monthly budget', 'Registro de gastos por chat e voz': 'Spending log by chat and voice', 'Artigos e trilha do Peregrino Investidor': 'Peregrino Investidor articles and trail',
'Reserva de emergência': 'Emergency fund', 'Controle de dívidas': 'Debt tracker', 'Importar extrato do banco': 'Import bank statements', 'Baixar em Excel e PDF': 'Download as Excel and PDF',
'E os meus dados?': 'What about my data?', 'Nada se perde. Se um módulo não estiver no seu plano, os dados dele ficam guardados e voltam a aparecer quando você assinar.': 'Nothing is lost. If a module is not in your plan, its data stays saved and comes back when you subscribe.',
'Já posso assinar?': 'Can I subscribe now?', 'Ainda não. Por enquanto ninguém é cobrado. Deixe seu e-mail e avisamos quando abrir.': 'Not yet. For now nobody is charged. Leave your email and we will let you know when it opens.',
'Como vai ser o pagamento?': 'How will payment work?', 'No cartão de crédito, pelo Mercado Pago, todo mês ou uma vez por ano. O Peregrino não vê nem guarda os dados do seu cartão.': 'By credit card, through a secure payment provider, monthly or once a year. Peregrino never sees or stores your card details.',
'Posso cancelar?': 'Can I cancel?', 'Quando quiser, aqui mesmo ou no app do Mercado Pago. Você continua com o Peregrino+ até o fim do período pago e depois volta para o Grátis, sem perder seus dados.': 'Anytime, right here. You keep Peregrino+ until the end of the paid period, then go back to Free without losing your data.',
'Este módulo faz parte do Peregrino+. Com ele, você também tem:': 'This module is part of Peregrino+. With it, you also get:', 'Se você já usou este módulo, seus dados continuam guardados.': 'If you have used this module before, your data is still saved.',
'Ver os planos': 'See the plans', 'Voltar ao início': 'Back to home',
'Digite um e-mail válido.': 'Enter a valid email.', 'Enviando...': 'Sending...', 'Pronto! Avisamos você quando o Peregrino+ abrir.': 'Done! We will let you know when Peregrino+ opens.',
'Não deu para enviar agora. Tente de novo em instantes.': 'Could not send right now. Try again in a moment.', 'Abrindo o Mercado Pago...': 'Opening checkout...',
'Você já assina este plano.': 'You already have this plan.', 'Assinar de novo': 'Subscribe again', 'Pagamento devolvido': 'Payment refunded', 'assinatura cancelada, pagamento devolvido': 'subscription cancelled, payment refunded', 'Assine de novo e só pague a partir de {0}, quando acaba o período que você já pagou. Se cancelar antes disso, nada é cobrado.': 'Subscribe again and only pay from {0}, when the period you already paid ends. Cancel before then and you pay nothing.', 'O pagamento de {0} de {1} foi devolvido para você. A assinatura está cancelada e não haverá novas cobranças. Para assinar de novo, é só usar o botão aqui embaixo.': 'Your payment of {0} from {1} was refunded. The subscription is cancelled and you will not be charged again. To subscribe again, use the button below.', 'O pagamento foi devolvido para você. A assinatura está cancelada e não haverá novas cobranças. Para assinar de novo, é só usar o botão aqui embaixo.': 'Your payment was refunded. The subscription is cancelled and you will not be charged again. To subscribe again, use the button below.', 'Assinatura cancelada. Não haverá novas cobranças, e você continua com o Peregrino+ até {0}. Para assinar de novo, é só usar o botão aqui embaixo.': 'Subscription cancelled. You will not be charged again, and you keep Peregrino+ until {0}. To subscribe again, use the button below.', 'Assinatura cancelada. Não haverá novas cobranças. Para assinar de novo, é só usar o botão aqui embaixo.': 'Subscription cancelled. You will not be charged again. To subscribe again, use the button below.', 'Assinatura cancelada antes da primeira cobrança: nada foi cobrado e não haverá cobranças. Para assinar de novo, é só usar o botão aqui embaixo.': 'Subscription cancelled before the first charge: nothing was charged and nothing will be. To subscribe again, use the button below.', 'Assinatura cancelada. Como você cancelou em até 7 dias, devolvemos {0}. O estorno aparece no cartão conforme o prazo do seu banco. Não haverá novas cobranças.': 'Subscription cancelled. Since you cancelled within 7 days, we refunded {0}. The refund shows on your card according to your bank. You will not be charged again.', 'Assinatura cancelada. Não haverá novas cobranças.': 'Subscription cancelled. You will not be charged again.', 'Assinatura cancelada. Nada foi cobrado e não haverá cobranças.': 'Subscription cancelled. Nothing was charged and nothing will be.', 'Peregrino+ (teste grátis)': 'Peregrino+ (free trial)', 'assinatura cancelada': 'subscription cancelled', 'Sua assinatura foi cancelada e não haverá novas cobranças. Você pode assinar de novo quando quiser, aqui embaixo.': 'Your subscription was cancelled and there will be no more charges. You can subscribe again anytime, below.', 'Você ainda não assinou. Está usando o Peregrino+ de graça até {0}. Depois disso, volta para o Grátis, a menos que assine.': 'You have not subscribed yet. You are using Peregrino+ for free until {0}. After that you go back to Free, unless you subscribe.', 'Você está no plano Grátis. Para usar todos os módulos, assine o Peregrino+ aqui embaixo.': 'You are on the Free plan. To use every module, subscribe to Peregrino+ below.', 'Você já assina este plano. Atualizando...': 'You already have this plan. Updating...',
'Não deu para abrir o pagamento agora. Tente de novo em instantes.': 'Could not open checkout right now. Try again in a moment.', 'Cancelando...': 'Cancelling...',
'Assinatura cancelada. Você continua com o Peregrino+ até o fim do período pago.': 'Subscription cancelled. You keep Peregrino+ until the end of the paid period.',
'Não deu para cancelar agora. Tente de novo ou cancele pelo app do Mercado Pago.': 'Could not cancel right now. Please try again.', 'Conferindo seu pagamento...': 'Checking your payment...', 'Termos de uso': 'Terms of use', 'Peregrino+ Anual': 'Peregrino+ Yearly', 'Peregrino+ Mensal': 'Peregrino+ Monthly', 'Ativo': 'Active', 'Cancelado': 'Cancelled', 'Valor': 'Price', 'Último pagamento': 'Last payment', 'Próxima cobrança': 'Next charge', 'Acesso até': 'Access until', 'Teste grátis': 'Free trial', 'último dia': 'last day', 'faltam {0} dias': '{0} days left', 'Mudar para o anual': 'Switch to yearly', 'Economize no anual': 'Save with yearly', 'Primeira cobrança': 'First charge', 'Assine agora e só pague a partir de {0}, quando acaba o seu mês grátis. Se cancelar antes disso, nada é cobrado.': 'Subscribe now and only pay from {0}, when your free month ends. Cancel before then and you pay nothing.', 'Você ainda não pagou nada. A primeira cobrança será em {0}, depois do fim do mês grátis. Se cancelar antes disso, nada é cobrado.': 'You have not paid anything yet. The first charge will be on {0}, after your free month ends. Cancel before then and you pay nothing.', 'Mudar para o anual e economizar {0}%': 'Switch to yearly and save {0}%', 'A renovação é automática. Você pode cancelar quando quiser e continua com o Peregrino+ até o fim do período pago.': 'It renews automatically. You can cancel anytime and keep Peregrino+ until the end of the paid period.', 'Sua assinatura foi cancelada e não haverá novas cobranças. Você pode assinar de novo quando quiser.': 'Your subscription was cancelled and you will not be charged again. You can subscribe again anytime.', 'próxima cobrança em {0}': 'next charge on {0}', 'primeira cobrança em {0}': 'first charge on {0}', 'acesso até {0}': 'access until {0}', 'Simulação: nada foi cancelado.': 'Simulation: nothing was cancelled.', 'Teste grátis: último dia': 'Free trial: last day', 'Teste grátis: faltam {0} dias': 'Free trial: {0} days left', 'teste grátis, faltam {0} dias': 'free trial, {0} days left', 'Como funciona o mês grátis?': 'How does the free month work?', 'No primeiro acesso, você ganha 30 dias de Peregrino+, sem cartão de crédito. No fim, a conta volta sozinha para o Grátis, sem cobrança nenhuma.': 'When you first sign up you get 30 days of Peregrino+, no credit card needed. Afterwards your account goes back to Free on its own, with no charge.', 'Comece pelo Grátis, com orçamento e registro de gastos. O Peregrino+ libera todos os módulos para cuidar do dinheiro inteiro, e no primeiro mês ele é por nossa conta.': 'Start with Free, with your budget and spending log. Peregrino+ unlocks every module so you can manage all your money, and your first month is on us.', 'termos de uso': 'terms of use', 'Ao criar a conta você concorda com os': 'By creating an account you agree to the', 'e a': 'and the', 'Ao assinar, você concorda com os': 'By subscribing you agree to the', ', que explicam renovação, cancelamento e reembolso (inclusive os 7 dias para desistir com o dinheiro de volta).': ', which explain renewal, cancellation and refunds.', 'Seu e-mail para o pagamento': 'Your email for payment', 'Na próxima tela, pague com cartão de crédito, sem precisar de conta no Mercado Pago. Se você tem conta lá, use aqui o mesmo e-mail dela.': 'On the next screen, pay by credit card. No account needed.', 'No cartão de crédito, todo mês ou uma vez por ano, numa tela segura do Mercado Pago. Não precisa ter conta lá. O Peregrino não vê nem guarda os dados do seu cartão.': 'By credit card, monthly or once a year, on a secure payment page. Peregrino never sees or stores your card details.',
'Use o mesmo e-mail com que você entra no Mercado Pago, senão o pagamento pode ser recusado.': 'Use the same email you sign in with at the payment provider, or the payment may be declined.',
/* apresentação (antes de entrar) */
'Conheça o Peregrino': 'Meet Peregrino',
'Seu dinheiro organizado, um passo de cada vez': 'Your money organized, one step at a time',
'O Peregrino é um planejador financeiro pessoal. Monte o orçamento do mês, anote os gastos escrevendo ou falando e acompanhe dívidas, reserva, metas e investimentos num lugar só, no computador ou no celular.': 'Peregrino is a personal finance planner. Build your monthly budget, log expenses by typing or talking, and track debts, emergency fund, goals and investments in one place, on your computer or phone.',
'Começar grátis': 'Start for free',
'Já tenho conta': 'I have an account',
'Ver o tutorial em vídeo': 'Watch the video tutorial',
'O que o Peregrino faz': 'What Peregrino does',
'Cada parte da sua vida financeira tem uma página própria, e todas conversam entre si.': 'Each part of your financial life has its own page, and they all work together.',
'Divida a renda em seis categorias (custos fixos, conforto, metas, prazeres, liberdade financeira e conhecimento) e veja quanto sobra.': 'Split your income into six categories (fixed costs, comfort, goals, fun, financial freedom and knowledge) and see what is left.',
'Gastos por chat e voz': 'Expenses by chat and voice',
'Escreva ou fale "mercado 120", como numa conversa, e o gasto é anotado na hora. Depois compare com o que planejou.': 'Type or say "groceries 120", like in a chat, and the expense is logged right away. Then compare it with your plan.',
'Liste cada dívida com saldo, juros e parcela e veja a ordem de quitação e quando você fica livre.': 'List each debt with balance, interest and payment, and see the payoff order and when you will be debt free.',
'Descubra de quanto você precisa para imprevistos e acompanhe mês a mês até chegar lá.': 'Find out how much you need for the unexpected and track it month by month until you get there.',
'Viagem, carro, casa: veja quanto guardar por mês para cada sonho e quanto já conquistou.': 'Trip, car, home: see how much to save each month for each dream and how far you have come.',
'Sua carteira com preço médio, cotações do dia e gráficos.': 'Your portfolio with average cost, today’s prices and charts.',
'Importe direto a planilha da B3.': 'Import the B3 spreadsheet directly.',
'Dividiu a conta do churrasco ou emprestou dinheiro? Anote quem te deve e cobre pelo WhatsApp com um toque.': 'Split the bill for a barbecue or lent someone money? Keep track of who owes you and remind them on WhatsApp in one tap.',
'Traga os gastos do extrato do Nubank, Inter, Itaú e outros bancos, sem digitar um por um.': 'Bring in expenses from your bank statement without typing them one by one.',
'Artigos e vídeos sobre orçamento, dívidas, reserva e primeiros investimentos, numa trilha passo a passo.': 'Articles and videos on budgeting, debt, emergency funds and first investments, step by step.',
'Como funciona': 'How it works',
'Só e-mail e senha. Se preferir, use sem conta e os dados ficam só neste aparelho.': 'Just email and password. If you prefer, use it without an account and your data stays only on this device.',
'Monte o orçamento': 'Build your budget',
'Coloque sua renda e veja quanto vai para cada categoria. Um passo a passo mostra o caminho.': 'Enter your income and see how much goes to each category. A step-by-step guide shows the way.',
'Anote e acompanhe': 'Log and follow along',
'Registre os gastos no dia a dia e veja o mês, as dívidas, a reserva e as metas andarem.': 'Log your daily expenses and watch your month, debts, emergency fund and goals move forward.',
'Seus dados são só seus': 'Your data is yours alone',
'Só você acessa o seu planejamento, protegido pela sua senha.': 'Only you can access your plan, protected by your password.',
'O extrato do banco e a planilha da B3 são lidos no seu aparelho e não são enviados para nenhum servidor.': 'Bank statements and B3 spreadsheets are read on your device and never sent to any server.',
'Não pedimos senha de banco nem acesso às suas contas.': 'We never ask for your bank password or access to your accounts.',
'Você pode baixar tudo ou excluir a conta e os dados quando quiser.': 'You can download everything or delete your account and data whenever you want.',
'Comece grátis': 'Start for free',
'Grátis, para sempre:': 'Free, forever:',
'orçamento do mês e registro de gastos, sem cartão de crédito.': 'monthly budget and expense log, no credit card needed.',
'todos os módulos': 'every module',
' por {0} por mês ou {1} por ano': ' for {0} a month or {1} a year',
', em breve': ', coming soon',
'O primeiro mês do Peregrino+ é por nossa conta.': 'Your first month of Peregrino+ is on us.',
'Criar minha conta': 'Create my account',
'Política de privacidade': 'Privacy policy',
'Artigos do Peregrino Investidor': 'Peregrino Investidor articles',
/* ---------- lançar várias compras de uma vez (lancar-lote.js) ---------- */
'Lançar várias de uma vez': 'Add many at once', 'Lançar várias compras de uma vez': 'Add many trades at once',
'Tem muitas compras?': 'Lots of trades?', 'Lance várias de uma vez': 'Add many at once', ', colando da sua planilha.': ', pasting from your spreadsheet.',
'Cole a sua lista ou escreva uma compra por linha: código, quantidade, preço pago e data, na ordem que quiser. Pode copiar direto da sua planilha (Excel ou Google Planilhas), com ou sem a linha de títulos.': 'Paste your list or type one trade per line: ticker, quantity, price paid and date, in any order. You can copy straight from your spreadsheet (Excel or Google Sheets), with or without the header row.',
'Exemplo:': 'Example:', 'para venda, comece com': 'for a sale, start with', 'Lista de compras e vendas': 'List of buys and sells',
'O valor de cada linha é:': 'The amount on each line is:', 'O valor de cada linha é': 'The amount on each line is', 'Preço por ação': 'Price per share', 'Total pago': 'Total paid',
'Escolher planilha (Excel ou CSV)': 'Choose a spreadsheet (Excel or CSV)', 'Baixar modelo de planilha': 'Download a template',
'Resumo por ativo': 'Summary by holding', 'Comprou': 'Bought', 'Vendeu': 'Sold', 'Compra': 'Buy', 'ação': 'share',
'Cole ou escreva as compras acima': 'Paste or type your trades above', 'Marque os lançamentos para salvar': 'Check the entries to save',
'Lançar 1 lançamento': 'Add 1 entry', 'Lançar {0} lançamentos': 'Add {0} entries', 'Lançar {0}': 'Add {0}',
'1 lançamento feito de uma vez.': '1 entry added at once.', '{0} lançamentos feitos de uma vez.': '{0} entries added at once.',
'Total pago nas compras:': 'Total paid on buys:', '1 compra': '1 buy', '{0} compras': '{0} buys', '1 venda': '1 sale', '{0} vendas': '{0} sales', '1 ativo': '1 holding', '{0} ativos': '{0} holdings',
'1 linha não entrou. Corrija no texto acima:': '1 line was left out. Fix it in the text above:', '{0} linhas não entraram. Corrija no texto acima:': '{0} lines were left out. Fix them in the text above:',
'Linha {0}': 'Line {0}', 'e mais {0}...': 'and {0} more...',
'Não achei o código da ação.': 'Couldn’t find the ticker.', 'Falta a quantidade.': 'The quantity is missing.', 'Falta o preço pago.': 'The price paid is missing.',
'Falta a quantidade ou o preço pago (escreva os dois em números).': 'The quantity or the price paid is missing (write both as numbers).',
'Confira: entendi {0} {1} a {2} cada. Se for o contrário, escreva "ações" depois da quantidade.': 'Check: I read {0} {1} at {2} each. If it’s the other way around, write "shares" after the quantity.',
'Não entendi a data.': 'Couldn’t read the date.', 'A data está no futuro.': 'The date is in the future.', 'Sem data: entra com a data de hoje.': 'No date: it goes in with today’s date.',
'Parece já lançado (mesmo ativo, data, quantidade e preço). Marque se for outra compra.': 'Looks like it’s already logged (same holding, date, quantity and price). Check it if it’s another trade.',
'Arquivo grande demais.': 'File too large.', 'Lendo a planilha...': 'Reading the spreadsheet...',
'{0}: {1} lançamentos lidos. Confira abaixo.': '{0}: {1} entries read. Review them below.',
'Não encontrei compras em {0}. Confira se a planilha tem as colunas código, quantidade e preço.': 'No trades found in {0}. Check that the sheet has ticker, quantity and price columns.',
'Não consegui ler {0}. Salve como Excel (.xlsx) ou CSV e tente de novo.': 'Couldn’t read {0}. Save it as Excel (.xlsx) or CSV and try again.'
};

/* Textos que o app põe como HTML (<p class="note">...</p>) também valem quando aparecem soltos na página. */
(function () { var k, m, v; for (k in EN) { m = /^<(\w+)[^>]*>([^<]*)<\/\1>$/.exec(k); if (m && !EN[m[2]]) { v = /^<(\w+)[^>]*>([^<]*)<\/\1>$/.exec(EN[k]); if (v) EN[m[2]] = v[2]; } } })();
EN['As ações usam a cotação do dia (atraso de até 30 minutos).'] = 'Stocks use today’s price (up to 30 minutes delayed).';
var D = LOC.en ? EN : null;
function fill(tpl, a) { return tpl.replace(/\{(\d+)\}/g, function (m, i) { return a[+i] != null ? a[+i] : ''; }); }
/* Texto exato: devolve a tradução (mantendo os espaços das pontas) ou o próprio texto. */
function T(s) {
  if (!D || typeof s !== 'string') return s;
  var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), v = D[m[2]];
  if (v == null && m[2].indexOf(' ') >= 0) v = D[m[2].replace(/ /g, ' ')];
  return v == null ? s : m[1] + v + m[3];
}
/* Frases com valores: tl`Sobram ${x} este mês` procura a chave "Sobram {0} este mês". */
function tl(strs) {
  var a = [].slice.call(arguments, 1), k = '', i;
  if (D) { for (i = 0; i < strs.length; i++) { k += strs[i]; if (i < a.length) k += '{' + i + '}'; } if (D[k] != null) return fill(D[k], a); }
  for (k = '', i = 0; i < strs.length; i++) { k += strs[i]; if (i < a.length) k += a[i]; }
  return k;
}
window.T = T; window.t = tl;
if (!D) return;

/* Observador: traduz os textos fixos assim que aparecem na página. */
var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'data-tip'];
function fora(el) { return el.nodeName === 'SCRIPT' || el.nodeName === 'STYLE' || el.nodeName === 'TEXTAREA' || el.getAttribute('translate') === 'no'; }
function dentroDeFora(el) { for (; el && el.nodeType === 1; el = el.parentNode) if (fora(el)) return true; return false; }
function attrs(el) { for (var i = 0; i < ATTRS.length; i++) { var v = el.getAttribute(ATTRS[i]); if (v) { var w = T(v); if (w !== v) el.setAttribute(ATTRS[i], w); } } }
function texto(n) { var v = T(n.data); if (v !== n.data) n.data = v; }
function arvore(root) {
  if (root.nodeType === 3) { if (!dentroDeFora(root.parentNode)) texto(root); return; }
  if (root.nodeType !== 1 || dentroDeFora(root)) return;
  attrs(root);
  var w = document.createTreeWalker(root, 5, { acceptNode: function (n) { return n.nodeType === 1 && fora(n) ? 2 : 1; } }), n;
  while ((n = w.nextNode())) { if (n.nodeType === 3) texto(n); else attrs(n); }
}
new MutationObserver(function (ms) {
  for (var i = 0; i < ms.length; i++) {
    var m = ms[i];
    if (m.type === 'childList') { for (var j = 0; j < m.addedNodes.length; j++) arvore(m.addedNodes[j]); }
    else if (m.type === 'characterData') { if (!dentroDeFora(m.target.parentNode)) texto(m.target); }
    else if (m.type === 'attributes' && !dentroDeFora(m.target)) { var v = m.target.getAttribute(m.attributeName); if (v) { var w = T(v); if (w !== v) m.target.setAttribute(m.attributeName, w); } }
  }
}).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
document.addEventListener('DOMContentLoaded', function () { arvore(document.documentElement); });
})();
