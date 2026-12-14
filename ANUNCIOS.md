# Anúncios (Google AdSense)

O código dos anúncios está pronto em `anuncios.js` e **desligado** (`ANUNCIOS_ATIVOS=false`). Enquanto estiver desligado, nada do Google é carregado.

## Como funciona

- **Onde aparecem:** só nas páginas de artigos (`conteudo/`). Em cada artigo há dois lugares: no meio do texto e no fim, antes de "Continue lendo". Na lista de artigos, um lugar depois dos cartões. Cada anúncio leva a etiqueta "Publicidade".
- **Onde não aparecem:** dentro do planejador (orçamento, gastos, dívidas, investimentos, tela de entrar). Além de ser regra do AdSense não pôr anúncio em telas sem conteúdo próprio, não é bom colocar script de anúncio perto dos dados financeiros das pessoas.
- **Peregrino+ sem anúncios:** quem assina, ou está no mês grátis, não vê anúncios. O planejador guarda o plano no navegador (`pi-plano`) e `anuncios.js` lê.
- **Consentimento (LGPD):** antes de qualquer anúncio carregar, um aviso pergunta se a pessoa aceita anúncios personalizados. Quem recusa vê só anúncios não personalizados. A escolha fica em `pi-anuncios-escolha`, e dá para mudar pela política de privacidade.
- **Se o Google não tiver anúncio para mostrar**, o espaço some sozinho.

## Ver como fica antes de ligar

Abra um artigo com `?anuncios=teste` no fim do endereço, por exemplo `planejadorperegrino.com.br/conteudo/como-sair-das-dividas.html?anuncios=teste`. Aparecem caixas cinzas no lugar dos anúncios e o aviso de consentimento, sem carregar nada do Google. `?anuncios=off` volta ao normal. Isso só muda o seu navegador.

## Passo a passo para ligar

### 1. Criar a conta no AdSense

1. Entre em [adsense.google.com](https://adsense.google.com) com a sua conta Google e clique em **Começar**.
2. Site: `planejadorperegrino.com.br`. País: Brasil. Aceite os termos.
3. Preencha **Pagamentos > Informações de pagamento** (nome, endereço, CPF ou CNPJ). O Google manda um PIN por carta quando você passar de US$ 10, para confirmar o endereço.
4. Copie o seu **ID do editor**: fica em **Conta > Informações da conta** e tem o formato `pub-1234567890123456`.

### 2. Ligar o site à conta (antes da aprovação)

Mande o ID do editor para o Claude, ou faça você mesmo:

1. **ads.txt:** no arquivo `ads.txt` (na raiz do repositório), apague o `# ` do começo da última linha e troque os zeros pelo seu número.
2. **Verificação:** no `<head>` de `index.html` e das páginas de `conteudo/`, cole `<meta name="google-adsense-account" content="ca-pub-SEU_NUMERO">`.
3. Publique (commit). No AdSense, em **Sites**, clique em **Verificar** e escolha a opção da metatag. Depois clique em **Solicitar análise**.

A análise costuma levar de alguns dias a algumas semanas. O AdSense pede conteúdo próprio e útil: quanto mais artigos publicados, maior a chance de aprovar de primeira. Com poucos artigos, é comum a primeira resposta ser "conteúdo de pouco valor"; nesse caso, publique mais alguns e peça a análise de novo.

### 3. Mensagens de privacidade (Europa)

Em **Privacidade e mensagens > Regulamentos europeus**, crie a mensagem de consentimento do próprio Google e publique. É de graça e só aparece para quem visita da Europa (Portugal, por exemplo), onde o Google exige isso. Para os demais, vale o aviso do próprio site.

### 4. Criar os blocos de anúncio (depois de aprovado)

Em **Anúncios > Por bloco de anúncios > Anúncios de display**, crie dois blocos, os dois **Responsivos**:

- `Artigo - meio`
- `Artigo - fim`

Em cada um, o AdSense mostra um código com `data-ad-slot="1234567890"`. Copie só os números.

Deixe os **anúncios automáticos** desligados: eles espalham anúncios pela página sozinhos, inclusive onde não queremos.

### 5. Ligar no site

Em `anuncios.js`, no começo do arquivo:

```js
var ANUNCIOS_ATIVOS=true;
var CLIENTE='ca-pub-1234567890123456';
var BLOCOS={meio:'1111111111',fim:'2222222222'};
```

Publique. Os anúncios podem levar algumas horas para começar a aparecer.

### Para desligar

Volte `ANUNCIOS_ATIVOS` para `false` e publique.

## Bom saber

- **Nunca clique nos seus próprios anúncios** nem peça para amigos clicarem. O Google detecta e pode fechar a conta. Para ver como ficou, use `?anuncios=teste`.
- Quanto rende: depende quase só do número de visitas. Finanças é um dos temas que pagam melhor por anúncio, mas com poucas visitas o valor é pequeno no começo. O AdSense mostra a estimativa diária em **Relatórios**.
- O Google paga por transferência bancária quando o saldo passa do limite de pagamento (aparece em **Pagamentos**).
- Ao publicar um artigo novo a partir de `conteudo/modelo-de-artigo.html`, os anúncios já vêm junto.
