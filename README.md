# Planejador Peregrino

O Peregrino é o planejador financeiro pessoal gratuito. "O Peregrino Investidor" é o canal de conteúdo (artigos, Instagram e YouTube) que aparece na aba Conteúdo.

O planejador tem orçamento do mês, registro de gastos, controle de dívidas, reserva de emergência, metas e investimentos, cada um em sua página.

A aba **Acertos** (`#receber`) guarda o que as pessoas te devem, em `S.rec`: contas divididas (um churrasco com os itens gastos, dividido por N pessoas, com você entrando ou não na divisão) e valores avulsos (uma venda, um empréstimo ou parcelas que alguém te paga). Cada pessoa ou parcela tem um check de pago com a data, o histórico fica guardado e o botão **Copiar cobrança** monta um texto para mandar no WhatsApp. Dá para combinar um valor diferente para uma pessoa (`p.v`, o resto é dividido entre os outros), cobrar cada pessoa no WhatsApp pelo ícone ao lado dela e guardar a chave Pix (`S.recPix`, só no Brasil), que vai junto nas mensagens. Em **Colar texto**, a pessoa cola a lista de gastos do WhatsApp ou escreve corrido ("carne 480, refri 60, carvão 35") e `lerItens` separa os itens e valores, confere com a linha de total e mostra a lista antes de adicionar.

Na aba **Gastos**, o chat entende **compras parceladas**: "geladeira 1200 em 12x" (valor total) ou "12x de 150 no celular" (valor de cada parcela) viram uma parcela por mês a partir da data da compra, cada uma com `pc:{g,i,n}` em `S.log`. Remover, desfazer ou trocar a categoria de uma parcela vale para a compra inteira.

O chat também entende **dinheiro que entrou** ("recebi 500 de freela" vai para as Receitas do Orçamento) e **pagamento de fatura** ("paguei a fatura do nubank 900"): se as compras daquele cartão já foram anotadas nos últimos dois meses, não anota de novo e oferece "Anotar mesmo assim".

**Contas fixas** (`S.fixas`): aluguel, internet, assinaturas. A pessoa cria no botão "+ Conta fixa", em "Repetir todo mês" na resposta do chat ou escrevendo "aluguel 1800 todo dia 5" / "netflix 55,90 todo mês". Em cada mês a conta aparece como prevista e **não conta como gasto** até ela tocar em **Paguei**, que cria um gasto comum em `S.log` com `fx` (a conta) e `fxm` (o mês). O valor pode mudar só num mês (`vs`) ou de um mês em diante, dá para pular um mês (`pul`) ou parar (`fim`). Um gasto com o mesmo nome anotado à mão ou vindo do extrato vira o pagamento da conta, para não contar duas vezes.

**Virada do mês:** enquanto o mês atual está sem receitas ou sem dívidas e há um mês anterior com elas, o Início mostra "Janeiro começou" com um botão que traz tudo de uma vez (`virada()`), já descontando a parcela do saldo das dívidas.

**Cartões de crédito** (opcional, em `S.cartoes`: nome, dia que fecha, dia que vence, avisar): um gasto ligado a um cartão tem `ct`. Liga escrevendo o nome do cartão no chat ("... no nubank", "no cartão do itaú"; "no cartão" sem nome vale quando só há um) ou escolhendo o cartão na resposta do chat. Cada cartão mostra a fatura que vem (gastos depois do fechamento anterior até o fechamento dela; sem dia de fechamento, 7 dias antes do vencimento) e as próximas, já com as parcelas.

O site é estático (GitHub Pages), em um único arquivo (`index.html`) com as bibliotecas em `vendor/`.

## Apresentação (antes de entrar)

Quem abre o site sem estar logado vê primeiro a apresentação (`#intro` em `index.html`): o que o Peregrino é, os módulos, como funciona, privacidade e planos. "Criar conta grátis" abre a tela de entrar em Criar conta, "Entrar" e "Já tenho conta" em Entrar, e o voltar do navegador (ou "Conheça o Peregrino") volta para a apresentação. Vai direto para a tela de entrar quem já entrou neste aparelho, quem acabou de sair e quem abriu o link de nova senha. No contador de visitas ela aparece como `/apresentacao`. No topo, **Experimente agora** deixa anotar um gasto antes de ter conta (usa o leitor do chat de Gastos); o gasto fica no aparelho e vai junto quando a conta é criada. A chamada do topo muda conforme o anúncio (`utm_content`) ou o link (`#dividas`, `#metas`...): os textos ficam em `CHAMADAS`.

