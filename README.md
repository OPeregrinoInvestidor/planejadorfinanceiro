# O Peregrino Investidor

Planejador financeiro pessoal gratuito: orçamento do mês, registro de gastos, controle de dívidas, reserva de emergência, metas e investimentos, cada um em sua página.

O site é estático (GitHub Pages), em um único arquivo (`index.html`) com as bibliotecas em `vendor/`.

## Onde ficam os dados

- **Sem conta:** os dados ficam só no navegador do visitante (localStorage).
- **Com conta:** e-mail e senha são gerenciados pelo Supabase Auth, e o planejamento fica na tabela `planos` do Supabase, protegida por Row Level Security para que cada pessoa acesse apenas a própria linha. Uma cópia fica no navegador e é apagada ao sair.
- A pessoa pode excluir a conta e todos os dados pelo Perfil (função `excluir_conta`).

A chave do Supabase no código é a chave pública (publishable), feita para ficar no navegador. Nunca coloque a chave secreta (service_role / secret) no site.

## Planos e cobrança

A estrutura do plano Grátis e do Peregrino+ (por módulo, com pagamento pelo Mercado Pago) já está no código, com a cobrança **desligada**. Como funciona e como ligar: `COBRANCA.md`.

## Importar extrato do banco

`importar.js` lê extratos em OFX, CSV, TXT ou Excel (Nubank, Inter, Itaú, BB, Bradesco, Caixa, BTG e outros) direto no navegador: o arquivo nunca é enviado a servidor nenhum. A pessoa revisa os gastos, ajusta categorias e só então eles entram no registro de gastos, como se tivessem sido anotados à mão. Entradas ficam de fora, pagamentos de fatura e o que já foi importado aparecem desmarcados, e as categorias escolhidas são lembradas na próxima importação. O script conversa com a página pelo objeto `window.PI`, definido no fim do script principal de `index.html`.

## Configuração do Supabase

Rode `supabase/schema.sql` uma vez no SQL Editor do Supabase. Ele cria a tabela, as regras de acesso e a função de excluir conta.

Política de privacidade: `privacidade.html`.

## App instalável (PWA)

O site também funciona como app: no celular, "Adicionar à tela inicial" (iPhone) ou "Instalar app" (Android/Chrome). Arquivos:

- `manifest.webmanifest`: nome, cores e ícones do app.
- `icons/`: ícones gerados a partir de `icons/icon.svg` e `icons/maskable.svg`.
- `sw.js`: guarda só os arquivos do próprio site para abrir rápido e sem internet. Páginas, scripts e estilos vêm sempre da rede primeiro (a cópia guardada só é usada sem internet), então uma atualização nunca mistura página nova com script antigo; bibliotecas (`vendor/`) e ícones usam a cópia guardada e atualizam em segundo plano. Não guarda nada do Supabase nem de outros endereços, então os dados de uma conta nunca ficam no cache. Ao mudar bibliotecas ou ícones, aumente `VERSAO` em `sw.js`.

O mesmo código pode ser embrulhado depois com Capacitor para as lojas.

## Google (SEO)

- Título, descrição, imagem de compartilhamento (`icons/og-image.png`, 1200×630) e dados estruturados ficam no `<head>` de `index.html`.
- `sitemap.xml` lista as páginas; envie pelo Google Search Console. Ao criar uma página nova, inclua-a lá.
- `robots.txt` só é lido pelo Google na raiz do domínio, então hoje vale apenas se o site ganhar domínio próprio.

## Conteúdo do Peregrino (artigos)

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