**Aulas na apresentação** (só no Brasil): antes da consultoria, a montanha e os 12 módulos (montados por `aulas.js` a partir de `FASES` e `MODULOS`) e o campo "Quero ser avisado". Os pedidos ficam na tabela `feedback` do Supabase, com a mensagem começando em `[Aulas]` e o e-mail em `contato`; o aviso é enviado à mão. Com `ESTUDOS_ABERTO=true`, o campo dá lugar ao botão que leva a criar conta e ver os planos. O link do site com `#aulas` abre direto nessa parte para quem não entrou.

Eventos no GoatCounter para ver onde as pessoas param: `experimentou-anotar`, `quero-criar-conta/<lugar>` (topo, experimente, como-funciona, planos, fixo e, para quem usa sem conta, inicio, chat, perfil, avisos), `cadastro-comecou`, `cadastro-erro`, `conta-criada` e `aulas-quero-aviso` (deixou o e-mail na parte das aulas). Quem usa sem conta e já tem dados vê o convite no Início e, no 3º gasto, uma vez no chat.

Os textos em inglês ficam em `i18n.js`.

## Peregrino Empresas

A aba **Empresas** (`#empresas`, só no Brasil) é o planejador financeiro do CNPJ, um módulo à parte com preço próprio. Tem apresentação, cadastro só com o CNPJ (dados da Receita pela BrasilAPI) e um planejador separado do pessoal: painel, lançamentos (contas a pagar e a receber), fluxo de caixa, DRE, orçamento, impostos (MEI, Simples, Presumido e Real) e dados da empresa. Dentro dele o menu mostra só as abas da empresa, e **Peregrino PF** volta para o pessoal. Os dados ficam em `S.emp`. Código em `empresas.js`; como funciona, regras de impostos e o que falta para cobrar: `EMPRESAS.md`.

## Aulas

A aba **Aulas** (`#aulas`, só no Brasil) leva à área de estudos de investimentos, para quem assina o plano Peregrino Estudioso ou foi liberado pelo CPF. Código em `aulas.js`, tabelas em `supabase/aulas.sql`. O conteúdo é pago e **não fica neste repositório**. Como ligar e abrir as vendas: `AULAS.md`.

## Consultoria financeira

`consultoria.js` coloca uma bolha com a foto do Ramon no canto inferior esquerdo (a de sugestões fica no direito), na apresentação, na tela de entrar, dentro do app e nas páginas de Conteúdo. Ela abre um painel que apresenta a consultoria de planejamento financeiro e tem um chat guiado (nome, o que a pessoa quer resolver, a situação de hoje e o melhor horário, sem IA) que monta a mensagem e abre o WhatsApp do Ramon com ela, ou leva direto ao WhatsApp com uma mensagem curta (número e texto em `WHATS` e `TEXTO`, no começo do arquivo). O valor não é fixo: depende do tema e do tempo, e é combinado no WhatsApp. Na primeira visita aparece uma vez um balãozinho "Quer ajuda com o seu planejamento?". A apresentação tem uma seção própria e o menu do perfil tem o item "Consultoria financeira"; qualquer elemento com `data-consultoria` abre o painel. Só aparece no Brasil, e some no celular na aba Gastos para não cobrir o chat.


## Onde ficam os dados

- **Sem conta:** os dados ficam só no navegador do visitante (localStorage).
- **Com conta:** e-mail e senha são gerenciados pelo Supabase Auth, e o planejamento fica na tabela `planos` do Supabase, protegida por Row Level Security para que cada pessoa acesse apenas a própria linha. Uma cópia fica no navegador e é apagada ao sair.
- **Mais de um aparelho:** antes de gravar, o app confere se a linha do banco ainda é a última que ele sincronizou (`atualizado`). Se outro aparelho gravou no meio, `juntar.js` junta as duas versões, comparando com essa última versão comum (guardada em `peregrino-investidor-v1:<id>|base`), e nada do outro aparelho se perde. Ao voltar para o app, ele também busca o que mudou.
- **Sem internet:** quem já entrou no aparelho abre com a cópia guardada, e o que mudar vai para a conta quando a conexão voltar. Sair sem internet avisa antes, porque apagaria o que ainda não foi enviado.
- A pessoa pode excluir a conta e todos os dados pelo Perfil (função `excluir_conta`).

A chave do Supabase no código é a chave pública (publishable), feita para ficar no navegador. Nunca coloque a chave secreta (service_role / secret) no site.

## Planos e cobrança

A estrutura do plano Grátis e do Peregrino+ (por módulo, com pagamento pelo Mercado Pago) já está no código, com a cobrança **desligada**. Como funciona e como ligar: `COBRANCA.md`.

## Importar extrato do banco

`importar.js` lê extratos em OFX, CSV, TXT ou Excel (Nubank, Inter, Itaú, BB, Bradesco, Caixa, BTG e outros) direto no navegador: o arquivo nunca é enviado a servidor nenhum. A pessoa revisa os gastos, ajusta categorias e só então eles entram no registro de gastos, como se tivessem sido anotados à mão. Entradas ficam de fora, pagamentos de fatura e o que já foi importado aparecem desmarcados, e as categorias escolhidas são lembradas na próxima importação. O script conversa com a página pelo objeto `window.PI`, definido no fim do script principal de `index.html`.

## Importar planilha da B3

`importar-b3.js` coloca o botão **Importar planilha da B3** em Investimentos > Lançamentos (só no Brasil). A pessoa baixa o Excel na Área do Investidor (investidor.b3.com.br) e escolhe o arquivo; ele é lido só no navegador. Funciona com três extratos:

- **Movimentação** (o recomendado): compras e vendas vêm como "Transferência - Liquidação" (Crédito = compra, Débito = venda, na data da liquidação). Desdobramentos e bonificações entram como ações a mais (preço 0 ou custo informado), o que baixa o preço médio. Dividendos, JCP e rendimentos são somados e mostrados, mas não viram lançamento. Grupamento, incorporação e afins aparecem num aviso para ajuste manual. Tesouro e CDB ficam de fora (a B3 não informa a taxa).
- **Negociação**: compras e vendas pela data do negócio; opções, termo e futuro ficam de fora. Se vier junto com a Movimentação, as liquidações da Movimentação são ignoradas para não duplicar.
- **Posição**: o que a pessoa tem hoje, pelo preço de fechamento; ela pode digitar o preço médio na conferência.

Aluguel de ações (empréstimo) aparece como "Transferência - Liquidação" de saída sem preço e volta como entrada da mesma quantidade: as duas linhas são ignoradas, porque a ação emprestada continua sendo da pessoa. Direitos de subscrição de FII (…12 a …15) viram a cota …11. Vendas maiores do que a quantidade lançada zeram o ativo (acontece quando faltam desdobramentos ou compras antigas no arquivo). O código fracionário (PETR4F) vira PETR4. Cada lançamento importado guarda uma chave (`imp`), então importar de novo não duplica; compras e vendas que batem com algo já lançado à mão (mesma ação, quantidade e preço, até 5 dias de diferença) aparecem desmarcadas.

Vendas e desdobramentos ficam em `S.lanc` com `op: 'v'` e `op: 'b'`. A carteira processa os lançamentos em ordem de data: a venda tira ações pelo preço médio (o preço médio não muda) e o desdobramento soma ações.

### Movimentação + Posição (as duas são pedidas)

A janela de importação tem dois lugares: 1) Movimentação (ou Negociação), 2) Posição. Cada arquivo vai para o lugar certo pelo conteúdo. Com as duas, o site confere o histórico com a posição de hoje (incluindo a aba de empréstimo de ativos, natureza "Doador"): uma venda com a quantidade exata que falta vira aluguel e sai da lista; o que ainda faltar ou sobrar vira um lançamento de ajuste (`op: 'a'`, quantidade com sinal, sem custo, sem mudar o preço médio); ativo que só aparece na Posição entra pelo preço de fechamento.

## Lançar várias de uma vez

`lancar-lote.js` coloca o botão **Lançar várias de uma vez** em Investimentos > Lançamentos (e um link no Novo lançamento), no Brasil e fora dele. É para quem tem muitas compras a preços diferentes ou já controla a carteira numa planilha. A pessoa cola a lista (do Excel, do Google Planilhas ou digitada, uma compra por linha, em qualquer ordem: `PETR4 100 32,50 15/03/2024`, `15/03/2024 R$ 32,50 PETR4 100`, `venda ITSA4 50 11,20 01/10/2024`). O código, a data e compra/venda são achados onde estiverem; os números ganham papel pelas palavras ao redor (`100 ações`, `qtd 100`, `R$ 32,50`, `a 32,50`, `total 3250`, `100 x 32,50`), por serem inteiros (quantidade, no Brasil) ou por um ser o produto dos outros dois (total). Se sobrarem dois inteiros sem pista, vale a ordem (quantidade e depois preço) e a linha mostra um "Confira", escolhe a própria planilha (Excel ou CSV) ou baixa um modelo. Com linha de títulos, as colunas são reconhecidas pelo nome (Código/Ativo, Data, Quantidade, Preço/Preço médio, Total, Operação), inclusive no extrato de Negociação da B3. Uma chave diz se o valor de cada linha é o preço por ação ou o total pago. O site lê na hora e mostra as linhas que não entendeu (com o número da linha), cada lançamento e o **resumo por ativo** (quantidade comprada, preço médio, total pago e vendas). Linha sem data entra com a data de hoje. O que é igual a um lançamento já feito (mesmo ativo, data, quantidade e preço) aparece desmarcado. No Brasil, códigos como AAPL viram ações dos EUA (em US$). Ao salvar, cada linha vira um lançamento comum em `S.lanc`, e o Desfazer volta tudo.

`posicao-inicial.js` coloca o botão **Lançar posição atual** em Investimentos > Lançamentos (e links no Novo lançamento e na janela da B3). É para quem já tem uma carteira (herdou, trocou de app, começou a controlar agora) e não quer lançar compra por compra: a pessoa lança só o que tem hoje, com o preço médio que já tem. Dois jeitos: **Digitar** (uma linha por ativo: código, quantidade e preço médio; dá para colar a lista da planilha no primeiro campo) ou, no Brasil, **Trazer da B3** (só a planilha de Posição da Área do Investidor; o mesmo ativo em várias corretoras é somado). A B3 não informa o preço médio, então a pessoa digita o de cada ativo (a linha mostra o fechamento como referência); se a planilha tiver uma coluna "Preço médio" ou "Custo médio", ele já vem preenchido. Cada ativo vira um lançamento em `S.lanc` na data da posição (hoje, por padrão) com `pi:1`, que aparece no histórico como "Posição inicial". Para a carteira é uma compra pelo preço médio, então as compras e vendas lançadas depois mudam a quantidade e o preço médio normalmente. Os que vieram da B3 levam `imp` e saem junto em "Apagar lançamentos da B3".

## Configuração do Supabase

Rode `supabase/schema.sql` uma vez no SQL Editor do Supabase. Ele cria a tabela, as regras de acesso e a função de excluir conta.

Política de privacidade: `privacidade.html`.

## App instalável (PWA)

O site também funciona como app: no celular, "Adicionar à tela inicial" (iPhone) ou "Instalar app" (Android/Chrome). Arquivos:

- `manifest.webmanifest`: nome, cores e ícones do app.
- `icons/`: ícones gerados a partir de `icons/icon.svg` e `icons/maskable.svg`.
- `sw.js`: guarda só os arquivos do próprio site para abrir rápido e sem internet. Páginas, scripts e estilos vêm sempre da rede primeiro (a cópia guardada só é usada sem internet), então uma atualização nunca mistura página nova com script antigo; bibliotecas (`vendor/`) e ícones usam a cópia guardada e atualizam em segundo plano. Não guarda nada do Supabase nem de outros endereços, então os dados de uma conta nunca ficam no cache. Ao mudar bibliotecas ou ícones, aumente `VERSAO` em `sw.js`. O app instalado (no iPhone, principalmente) fica com a página na memória ao sair e voltar; por isso, ao voltar depois de 1 minuto fora, a página confere se o `index.html` mudou e recarrega sozinha (sem recarregar com alguém digitando).

O mesmo código pode ser embrulhado depois com Capacitor para as lojas.

## Avisos (notificações)

Quem tem conta pode ligar avisos no Perfil: lembrete de anotar os gastos, Acertos que vencem ou atrasaram e o orçamento no dia 1. Quem envia, de hora em hora, é a função `avisos` do Supabase. Como funciona e como ligar: `AVISOS.md`.

## Google (SEO)

- Título, descrição, imagem de compartilhamento (`icons/og-image.png`, 1200×630) e dados estruturados ficam no `<head>` de `index.html`.
- `sitemap.xml` lista as páginas; envie pelo Google Search Console. Ao criar uma página nova, inclua-a lá.
- `robots.txt` só é lido pelo Google na raiz do domínio, então hoje vale apenas se o site ganhar domínio próprio.

## Conteúdo do Peregrino Investidor (artigos)

Os artigos ficam na pasta `conteudo/`, cada um em sua própria página (bom para o Google):

- `conteudo/index.html`: a lista de artigos.
- `conteudo/estilo.css`: o visual de todas as páginas de conteúdo.
- `conteudo/tema.js`: aplica nas páginas de conteúdo o tema que a pessoa escolheu no planejador (se mudar as cores dos temas em `index.html`, mude aqui também).
- `conteudo/modelo-de-artigo.html`: o modelo para criar artigos novos.

O app tem links para o conteúdo no menu ("Conteúdo"), no rodapé, na tela de entrar e no topo das páginas Orçamento, Dívidas, Reserva e Investimentos.

### Como publicar um artigo novo (dá para fazer pelo próprio site do GitHub)

1. **Crie a página.** Abra `conteudo/modelo-de-artigo.html`, copie todo o conteúdo e crie um arquivo novo em `conteudo/` com um nome curto, sem acentos e com hífens, por exemplo `conteudo/como-economizar-no-mercado.html`. Cole o modelo.
2. **Preencha.** Troque tudo o que está em MAIÚSCULAS: título (aparece em 5 lugares), resumo, nome do arquivo (no endereço), data no formato AAAA-MM-DD, tema e tempo de leitura. Escreva o texto entre as marcas "TEXTO DO ARTIGO" e "FIM DO TEXTO DO ARTIGO". **Apague a linha `<meta name="robots" content="noindex">`**, senão o Google não mostra a página.
3. **Coloque na lista.** Em `conteudo/index.html`, copie um bloco `<li>...</li>` dos cartões e troque o link, o tema, o título e o resumo. Se quiser, adicione o artigo novo também na lista "Continue lendo" dos outros artigos.
4. **Avise o Google.** Em `sitemap.xml`, copie uma linha `<url>...</url>` de um artigo e troque o endereço e a data.

Depois de salvar (commit), o GitHub Pages publica em um ou dois minutos.

Dicas: escreva o título como a pessoa pesquisaria no Google ("como sair das dívidas", e não "Saindo do vermelho"); mantenha o aviso de que o conteúdo é educativo; não indique produtos ou instituições específicas.

## Idiomas e países

`i18n.js` guarda os países (hoje Brasil e Estados Unidos) e o dicionário em inglês. A pessoa escolhe o país no Perfil ou na tela de entrar; daí saem a língua, a moeda e o formato de números e datas. A escolha fica no perfil da conta e em `pi-pais` no navegador. Um visitante novo com o navegador em outra língua abre em inglês; quem já tem dados continua no Brasil.

- O código continua em português. Textos fixos são traduzidos sozinhos; frases com valores usam `tl\`...\`` e ficam no dicionário com `{0}`, `{1}`.
- Nomes e descrições digitados pela pessoa ficam em elementos com `translate="no"` e nunca são traduzidos.
- Ações dos EUA (stocks, ETFs e REITs) usam a cotação da Finnhub (plano gratuito, chave `FINNHUB_TOKEN` em `index.html`), nas duas versões. Na versão Brasil, o valor vira reais pelo dólar do dia (AwesomeAPI), e o custo usa o dólar do dia da compra.
- Só no Brasil (classe `br-only`): artigos, cotações da brapi, CDI e importar extrato. Ao trocar de moeda (pelo botão de idioma no canto superior direito, pelo Perfil ou pela tela de entrar), os valores já lançados são convertidos pelo dólar do dia (AwesomeAPI).
