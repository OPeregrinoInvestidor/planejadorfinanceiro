/* Aulas do Peregrino Investidor: a aba Aulas (#aulas). Só no Brasil. Veja AULAS.md.
   - #aulas é a apresentação, aberta para todos. #aulas/painel, /ao-vivo, /estudos... é a área de estudos, com menu próprio (body.aul).
   - Quem entra: quem assina o Peregrino Estudioso, quem o professor liberou pelo CPF e o próprio professor. Quem decide é o banco
     (supabase/aulas.sql): textos, questões e links das aulas ao vivo só chegam ao navegador de quem tem acesso.
     Por isso eles não ficam aqui nem no GitHub, que é público.
   - #aulas/alunos: a página do professor, com pedidos, alunos liberados, assinantes e aulas ao vivo. */
(()=>{'use strict';
const PI=window.PI,root=document.getElementById('au');if(!PI||!root)return;
if((window.PI_LOC||{pais:'BR'}).pais!=='BR')return;
const DOM=root.attachShadow({mode:'open'});
const $=s=>DOM.querySelector(s),$$=s=>[...DOM.querySelectorAll(s)],esc=PI.esc;

/* ---------- a trilha: fases e módulos (públicos, aparecem na apresentação) ---------- */

const FASES = [
  { n: 1, t: 'Arrumar a mochila', d: 'Colocar a casa em ordem antes de investir', mods: [1, 2, 3] },
  { n: 2, t: 'Primeiros passos', d: 'Entender como o dinheiro rende e começar com segurança', mods: [4, 5, 6] },
  { n: 3, t: 'A subida', d: 'Renda variável, uma classe de cada vez', mods: [7, 8, 9] },
  { n: 4, t: 'O cume', d: 'Cripto, impostos e a carteira completa', mods: [10, 11, 12] },
];

const MODULOS = [
  { n: 1, t: 'Mentalidade e organização', d: 'De onde você sai, para onde quer ir e quanto sobra por mês.',
    p: ['orcamento', 'Orçamento', 'Monte o orçamento do mês e anote os gastos de uma semana.'],
    tp: [['A sua relação com o dinheiro', 'Como hábitos, família e emoções influenciam o que você gasta e guarda.'],
         ['O retrato de hoje', 'Quanto entra, quanto sai, o que você tem e o que você deve.'],
         ['Orçamento que cabe na vida real', 'Dividir a renda em categorias sem viver de planilha.'],
         ['Metas com valor e prazo', 'Transformar "quero viajar" em um valor por mês.']] },
  { n: 2, t: 'Sair das dívidas', d: 'Por que os juros altos vêm antes de qualquer investimento.',
    p: ['dividas', 'Dívidas', 'Liste cada dívida com saldo, juros e parcela e veja a ordem de quitação.'],
    tp: [['Dívida que ajuda e dívida que prende', 'Como comparar o custo de cada uma pelo CET.'],
         ['Rotativo, cheque especial e consignado', 'Por que a mesma dívida custa tão diferente em cada linha.'],
         ['Bola de neve ou avalanche', 'Dois jeitos de escolher qual dívida pagar primeiro.'],
         ['Negociar e não voltar', 'Portabilidade, renegociação e o que mudar no orçamento.']] },
  { n: 3, t: 'Reserva de emergência', d: 'O dinheiro que evita uma nova dívida quando algo dá errado.',
    p: ['reserva', 'Reserva', 'Calcule o tamanho da sua reserva e registre o primeiro depósito.'],
    tp: [['Para que serve a reserva', 'O que é emergência e o que é só gasto que faltou planejar.'],
         ['Quanto guardar', 'De 3 a 12 meses de custo de vida, conforme a estabilidade da sua renda.'],
         ['Onde deixar', 'Liquidez, segurança e só depois rendimento.'],
         ['Usou? Como repor', 'Voltar ao plano sem culpa e sem parar as metas.']] },
  { n: 4, t: 'Como o dinheiro rende', d: 'Juros, inflação, Selic, CDI e o seu perfil de investidor.',
    p: ['metas', 'Metas', 'Coloque uma meta de longo prazo e veja quanto guardar por mês.'],
    tp: [['Juros compostos na prática', 'Por que o tempo pesa mais do que o valor inicial.'],
         ['Inflação e ganho real', 'Render 10% com inflação de 5% não é ganhar 10%.'],
         ['Selic, CDI e IPCA', 'As três siglas que aparecem em quase todo investimento.'],
         ['Risco, retorno, liquidez e perfil', 'O triângulo de toda escolha e o que o seu perfil diz sobre você.']] },
  { n: 5, t: 'Renda fixa', d: 'Tesouro Direto, CDB, LCI, LCA e crédito privado.',
    p: ['investimentos', 'Investimentos', 'Lance uma aplicação de renda fixa e acompanhe o rendimento.'],
    tp: [['Tesouro Direto', 'Selic, Prefixado e IPCA+: quando cada título faz sentido.'],
         ['CDB, LCI e LCA', 'Quem emite, como rende e o que o FGC cobre.'],
         ['Comparar taxas de verdade', 'CDB com imposto ou LCI: a conta que mostra qual paga mais.'],
         ['Marcação a mercado e crédito privado', 'Por que um título seguro pode aparecer no negativo.']] },
  { n: 6, t: 'Fundos e previdência', d: 'Investir com um gestor e planejar a aposentadoria.',
    p: ['metas', 'Metas', 'Crie a meta "aposentadoria" e simule o valor mensal.'],
    tp: [['Como funciona um fundo', 'Cotas, gestor, administrador e prazo de resgate.'],
         ['Taxas e come-cotas', 'O que sai do seu rendimento antes de chegar em você.'],
         ['PGBL ou VGBL', 'A diferença está no imposto e no tipo de declaração.'],
         ['Como ler a lâmina', 'Cinco itens para olhar antes de aplicar.']] },
  { n: 7, t: 'Ações', d: 'Ser sócio de empresas, com método e prazo longo.',
    p: ['investimentos', 'Investimentos', 'Importe a planilha da B3 ou lance uma compra e veja o preço médio.'],
    tp: [['O que é ser sócio', 'Ação, lucro, dividendos e por que o preço varia todo dia.'],
         ['Como comprar pela primeira vez', 'Corretora, home broker, lote e fracionário.'],
         ['Entender a empresa', 'Lucro, dívida, margem e os indicadores mais usados.'],
         ['Erros comuns', 'Dica quente, day trade e vender no susto.']] },
  { n: 8, t: 'Fundos imobiliários', d: 'Receber parte dos aluguéis sem comprar um imóvel.',
    p: ['investimentos', 'Investimentos', 'Lance um FII e registre os rendimentos recebidos.'],
    tp: [['O que é um FII', 'Cotas de galpões, shoppings, escritórios e títulos imobiliários.'],
         ['Tijolo, papel e híbrido', 'De onde vem a renda em cada tipo.'],
         ['Como avaliar', 'Vacância, contratos, P/VP e por que rendimento alto demais é alerta.'],
         ['Rendimentos e reinvestimento', 'O efeito de comprar novas cotas com o que você recebe.']] },
  { n: 9, t: 'ETFs e exterior', d: 'Diversificar com poucos produtos, no Brasil e fora dele.',
    p: ['investimentos', 'Investimentos', 'Veja na carteira quanto do seu dinheiro está em cada país.'],
    tp: [['O que é um ETF', 'Um fundo negociado em bolsa que segue um índice.'],
         ['Por que investir fora', 'Moeda, setores e empresas que não existem na bolsa brasileira.'],
         ['Caminhos para o exterior', 'ETF na B3, BDR ou conta em corretora de fora.'],
         ['Câmbio e custos', 'Spread, IOF e o risco de tentar acertar o dólar.']] },
  { n: 10, t: 'Criptomoedas', d: 'O que são, os riscos e quanto faz sentido ter.',
    p: ['investimentos', 'Investimentos', 'Defina um limite para cripto e acompanhe o peso na carteira.'],
    tp: [['Blockchain sem complicação', 'O registro público que torna o bitcoin possível.'],
         ['Bitcoin, ether e stablecoins', 'Três propostas diferentes com o mesmo nome de "cripto".'],
         ['Guardar com segurança', 'Corretora, carteira própria e a frase de recuperação.'],
         ['Golpes e tamanho da posição', 'Promessa de ganho fixo, pirâmides e quanto arriscar.']] },
  { n: 11, t: 'Impostos e custos', d: 'O que se paga, quando e como declarar.',
    p: ['investimentos', 'Investimentos', 'Confira o preço médio dos seus ativos: é ele que define o imposto.'],
    tp: [['Imposto na renda fixa', 'Tabela regressiva, IOF e a nova regra de LCI e LCA.'],
         ['Imposto na bolsa', 'Ações, FIIs, ETFs, compensação de prejuízo e DARF.'],
         ['Cripto e exterior', 'Limites, alíquotas e o que informar à Receita.'],
         ['A declaração anual', 'Informes de rendimento, bens e direitos e erros que levam à malha fina.']] },
  { n: 12, t: 'Sua carteira e o longo prazo', d: 'Juntar tudo em um plano que você consegue seguir.',
    p: ['investimentos', 'Investimentos', 'Compare a sua carteira de hoje com a divisão que você planejou.'],
    tp: [['Definir a divisão', 'Quanto em cada classe, a partir do objetivo, do prazo e do perfil.'],
         ['Aportar e rebalancear', 'Comprar o que ficou para trás sem tentar adivinhar o mercado.'],
         ['Independência financeira', 'Quanto é preciso juntar para viver de renda.'],
         ['O seu plano em uma página', 'As regras que você escreve hoje para seguir nos dias ruins.']] },
];

/* ---------- estilo: fica num shadow root, para não misturar com o resto do site ---------- */
const CSS=`*{box-sizing:border-box;min-width:0}
:host{display:block;--on:#f1f7f5;--on2:#cfe7e4;--on3:#a9cfc9;--side:light-dark(#0e3732,#0a2824);--up:light-dark(#1a7a43,#5fd38d);--trk:light-dark(#dfe9e7,#22332f);--topo:calc(56px + env(safe-area-inset-top,0px))}
h1,h2,h3{font-weight:800;line-height:1.08;margin:0;text-wrap:balance}
h1{font-size:clamp(34px,5vw,52px)}h2{font-size:clamp(25px,3vw,34px)}h3{font-size:18px;line-height:1.25}
p{margin:0}a{color:inherit}svg{display:block}
button,input,select{font:inherit;color:inherit}button{cursor:pointer}
:focus-visible{outline:3px solid var(--sun);outline-offset:2px}
[hidden]{display:none!important}
.wrap{max-width:1240px;margin:0 auto}
.i{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.mut{color:var(--mut)}.sm{font-size:14px}
.go,.sec,.lin{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:99px;min-height:46px;padding:10px 22px;font-weight:700;text-decoration:none;border:1px solid transparent;text-align:center}
.go{background:var(--sun);color:var(--sunink);font-weight:800}.go:hover{background:#ffc13d}
.sec{background:none;color:var(--on);border-color:color-mix(in srgb,var(--on) 40%,transparent)}
.lin{background:var(--bg);border-color:var(--line);color:var(--ink)}.lin:hover{border-color:var(--pine2)}
.go:disabled,.lin:disabled{opacity:.5;cursor:default}
.acts{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
/* apresentação */
.hero{background:var(--pine);color:var(--on);position:relative;overflow:hidden}
.hero .tx{padding:clamp(32px,5vw,64px) max(5vw,16px) 0;position:relative}
.hero .tx .wrap{display:grid;gap:16px}
.hero h1{color:#fff;max-width:15ch}.hero .lead{max-width:50ch;color:var(--on2);font-size:18px}
.hero .cena{margin-top:-8px}.hero .cena svg{width:100%;height:auto}
@media(min-width:900px){.hero .cena{margin-top:-250px}.hero .tx{z-index:1;pointer-events:none}.hero .tx a{pointer-events:auto}}
.band{padding:clamp(36px,5vw,68px) max(5vw,16px)}.band.alt{background:var(--card)}.band.esc{background:var(--pine);color:var(--on)}
.band .sub{color:var(--mut);max-width:62ch;margin:8px 0 26px}.esc .sub{color:var(--on2)}
.prof{display:grid;grid-template-columns:auto minmax(0,1fr);gap:clamp(20px,4vw,48px);align-items:center}
.prof img{width:clamp(110px,22vw,260px);aspect-ratio:1;border-radius:50%;border:5px solid var(--sun);object-fit:cover}
.prof p{max-width:60ch}
.fases{display:grid;gap:34px}
.fase{display:grid;grid-template-columns:minmax(0,260px) minmax(0,1fr);gap:14px 32px;border-top:2px solid var(--ink);padding-top:16px}
.fase ol{list-style:none;margin:0;padding:0;display:grid}
.fase li+li{border-top:1px solid var(--line)}
.fase details{padding:0}.fase summary{list-style:none;cursor:pointer;display:grid;grid-template-columns:40px minmax(0,1fr) 20px;gap:12px;align-items:center;padding:12px 0;min-height:56px}
.fase summary::-webkit-details-marker{display:none}.fase details[open] summary .i{transform:rotate(180deg)}
.num{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-weight:800;background:var(--sun);color:var(--sunink);flex:none}
.fase ul{margin:0 0 16px 52px;padding:0;list-style:none;display:grid;gap:8px}
@media(max-width:760px){.fase{grid-template-columns:minmax(0,1fr)}.prof{grid-template-columns:minmax(0,1fr)}.fase ul{margin-left:0}}
.tem{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:22px 32px}
.tem div{display:grid;gap:4px;align-content:start}.tem .i{color:var(--sun);width:28px;height:28px;margin-bottom:4px}.tem p{color:var(--on2);font-size:15px}
.faq{display:grid;gap:0;max-width:820px}.faq details{border-bottom:1px solid var(--line);padding:14px 0}.faq summary{font-weight:700;cursor:pointer;min-height:28px}.faq p{color:var(--mut);margin-top:8px}
.fim{color:var(--on2);font-size:14px;padding:28px max(5vw,16px);background:var(--pine)}.fim p{max-width:90ch}
/* área de estudos */
.area{display:grid;grid-template-columns:236px minmax(0,1fr);min-height:80vh}
.lado{background:var(--side);color:var(--on2)}
.lado nav{position:sticky;top:var(--topo);padding:20px 12px;display:grid;gap:4px}
.lado a{display:flex;gap:11px;align-items:center;text-decoration:none;font-weight:600;padding:10px 13px;border-radius:12px;min-height:46px;font-size:15.5px}
.lado a:hover{background:color-mix(in srgb,var(--side),#fff 10%)}.lado a[aria-current]{background:var(--sun);color:var(--sunink)}
.lado a{white-space:nowrap}.lado small{margin-left:auto;font-size:13px;opacity:.8}
.ponto{width:9px;height:9px;border-radius:50%;background:#ff5a4d;margin-left:auto}
.m{padding:clamp(18px,3vw,36px) clamp(16px,3.4vw,44px) 60px;max-width:1120px;width:100%;margin:0 auto}
.pg{display:grid;gap:22px;align-content:start}
.pg>header p{color:var(--mut);margin-top:6px;max-width:66ch}
@media(max-width:860px){.area{display:block}.lado{position:sticky;top:var(--topo);z-index:4}.lado nav{position:static;display:flex;overflow-x:auto;padding:6px 12px;scrollbar-width:none}.lado a{flex:none;min-height:44px;border-radius:99px;padding:8px 14px}.lado a .i{display:none}.lado small{display:none}.ponto{margin-left:4px}}
.mapa{background:var(--pine);color:var(--on);border-radius:22px;overflow:hidden;position:relative}
.mapa .ola{padding:22px clamp(18px,3vw,30px) 0;display:grid;gap:4px;position:relative}
.mapa .ola h1{font-size:clamp(28px,3.6vw,40px);color:#fff}.mapa .ola p{color:var(--on2)}
.mapa svg{width:100%;height:auto}
.mapa .cont{display:flex;gap:14px;flex-wrap:wrap;justify-content:space-between;align-items:center;padding:16px clamp(18px,3vw,30px);background:color-mix(in srgb,var(--pine),#000 22%)}
.mapa .cont small{color:var(--on3);font-size:14px}.mapa .cont b{display:block;font-size:19px;line-height:1.25}
@media(min-width:900px){.mapa .ola{position:absolute;max-width:480px}}
.st{cursor:pointer}.st:focus-visible{outline:none}.st:focus-visible circle{stroke:#fff;stroke-width:5}
.so-g{display:none}@media(min-width:900px){.so-g{display:block}.so-p{display:none}}
.nums{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;border-block:1px solid var(--line)}
.nums div{padding:14px 16px;display:grid;gap:2px}.nums div+div{border-left:1px solid var(--line)}
.nums b{font-size:28px;font-weight:800;line-height:1.1;font-variant-numeric:tabular-nums}.nums span{color:var(--mut);font-size:14px}
@media(max-width:640px){.nums{grid-template-columns:repeat(2,minmax(0,1fr))}.nums div{padding:12px}.nums div:nth-child(3){border-left:0}.nums div:nth-child(n+3){border-top:1px solid var(--line)}}
.duas{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;align-items:start}@media(max-width:760px){.duas{grid-template-columns:minmax(0,1fr)}}
.box{background:var(--card);border-radius:18px;padding:20px;display:grid;gap:14px;align-content:start}
.lst{display:grid}.lst>*{display:flex;gap:12px;align-items:center;padding:12px 0;text-decoration:none;min-height:52px;width:100%;text-align:left;background:none;border:0}
.lst>*+*{border-top:1px solid var(--line)}.lst .f{flex:1}.lst .f b{display:block;line-height:1.3}
a.li:hover b,button.li:hover b{text-decoration:underline}
.bar{height:8px;border-radius:9px;background:var(--trk);overflow:hidden}.bar i{display:block;height:100%;background:var(--pine2);border-radius:9px}
.br{display:grid;gap:5px}.br span{display:flex;justify-content:space-between;gap:10px;font-size:15px}
.sel{font-size:13px;font-weight:700;border-radius:99px;padding:3px 10px;background:var(--trk);white-space:nowrap}
.sel.ok{background:color-mix(in srgb,var(--up) 18%,var(--bg));color:var(--up)}.sel.y{background:var(--sun);color:var(--sunink)}
.ck{width:28px;height:28px;border-radius:50%;border:2px solid var(--line);display:grid;place-items:center;flex:none;color:transparent}.ck.on{background:var(--up);border-color:var(--up);color:var(--bg)}.ck .i{width:16px;height:16px;stroke-width:3}
.vivo{background:var(--pine);color:var(--on);border-radius:22px;padding:clamp(20px,3vw,32px);display:grid;grid-template-columns:auto minmax(0,1fr);gap:24px;align-items:center}
.vivo img{width:150px;height:150px;border-radius:50%;object-fit:cover;border:5px solid var(--sun)}.vivo.ar img{border-color:#ff5a4d}
.vivo>div{display:grid;gap:10px;justify-items:start}.vivo h2{color:#fff}.vivo p{color:var(--on2)}
@media(max-width:600px){.vivo{grid-template-columns:minmax(0,1fr)}.vivo img{width:104px;height:104px}}
.aovivo{background:#c62f23;color:#fff;font-weight:800;font-size:14px;border-radius:99px;padding:3px 12px}
.dt{flex:none;width:54px;text-align:center;line-height:1.1;font-size:14px;color:var(--mut)}.dt b{display:block;font-size:22px;color:var(--ink)}
.txt{max-width:68ch;display:grid;gap:14px;font-size:17px}.txt h3{font-size:21px;margin-top:10px}.txt ul,.txt ol{margin:0;padding-left:1.3em;display:grid;gap:6px}
.ex{background:color-mix(in srgb,var(--sun) 16%,var(--bg));border-radius:14px;padding:14px 18px}
.rol{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:16px}th,td{text-align:left;padding:9px 6px;border-bottom:1px solid var(--line)}th{font-size:14px;color:var(--mut)}
.calc{background:var(--card);border-radius:18px;padding:18px;display:grid;gap:14px}
.cf{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
label.c{display:grid;gap:5px;font-size:14px;font-weight:600}
input,select{border:1px solid var(--line);background:var(--bg);border-radius:12px;min-height:46px;padding:8px 12px;width:100%;font-size:16px}
.big{font-size:32px;font-weight:800;line-height:1.1;font-variant-numeric:tabular-nums}
.duo{display:flex;height:26px;border-radius:8px;overflow:hidden}.duo i{background:var(--pine2)}.duo i+i{background:var(--sun)}
.leg{display:flex;flex-wrap:wrap;gap:4px 18px;font-size:15px}.leg span::before{content:'';display:inline-block;width:12px;height:12px;border-radius:3px;background:var(--k);margin-right:7px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{border:1px solid var(--line);background:var(--bg);border-radius:99px;min-height:44px;padding:8px 15px;font-weight:600;font-size:15px}
.chip[aria-pressed=true]{background:var(--pine);color:var(--on);border-color:var(--pine)}
.qst{display:grid;gap:14px;max-width:760px}.qst .en{font-size:20px;font-weight:700;line-height:1.35}
.op{display:grid;gap:9px}.op button{display:flex;gap:12px;align-items:flex-start;text-align:left;border:1.5px solid var(--line);background:var(--bg);border-radius:14px;padding:12px 14px;min-height:50px}
.op button b{flex:none;width:26px;height:26px;border-radius:50%;background:var(--trk);display:grid;place-items:center;font-size:14px}
.op button:not(:disabled):hover{border-color:var(--pine2)}.op button:disabled{cursor:default}
.op .mk{border-color:var(--pine2);background:color-mix(in srgb,var(--pine2) 12%,var(--bg))}.op .mk b{background:var(--pine2);color:var(--bg)}
.op .ce{border-color:var(--up);background:color-mix(in srgb,var(--up) 13%,var(--bg))}.op .ce b{background:var(--up);color:var(--bg)}
.op .er{border-color:var(--red);background:color-mix(in srgb,var(--red) 9%,var(--bg))}.op .er b{background:var(--red);color:var(--bg)}
.exp{background:var(--card);border-radius:14px;padding:14px 16px}
.pbar{position:sticky;top:var(--topo);z-index:3;background:var(--bg);display:flex;gap:14px;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--line)}
@media(max-width:860px){.pbar{top:calc(var(--topo) + 56px)}}
.rel{font-size:22px;font-weight:800;font-variant-numeric:tabular-nums}
.grade{display:flex;flex-wrap:wrap;gap:6px}.grade button{width:44px;height:44px;border-radius:12px;border:1.5px solid var(--line);background:var(--bg);font-weight:700}.grade .r{background:var(--trk)}.grade .a{border-color:var(--ink);border-width:2.5px}
.nota{font-size:clamp(54px,9vw,84px);font-weight:800;line-height:1}
.termos a{white-space:nowrap}.letras{display:flex;flex-wrap:wrap;gap:4px}.letras button{min-width:44px;min-height:44px;border:0;border-radius:12px;background:var(--card);font-weight:700}.letras button:hover{background:var(--sun);color:var(--sunink)}.letra{margin:26px 0 2px;scroll-margin-top:calc(var(--topo) + 70px)}.letra:focus{outline:none}
.termos{columns:2;column-gap:36px}.termos div{break-inside:avoid;padding:11px 0;border-bottom:1px solid var(--line)}.termos p{color:var(--mut);font-size:15.5px}@media(max-width:700px){.termos{columns:1}}
.vaz{background:var(--pine);color:var(--on);border-radius:22px;overflow:hidden;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:end}.vaz>div{padding:28px;display:grid;gap:12px;align-self:center;justify-items:start}.vaz h2{color:#fff}.vaz p{color:var(--on2)}
@media(max-width:700px){.vaz{grid-template-columns:minmax(0,1fr)}}
.meds{display:flex;flex-wrap:wrap;gap:10px}.med{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-weight:800;border:2px dashed var(--mut);color:var(--mut)}.med.on{background:var(--sun);border:3px solid var(--pine2);color:var(--sunink)}
.form{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:12px;align-items:end}
.form .go{justify-self:start}.msg{font-weight:600}.msg.er{color:var(--red)}
.pede{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;align-items:stretch}@media(max-width:760px){.pede{grid-template-columns:minmax(0,1fr)}}
.plano{background:var(--pine);color:var(--on);border-radius:18px;padding:22px;display:grid;gap:12px;align-content:start;justify-items:start}.plano h2{color:#fff}.plano p{color:var(--on2)}.plano .v{font-size:32px;font-weight:800;color:#fff;line-height:1.1}
.lst .qb{flex-wrap:wrap}.lst .qb .f{flex:1 1 220px;overflow-wrap:anywhere}
.esp{padding:80px 16px;text-align:center;color:var(--mut)}`;

const IC={painel:'<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z"/>',vivo:'<path d="M3 6h12v12H3zM15 10l6-3v10l-6-3"/>',estudos:'<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5zM12 6v13.5"/>',questoes:'<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',mini:'<path d="M6 3h9l4 4v14H6zM9 13l2 2 4-4"/>',prova:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',dic:'<path d="M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 14l3-7 3 7M10 12h4"/>',grav:'<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l5.5-3.5z"/>',mat:'<path d="M12 4v11M8 11l4 4 4-4M4 20h16"/>',ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',ab:'<path d="M6 9l6 6 6-6"/>',ant:'<path d="M15 5l-7 7 7 7"/>',alunos:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.9-3.6 3.4-5.5 6.5-5.5s5.6 1.9 6.5 5.5M17 8v6M14 11h6"/>',medal:'<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>'};
const ic=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const ABAS=[['painel','Painel','painel'],['ao-vivo','Aula ao vivo','vivo'],['estudos','Estudos e conceitos','estudos'],['questoes','Questões','questoes'],['mini-provas','Mini-provas','mini'],['simulados','Provas simuladas','prova'],['dicionario','Dicionário','dic'],['gravadas','Aulas gravadas','grav'],['materiais','Materiais','mat']];

/* ---------- conteúdo (vem do Supabase, só para quem tem acesso) ---------- */
let AULAS={},DICIONARIO=[],MATERIAIS=[],QS=[],QI={},VIVO=[];
/* Nas questões, a primeira alternativa é sempre a certa. A ordem na tela é embaralhada, mas sempre igual para a mesma questão. */
function montaQuestoes(l){const n={};QS=l.map(x=>{const k=n[x.m]=(n[x.m]||0)+1,v=[0,1,2,3],o=[];let r=(x.m*7+k*5+x.q.length)%24;
    for(let i=4;i>0;i--){o.push(v.splice(r%i,1)[0]);r=Math.floor(r/i)}return{id:x.m+'-'+k,m:x.m,q:x.q,e:x.e,o:o.map(j=>x.o[j]),c:o.indexOf(0)}});
  QI=Object.fromEntries(QS.map(q=>[q.id,q]))}
const mod=n=>MODULOS[n-1],qsDe=n=>QS.filter(q=>q.m===n);

/* ---------- progresso: fica em S.aulas, junto do planejamento da conta, e sincroniza entre aparelhos ---------- */
let S={},AV='';
const ST=()=>{const s=PI.S;if(!s.aulas||typeof s.aulas!=='object')s.aulas={};const a=s.aulas;for(const k of['lidos','resp','mini','dias'])if(!a[k]||typeof a[k]!=='object')a[k]={};if(!Array.isArray(a.hist))a.hist=[];
  if(a.prova&&QS.length&&!(a.prova.ids||[]).every(id=>QI[id]))a.prova=null;return a};
const grava=()=>{S.dias[hoje()]=1;const d=Object.keys(S.dias).sort();while(d.length>90)delete S.dias[d.shift()];PI.touched()};
const p2=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),hoje=()=>iso(new Date());
const seguidos=()=>{const d=new Date();if(!S.dias[iso(d)])d.setDate(d.getDate()-1);let n=0;while(S.dias[iso(d)]){n++;d.setDate(d.getDate()-1)}return n};
const lidosDe=n=>[1,2,3,4].filter(t=>S.lidos[n+'-'+t]).length;
const feito=n=>lidosDe(n)===4&&S.mini[n]>=7;
const atual=()=>(MODULOS.find(m=>!feito(m.n))||MODULOS[11]).n;
const f1=n=>n.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
const R=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
const toast=t=>PI.aviso(t);

/* ---------- a montanha: 12 paradas até o cume ---------- */
const PG=[[60,452],[165,428],[262,440],[352,398],[445,412],[540,366],[628,384],[702,330],[776,344],[826,276],[872,226],[884,152]];
const PP=[[46,560],[128,540],[214,556],[300,520],[336,456],[262,426],[178,440],[110,392],[176,336],[252,316],[284,246],[270,170]];
const curva=p=>p.reduce((s,[x,y],i)=>{if(!i)return`M${x} ${y}`;const[a,b]=p[i-1];return s+` C${(a+x)/2} ${b} ${(a+x)/2} ${y} ${x} ${y}`},'');
function cena(tipo,o={}){const g=tipo==='g',P=g?PG:PP,W=g?1000:380,H=g?500:600,cx=g?884:270,cy=g?96:112,at=o.at||1,r=g?15:17,id=tipo+(o.id||'');
  const mix=n=>`color-mix(in srgb,var(--pine),#fff ${n}%)`;
  const longe=g?'M0 330 L90 262 L170 310 L270 226 L360 300 L460 246 L560 306 L680 220 L800 290 L1000 210 V500 H0Z':'M0 340 L60 280 L110 320 L180 240 L240 300 L380 220 V600 H0Z';
  const pico=g?`M560 500 L${cx} ${cy} L1000 236 V500Z`:`M60 600 L${cx} ${cy} L380 262 V600Z`;
  const neve=g?`M${cx} ${cy} L932 154 L912 168 L888 142 L862 170 L836 154Z`:`M${cx} ${cy} L312 170 L294 184 L272 158 L248 188 L222 170Z`;
  const som=g?`M${cx} ${cy} L1000 236 V500 H930Z`:`M${cx} ${cy} L380 262 V600 H320Z`;
  const c1=g?'M0 420 C160 370 300 410 460 382 C640 352 800 420 1000 372 V500 H0Z':'M0 500 C90 460 180 500 380 440 V600 H0Z',c2=g?'M0 474 C200 446 420 486 620 462 C800 442 900 474 1000 460 V500 H0Z':'M0 578 C120 556 260 590 380 566 V600 H0Z';
  const st=o.link===false?'':P.map(([x,y],i)=>{const n=i+1,ok=feito(n)&&o.prog,a=o.prog&&n===at;
    return`<g class="st" role="link" tabindex="0" data-m="${n}" aria-label="Módulo ${n}: ${mod(n).t}"><title>${n}. ${mod(n).t}</title><circle cx="${x}" cy="${y}" r="${r+10}" fill="transparent"/><circle cx="${x}" cy="${y}" r="${r}" fill="${ok||a||!o.prog?'#ffb000':'var(--pine)'}" stroke="${ok||a||!o.prog?'#fff7e0':'#a9cfc9'}" stroke-width="2.5"/>${ok?`<path d="M${x-6} ${y+.5}l4.2 4.2 8-8.6" fill="none" stroke="#2a1d00" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`:`<text x="${x}" y="${y+5}" text-anchor="middle" font-size="15" font-weight="800" fill="${a||!o.prog?'#2a1d00':'#cfe7e4'}">${n}</text>`}</g>`}).join('');
  const[px,py]=P[at-1],e=g?.95:1;
  return`<svg class="so-${tipo}" viewBox="0 ${g?(o.y||0):60} ${W} ${H-(g?(o.y||0):60)}" font-family="Archivo,sans-serif" role="group" aria-label="Trilha dos 12 módulos até o topo da montanha"><defs><linearGradient id="n${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4faf8"/><stop offset="1" stop-color="#b9d8d3"/></linearGradient><linearGradient id="p${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${mix(30)}"/><stop offset="1" style="stop-color:${mix(12)}"/></linearGradient></defs>
  <circle cx="${g?958:336}" cy="${g?84:116}" r="${g?56:46}" fill="#ffb000" opacity=".16"/><circle cx="${g?958:336}" cy="${g?84:116}" r="${g?36:30}" fill="#ffb000"/>
  <path d="${longe}" style="fill:${mix(14)}" opacity=".7"/><path d="${pico}" fill="url(#p${id})"/><path d="${neve}" fill="url(#n${id})"/><path d="${som}" style="fill:${mix(6)}" opacity=".5"/>
  <path d="${c1}" style="fill:${mix(8)}" opacity=".85"/><path d="${c2}" style="fill:${mix(3)}"/>
  <path d="${curva(P)}" fill="none" stroke="#f3e3bd" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 9"/>
  <g transform="translate(${cx} ${cy})"><path d="M0 0V-34" stroke="#5a3a1a" stroke-width="3.5" stroke-linecap="round"/><path d="M1 -34 L25 -26 L1 -17Z" fill="#ffb000"/></g>
  ${st}<g transform="translate(${px} ${py-r-3}) scale(${e})" pointer-events="none">${AV}</g></svg>`}
const cenas=o=>cena('g',o)+cena('p',o);

/* ---------- aulas ao vivo: a sala abre 30 minutos antes ---------- */
const fimDe=a=>+new Date(a.inicio)+a.duracao_min*6e4,proximas=()=>VIVO.filter(a=>fimDe(a)>Date.now()),aberta=a=>!!a&&Date.now()>=+new Date(a.inicio)-18e5&&fimDe(a)>Date.now(),comecou=a=>Date.now()>=+new Date(a.inicio);
const hora=d=>d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}).replace(':00','h').replace(':','h');
const quando=i=>{const d=new Date(i);return d.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})+', às '+hora(d)};
const linkOk=l=>/^https:\/\//.test(l||'')?l:null;
const agenda=a=>{const z=d=>new Date(d).toISOString().replace(/[-:]|\.\d+/g,'');return'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent('Aula ao vivo: '+a.titulo)+'&dates='+z(a.inicio)+'/'+z(fimDe(a))+'&details='+encodeURIComponent('Entre pelo Peregrino: '+location.origin+location.pathname+'#aulas/ao-vivo')};
const dt=i=>{const d=new Date(i);return`<span class="dt"><b>${d.getDate()}</b>${d.toLocaleDateString('pt-BR',{month:'short'}).replace('.','')}</span>`};

/* ---------- páginas ---------- */
const T={};
T.inicio=()=>`<section class="hero"><div class="tx"><div class="wrap"><h1>Aprenda a investir, um passo de cada vez</h1><p class="lead">Aulas ao vivo com o Ramon, O Peregrino Investidor, e uma área de estudos com conteúdo, questões e provas. Da organização do dinheiro até a sua carteira completa.</p><div class="acts"><a class="go" href="#aulas/painel">Entrar na área de estudos</a><a class="sec" href="#aulas/modulos">Ver os 12 módulos</a></div></div></div><div class="cena">${cenas({id:'h',at:4,y:20})}</div></section>
<section class="band"><div class="wrap prof"><img src="midia/ramon.jpg" alt="Foto do Ramon, O Peregrino Investidor"><div><h2>Quem guia a subida</h2><p style="margin-top:12px;font-size:18px">Eu sou o Ramon, O Peregrino Investidor. Nas aulas ao vivo, a gente percorre a trilha junto: primeiro a casa em ordem, depois os investimentos mais simples e só então a renda variável.</p><p class="mut" style="margin-top:12px">Cada módulo termina com uma prática no próprio Planejador, com os seus números.</p></div></div></section>
<section class="band alt" id="modulos"><div class="wrap"><h2>Uma trilha de 12 módulos</h2><p class="sub">São quatro fases. Toque em um módulo para ver o que tem dentro.</p><div class="fases">${FASES.map(f=>`<div class="fase"><div><h3 style="font-size:23px">${f.t}</h3><p class="mut">${f.d}</p></div><ol>${f.mods.map(n=>{const m=mod(n);return`<li><details><summary><span class="num">${n}</span><span><b>${m.t}</b><br><span class="mut sm">${m.d}</span></span>${ic('ab')}</summary><ul>${m.tp.map(t=>`<li><b>${t[0]}.</b> <span class="mut">${t[1]}</span></li>`).join('')}</ul></details></li>`}).join('')}</ol></div>`).join('')}</div></div></section>
<section class="band esc"><div class="wrap"><h2>O que tem na área de estudos</h2><p class="sub">Tudo no mesmo lugar em que você já cuida do seu dinheiro.</p><div class="tem">${[['vivo','Aula ao vivo','Turma com data marcada, espaço para perguntas e botão para entrar na sala.'],['estudos','Estudos e conceitos','48 tópicos curtos, com exemplos em reais e calculadoras.'],['questoes','Questões','Correção na hora, com a explicação de cada resposta.'],['mini','Mini-provas','Uma por módulo. Com nota 7, você ganha a medalha.'],['prova','Provas simuladas','Escolha os módulos, a quantidade e o tempo.'],['dic','Dicionário','Os termos do mercado em linguagem simples.'],['mat','Materiais','Folhas, planilhas e listas para usar no dia a dia.'],['grav','Aulas gravadas','Em breve, para rever quando quiser.']].map(x=>`<div>${ic(x[0])}<h3>${x[1]}</h3><p>${x[2]}</p></div>`).join('')}</div></div></section>
<section class="band"><div class="wrap">${planoHTML()}</div></section>
<section class="band alt"><div class="wrap"><h2>Perguntas frequentes</h2><div class="faq" style="margin-top:14px">${[['Preciso já ter dinheiro para investir?','Não. Os três primeiros módulos são justamente para organizar o mês, sair das dívidas e montar a reserva.'],['Como entro na área de estudos?','Assinando o Peregrino Estudioso ou, se você já é aluno do Ramon, confirmando o seu CPF na entrada da área de estudos.'],['As aulas ficam gravadas?','Por enquanto, não. As aulas são ao vivo. A aba de gravadas já existe e será usada mais para a frente.'],['O curso diz em que eu devo investir?','Não. O curso ensina como cada investimento funciona e como avaliar. A decisão é sua, conforme o seu objetivo e o seu perfil.'],['Preciso usar o Planejador?','Não é obrigatório, mas ajuda: a prática de cada módulo é feita nele.']].map(q=>`<details><summary>${q[0]}</summary><p>${q[1]}</p></details>`).join('')}</div><p style="margin-top:26px"><a class="go" href="#aulas/painel">Entrar na área de estudos</a></p></div></section>`;

/* Quem acabou de assinar e ainda não tem aula na agenda: nos 7 primeiros dias, lê quando a primeira aula será marcada. */
const ESPERA='Sua primeira aula ao vivo será agendada em até 7 dias.';
const esperaAula=()=>{if(!PI_PLANOS.estudioso())return false;if(!S.desde){S.desde=Date.now();grava()}return Date.now()-S.desde<7*864e5};
T.painel=()=>{const a=atual(),m=mod(a),l=Object.keys(S.lidos).length,rs=Object.values(S.resp),ac=rs.filter(Boolean).length,prox=[1,2,3,4].find(t=>!S.lidos[a+'-'+t]),tudo=MODULOS.every(x=>feito(x.n)),v=proximas()[0],nome=(PI.S.perfil&&PI.S.perfil.nome||'').trim(),espera=!v&&esperaAula();
  const cont=tudo?['Você chegou ao cume','Trilha concluída','#aulas/simulados','Fazer uma prova simulada']:prox?[`${a}.${prox} ${m.tp[prox-1][0]}`,`Módulo ${a}: ${m.t}`,`#aulas/aula-${a}-${prox}`,l?'Continuar estudando':'Começar a trilha']:[`Mini-prova do módulo ${a}`,m.t,'#aulas/mini-provas','Fazer a mini-prova'];
  const fs=FASES.map(f=>{const q=QS.filter(q=>f.mods.includes(q.m)&&q.id in S.resp),c=q.filter(q=>S.resp[q.id]).length;return[f.t,q.length,c]});
  return`${espera?`<div class="ex" role="status"><b>Assinatura confirmada!</b><p>${ESPERA} Enquanto isso, comece pela trilha: ela já está aberta.</p></div>`:''}<section class="mapa"><div class="ola"><h1>${nome?'Olá, '+esc(nome):'Boas-vindas, peregrino'}</h1><p>${tudo?'Você completou os 12 módulos.':`Você está no módulo ${a} de 12, na fase “${FASES.find(f=>f.mods.includes(a)).t}”.`}</p></div>${cenas({id:'d',at:a,prog:true})}<div class="cont"><div><small>${tudo?'Parabéns':l?'Continue de onde parou':'Seu primeiro passo'} · ${cont[1]}</small><b>${cont[0]}</b></div><a class="go" href="${cont[2]}">${cont[3]}</a></div></section>
  <div class="nums"><div><b>${Math.round(l/48*100)}%</b><span>${l} de 48 tópicos</span></div><div><b>${rs.length}</b><span>questões respondidas</span></div><div><b>${rs.length?Math.round(ac/rs.length*100)+'%':'–'}</b><span>de acerto</span></div><div><b>${seguidos()}</b><span>${seguidos()===1?'dia seguido':'dias seguidos'}</span></div></div>
  <div class="duas"><section class="box"><h2 style="font-size:22px">Próxima aula ao vivo</h2>${v?`<div class="lst"><div>${dt(v.inicio)}<span class="f"><b>${esc(v.titulo)}</b><span class="mut sm">${aberta(v)?'A sala está aberta':quando(v.inicio)}</span></span></div></div>`:`<p class="mut">${espera?ESPERA:'Nenhuma aula marcada no momento.'} Quando houver data, ela aparece aqui.</p>`}<a class="lin" href="#aulas/ao-vivo">Ver a agenda</a></section>
  <section class="box"><h2 style="font-size:22px">Acerto por fase</h2>${fs.map(f=>`<div class="br"><span><b>${f[0]}</b><span class="mut">${f[1]?`${f[2]} de ${f[1]} certas`:'ainda sem respostas'}</span></span><div class="bar"><i style="width:${f[1]?f[2]/f[1]*100:0}%"></i></div></div>`).join('')}</section>
  <section class="box"><h2 style="font-size:22px">Medalhas</h2><p class="mut sm">Leia os 4 tópicos e tire 7 ou mais na mini-prova do módulo.</p><div class="meds">${MODULOS.map(x=>`<span class="med${feito(x.n)?' on':''}" title="${x.t}" aria-label="Módulo ${x.n}: ${feito(x.n)?'conquistada':'ainda não'}">${x.n}</span>`).join('')}</div></section></div>`};

T['ao-vivo']=()=>{const l=proximas(),v=l[0],ab=aberta(v),lk=ab&&linkOk(v.link);return`<header><h1>Aula ao vivo</h1><p>A sala abre 30 minutos antes do horário. O botão de entrar aparece aqui.</p></header>
  <section class="vivo${ab?' ar':''}"><img src="midia/ramon.jpg" alt="Ramon"><div>${v?`${ab&&comecou(v)?'<span class="aovivo">AO VIVO</span>':''}<h2>${esc(v.titulo)}</h2><p>${ab?(comecou(v)?'A aula começou.':'A sala já está aberta. A aula começa às '+hora(new Date(v.inicio))+'.'):quando(v.inicio)+' · '+v.duracao_min+' minutos'}<br>${v.modulo?`Módulo ${v.modulo}, com`:'Com'} o Ramon</p><div class="acts">${lk?`<a class="go" href="${esc(lk)}" target="_blank" rel="noopener noreferrer">Entrar na aula</a>`:ab?'<p>O link aparece aqui em instantes.</p><button class="sec" data-a="atualiza">Atualizar</button>':`<a class="go" href="${esc(agenda(v))}" target="_blank" rel="noopener">Salvar na agenda</a>`}</div>`:'<h2>Nenhuma aula marcada no momento</h2><p>'+(esperaAula()?ESPERA+' ':'')+'Assim que o Ramon marcar a próxima, ela aparece aqui e no Painel.</p>'}</div></section>
  ${l.length>1?`<section><h2 style="font-size:24px">Próximas aulas</h2><div class="lst">${l.slice(1).map(a=>`<div>${dt(a.inicio)}<span class="f"><b>${esc(a.titulo)}</b><span class="mut sm">${quando(a.inicio)}</span></span><a class="sm" href="${esc(agenda(a))}" target="_blank" rel="noopener">Agenda</a></div>`).join('')}</div></section>`:''}
  ${v&&v.modulo?`<section class="box"><h3>Antes da aula</h3><p>Leia os tópicos do módulo ${v.modulo} e anote as suas dúvidas. A aula rende mais quando a turma já chega com perguntas.</p><a class="lin" href="#aulas/modulo-${v.modulo}" style="justify-self:start">Estudar o módulo ${v.modulo}</a></section>`:''}`};

T.estudos=()=>`<header><h1>Estudos e conceitos</h1><p>Siga na ordem ou vá direto ao assunto que você precisa.</p></header>${FASES.map(f=>`<section><h2 style="font-size:24px">${f.t}</h2><p class="mut">${f.d}</p><div class="lst" style="margin-top:6px">${f.mods.map(n=>{const m=mod(n),l=lidosDe(n);return`<a class="li" href="#aulas/modulo-${n}"><span class="num">${n}</span><span class="f"><b>${m.t}</b><span class="mut sm">${m.d}</span></span>${feito(n)?'<span class="sel ok">Concluído</span>':`<span class="sel${n===atual()?' y':''}">${l} de 4</span>`}</a>`}).join('')}</div></section>`).join('')}`;

T.modulo=n=>{const m=mod(n);return`<header><p style="margin:0 0 8px"><a href="#aulas/estudos">Estudos e conceitos</a></p><h1>${n}. ${m.t}</h1><p>${m.d}</p></header>
  <div class="lst">${m.tp.map((t,i)=>{const k=n+'-'+(i+1);return`<a class="li" href="#aulas/aula-${k}"><span class="ck${S.lidos[k]?' on':''}">${ic('ok')}</span><span class="f"><b>${n}.${i+1} ${t[0]}</b><span class="mut sm">${t[1]}</span></span>${AULAS[k]?'':'<span class="sel">Em preparação</span>'}</a>`}).join('')}</div>
  <div class="duas"><section class="box"><h3>Teste o que aprendeu</h3><p class="mut">Mini-prova de 4 questões, com 6 minutos.${n in S.mini?` Sua melhor nota: <b style="color:var(--ink)">${f1(S.mini[n])}</b>.`:''}</p><div class="acts"><button class="go" data-mini="${n}">Fazer a mini-prova</button><button class="lin" data-treino="${n}">Treinar questões</button></div></section>
  <section class="box"><h3>Prática no Planejador</h3><p>${m.p[2]}</p><a class="lin" style="justify-self:start" href="#${m.p[0]}">Abrir ${m.p[1]}</a></section></div>`};

const SIM=`<div class="calc"><div class="cf"><label class="c">Por mês (R$)<input id="sA" type="number" min="0" value="300"></label><label class="c">Rendimento ao ano (%)<input id="sT" type="number" min="0" max="40" step=".5" value="10"></label><label class="c">Anos<input id="sN" type="number" min="1" max="50" value="20"></label></div><div aria-live="polite" id="sR"></div></div>`;
const CMP=`<div class="calc"><div class="cf"><label class="c">CDB (% do CDI)<input id="cB" type="number" min="1" value="105"></label><label class="c">LCI ou LCA (% do CDI)<input id="cL" type="number" min="1" value="92"></label><label class="c">Prazo do CDB<select id="cP"><option value="22.5">Até 180 dias</option><option value="20">181 a 360 dias</option><option value="17.5">361 a 720 dias</option><option value="15" selected>Acima de 720 dias</option></select></label><label class="c">LCI ou LCA emitida<select id="cE"><option value="5">A partir de 2027</option><option value="0">Até 31/12/2026</option></select></label></div><div aria-live="polite" id="cR"></div></div>`;
const val=(id,max=1e7)=>Math.min(max,Math.max(0,+$(id).value||0));
function calc(){
  if($('#sR')){const a=val('#sA'),i=(1+val('#sT',40)/100)**(1/12)-1,n=Math.round(val('#sN',50)*12),dep=a*n,tot=i?a*((1+i)**n-1)/i:dep,j=tot-dep;
    $('#sR').innerHTML=`<p class="mut sm">Total no fim</p><p class="big">${R(tot)}</p><div class="duo" style="margin:10px 0"><i style="width:${tot?dep/tot*100:50}%"></i><i style="flex:1"></i></div><div class="leg"><span style="--k:var(--pine2)">Você depositou ${R(dep)}</span><span style="--k:var(--sun)">Juros ${R(j)}</span></div>`}
  if($('#cR')){const b=val('#cB',300)*(1-$('#cP').value/100),l=val('#cL',300)*(1-$('#cE').value/100),mx=Math.max(b,l,1),d=Math.abs(b-l);
    $('#cR').innerHTML=`<p class="big" style="font-size:24px;margin-bottom:12px">${d<.05?'As duas pagam o mesmo':(b>l?'O CDB':'A LCI ou LCA')+' paga mais depois do imposto'}</p>${[['CDB',b],['LCI ou LCA',l]].map(x=>`<div class="br" style="margin-bottom:10px"><span><b>${x[0]}</b><span>${f1(x[1])}% do CDI, líquido</span></span><div class="bar" style="height:16px"><i style="width:${x[1]/mx*100}%"></i></div></div>`).join('')}`}}

T.aula=(n,t)=>{const m=mod(n),k=n+'-'+t,x=m.tp[t-1],tx=AULAS[k];return`<header><p style="margin:0 0 8px"><a href="#aulas/modulo-${n}">Módulo ${n}: ${m.t}</a></p><h1 style="font-size:clamp(29px,4vw,42px)">${n}.${t} ${x[0]}</h1><p>${x[1]}</p></header>
  <article class="txt">${tx?tx.replace('{SIM}',SIM).replace('{CMP}',CMP):`<div class="ex"><b>Texto em preparação</b><p>Este tópico já está na trilha, e o texto chega em breve. Enquanto isso, treine com as questões do módulo.</p></div>`}</article>
  <div class="acts"><button class="go" data-lido="${k}">${S.lidos[k]?'Próximo tópico':'Marcar como lido e seguir'}</button><button class="lin" data-treino="${n}">Treinar questões do módulo</button></div>`};

/* questões avulsas */
let tr={m:0,f:'todas',i:0,r:null};
const pool=()=>QS.filter(q=>(!tr.m||q.m===tr.m)&&(tr.f==='todas'||(tr.f==='erradas'?S.resp[q.id]===0:!(q.id in S.resp))));
let fila=null;
const alt=(q,r,ver)=>`<div class="op">${q.o.map((o,j)=>`<button type="button" data-j="${j}" class="${ver?(j===q.c?'ce':j===r?'er':''):j===r?'mk':''}" ${ver?'disabled':`aria-pressed="${j===r}"`}><b>${'ABCD'[j]}</b><span>${esc(o)}</span></button>`).join('')}</div>`;
T.questoes=()=>{if(!fila)fila=pool().map(q=>q.id);const er=Object.values(S.resp).filter(x=>x===0).length,q=QI[fila[tr.i]];
  return`<header><h1>Questões</h1><p>A correção sai na hora, com a explicação.</p></header><div class="duas" style="align-items:end"><label class="c">Módulo<select id="qM"><option value="0">Todos os módulos</option>${MODULOS.map(m=>`<option value="${m.n}"${m.n===tr.m?' selected':''}>${m.n}. ${m.t}</option>`).join('')}</select></label><div class="chips">${[['todas','Todas'],['novas','Não respondidas'],['erradas',`Revisar erros (${er})`]].map(f=>`<button class="chip" data-f="${f[0]}" aria-pressed="${tr.f===f[0]}">${f[1]}</button>`).join('')}</div></div>
  ${q?`<section class="qst"><p class="mut">Questão ${tr.i+1} de ${fila.length} · ${mod(q.m).t}</p><p class="en">${esc(q.q)}</p>${alt(q,tr.r,tr.r!==null)}${tr.r!==null?`<div class="exp" role="status"><b>${tr.r===q.c?'Certa.':'Não foi dessa vez.'}</b> ${esc(q.e)}</div>`:''}<div class="acts"><button class="lin" data-p="-1" ${tr.i?'':'disabled'}>Anterior</button><button class="${tr.r!==null?'go':'lin'}" data-p="1" ${tr.i<fila.length-1?'':'disabled'}>Próxima</button></div></section>`:`<div class="box"><h3>${tr.f==='erradas'?'Nenhum erro para revisar':'Nada por aqui'}</h3><p class="mut">${tr.f==='erradas'?'As questões que você errar aparecem nesta lista até você acertar.':'Você já respondeu todas deste filtro. Escolha outro módulo.'}</p></div>`}`};

T['mini-provas']=()=>`<header><h1>Mini-provas</h1><p>Uma por módulo, com 4 questões e 6 minutos. A nota 7 libera a medalha. Você pode refazer, e vale a maior nota.</p></header><div class="lst">${MODULOS.map(m=>`<div><span class="num">${m.n}</span><span class="f"><b>${m.t}</b><span class="mut sm">${m.n in S.mini?'Melhor nota: '+f1(S.mini[m.n]):'Ainda não feita'}</span></span>${S.mini[m.n]>=7?'<span class="sel ok">Aprovado</span>':''}<button class="lin" data-mini="${m.n}" aria-label="${m.n in S.mini?'Refazer':'Fazer'} a mini-prova do módulo ${m.n}">${m.n in S.mini?'Refazer':'Fazer'}</button></div>`).join('')}</div>`;

/* provas */
let mt={ms:new Set(MODULOS.map(m=>m.n)),or:'todas',n:10,tp:'auto'},res=null,pi=0;
const mpool=()=>QS.filter(q=>mt.ms.has(q.m)&&(mt.or==='todas'||(mt.or==='erradas'?S.resp[q.id]===0:!(q.id in S.resp))));
const emb=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const comeca=(ids,min,mini)=>{S.prova={ids,r:{},min,mini:mini||0,ini:Date.now()};pi=0;res=null;grava();if(location.hash==='#aulas/simulados')mostra();else location.hash='aulas/simulados'};
T.simulados=()=>{if(S.prova)return emProva();if(res)return resultado();const p=mpool(),n=Math.min(mt.n,p.length);
  return`<header><h1>Provas simuladas</h1><p>Monte a sua prova. O site sorteia as questões e corrige no fim, com o gabarito comentado.</p></header>
  <section class="box"><h3>Módulos</h3><div class="chips"><button class="chip" data-tod aria-pressed="${mt.ms.size===12}">Todos</button>${MODULOS.map(m=>`<button class="chip" data-mm="${m.n}" aria-pressed="${mt.ms.has(m.n)}">${m.n}. ${m.t}</button>`).join('')}</div>
  <h3>Quais questões</h3><div class="chips">${[['todas','Todas'],['novas','Só as que nunca respondi'],['erradas','Só as que errei']].map(x=>`<button class="chip" data-or="${x[0]}" aria-pressed="${mt.or===x[0]}">${x[1]}</button>`).join('')}</div>
  <h3>Quantidade e tempo</h3><div class="chips">${[5,10,15,20,30,48].map(x=>`<button class="chip" data-qn="${x}" aria-pressed="${mt.n===x}">${x}</button>`).join('')}</div><div class="chips">${[['auto','1,5 min por questão'],['0','Sem limite de tempo']].map(x=>`<button class="chip" data-tp="${x[0]}" aria-pressed="${mt.tp===x[0]}">${x[1]}</button>`).join('')}</div>
  <div class="acts"><button class="go" id="ini" ${n?'':'disabled'}>Começar a prova</button><span class="mut">${n?`${n} ${n===1?'questão':'questões'}, ${mt.tp==='auto'?Math.ceil(n*1.5)+' minutos':'sem limite de tempo'}`:'Nenhuma questão com esses filtros.'}</span></div></section>
  ${S.hist.length?`<section><h2 style="font-size:24px">Provas feitas</h2><div class="lst">${S.hist.slice(-8).reverse().map(h=>`<div><span class="f"><b>Prova de ${h.n} questões</b><span class="mut sm">${h.a} certas</span></span><b style="font-size:22px">${f1(h.a/h.n*10)}</b></div>`).join('')}</div></section>`:''}`};
const emProva=()=>{const p=S.prova,q=QI[p.ids[pi]],n=p.ids.length,k=Object.keys(p.r).length;return`<div><div class="pbar"><span><b>${p.mini?'Mini-prova '+p.mini:'Prova simulada'}</b><br><span class="mut sm">${k} de ${n} respondidas</span></span><span class="rel" id="rel" role="timer"></span></div></div>
  <section class="qst"><p class="mut">Questão ${pi+1} de ${n}</p><p class="en">${esc(q.q)}</p>${alt(q,p.r[q.id],false)}<div class="acts"><button class="lin" data-pp="${pi-1}" ${pi?'':'disabled'}>Anterior</button><button class="lin" data-pp="${pi+1}" ${pi<n-1?'':'disabled'}>Próxima</button><button class="go" id="ent">Entregar a prova</button></div><p id="cf" class="exp" hidden></p><div class="grade">${p.ids.map((id,i)=>`<button data-pp="${i}" class="${id in p.r?'r':''}${i===pi?' a':''}" aria-label="Questão ${i+1}${id in p.r?', respondida':''}">${i+1}</button>`).join('')}</div></section>`};
const entrega=()=>{const p=S.prova;if(!p)return;const a=p.ids.filter(id=>p.r[id]===QI[id].c).length,n=p.ids.length,nota=a/n*10;
  p.ids.forEach(id=>{if(id in p.r)S.resp[id]=p.r[id]===QI[id].c?1:0});
  if(p.mini)S.mini[p.mini]=Math.max(S.mini[p.mini]||0,nota);else S.hist.push({n,a});
  res={p,a,n,nota};S.prova=null;grava();mostra();scrollTo(0,0)};
const resultado=()=>{const{p,a,n,nota}=res,er=p.ids.filter(id=>p.r[id]!==QI[id].c),ok=nota>=7;return`<section class="mapa" style="padding:clamp(20px,3vw,34px);display:grid;gap:10px"><p>${p.mini?`Mini-prova do módulo ${p.mini}: ${mod(p.mini).t}`:'Prova simulada'}</p><p class="nota">${f1(nota)}</p><p style="font-size:18px">${a} de ${n} certas. ${ok?(p.mini?(feito(p.mini)?'Medalha conquistada.':'Aprovado. Falta ler os tópicos do módulo para ganhar a medalha.'):'Bom resultado.'):'Vale revisar o que errou e tentar de novo.'}</p><div class="acts">${p.mini?`<button class="go" data-mini="${p.mini}">Refazer</button><a class="sec" href="#aulas/painel">Ir para o painel</a>`:'<button class="go" id="nova">Montar outra prova</button>'}${er.length&&!p.mini?'<button class="sec" id="refe">Refazer só as que errei</button>':''}</div></section>
  <h2 style="font-size:24px">Gabarito comentado</h2>${p.ids.map((id,i)=>`<section class="qst"><p class="en" style="font-size:18px">${i+1}. ${esc(QI[id].q)}</p>${alt(QI[id],p.r[id],true)}<div class="exp">${id in p.r?'':'<b>Sem resposta.</b> '}${esc(QI[id].e)}</div></section>`).join('')}`};
const tique=()=>{const p=S.prova,e=$('#rel');if(!p||!e||!location.hash.startsWith('#aulas'))return;const s=Math.floor((Date.now()-p.ini)/1000),v=p.min?p.min*60-s:s;if(p.min&&v<=0){toast('O tempo acabou e a prova foi entregue.');return entrega()}e.textContent=String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0')};setInterval(tique,250);

T.dicionario=()=>`<header><h1>Dicionário</h1><p>${DICIONARIO.length} termos do mercado em linguagem simples.</p></header><div class="duas" style="align-items:end"><label class="c">Buscar um termo<input id="dB" type="search" placeholder="Ex.: liquidez" autocomplete="off"></label><label class="c">Assunto<select id="dM"><option value="0">Todos os assuntos</option>${MODULOS.map(m=>`<option value="${m.n}">${m.n}. ${m.t}</option>`).join('')}</select></label></div><nav class="letras" id="dA" aria-label="Ir para a letra"></nav><p class="mut sm" id="dN" role="status"></p><div id="dL"></div>`;
const lim=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
/* Sem busca, a lista vem por letra. Com busca, primeiro os termos com a palavra no nome e depois os que só a têm na explicação. */
const dic=()=>{const b=lim($('#dB').value.trim()),mo=+$('#dM').value,peso=d=>{const n=lim(d[0]);return n.startsWith(b)?0:n.includes(b)?1:2},
    l=DICIONARIO.filter(d=>(!mo||d[2]===mo)&&(!b||lim(d[0]+' '+d[1]).includes(b))),lista=x=>`<div class="termos">${x.map(d=>`<div><b>${esc(d[0])}</b><p>${esc(d[1])} <a class="sm" href="#aulas/modulo-${d[2]}">Módulo ${d[2]}</a></p></div>`).join('')}</div>`,g={};
  if(b)l.sort((x,y)=>peso(x)-peso(y));else l.forEach(d=>{const c=lim(d[0])[0].toUpperCase();(g[c]=g[c]||[]).push(d)});
  $('#dA').hidden=!!b||l.length<30;$('#dA').innerHTML=Object.keys(g).map(c=>`<button type="button" data-let="${c}" aria-label="Letra ${c}">${c}</button>`).join('');
  $('#dN').textContent=b||mo?(l.length===1?'1 termo':l.length+' termos'):'';
  $('#dL').innerHTML=!l.length?'<p>Nenhum termo encontrado. Tente outra palavra ou outro assunto.</p>':b?lista(l):Object.keys(g).map(c=>`<h2 class="letra" id="let-${c}" tabindex="-1">${c}</h2>${lista(g[c])}`).join('')};

T.gravadas=()=>`<header><h1>Aulas gravadas</h1></header><section class="vaz"><div><h2>As gravações chegam mais para a frente</h2><p>Por enquanto, as aulas são só ao vivo. Quando houver gravação, ela aparece aqui, separada por módulo.</p><a class="go" href="#aulas/ao-vivo">Ver a próxima aula ao vivo</a></div><svg viewBox="0 40 640 360" aria-hidden="true"><circle cx="520" cy="110" r="36" fill="#ffb000"/><path d="M0 400L190 170 300 300 430 130 640 330V400Z" style="fill:color-mix(in srgb,var(--pine),#fff 16%)"/><path d="M0 350C160 310 420 370 640 330V400H0Z" style="fill:color-mix(in srgb,var(--pine),#fff 7%)"/><g transform="translate(250 372) scale(2.5)">${AV}</g></svg></section>`;
T.materiais=()=>`<header><h1>Materiais</h1><p>Folhas, planilhas e listas para usar junto com as aulas.</p></header>${MATERIAIS.length?`<div class="lst">${MATERIAIS.map(m=>`<div><span class="num">${+m.m}</span><span class="f"><b>${esc(m.t)}</b><span class="mut sm">${esc(m.tipo)} · ${mod(m.m).t}</span></span><a class="lin" href="${esc(linkOk(m.link)||'#aulas/materiais')}" target="_blank" rel="noopener noreferrer">Abrir</a></div>`).join('')}</div>`:'<div class="box"><h3>Nenhum material por enquanto</h3><p class="mut">Os materiais de cada aula aparecem aqui conforme a turma avança.</p></div>'}`;

/* ---------- plano ---------- */
const PLANO=()=>(window.PI_PLANOS&&PI_PLANOS.ESTUDOS)||{};
const planoHTML=()=>{const p=PLANO();return`<div class="plano"><h2>Peregrino Estudioso</h2><p>As aulas ao vivo, a área de estudos completa e todos os módulos do Peregrino+.</p>${p.aberto?`<p class="v">${PI.brl(p.mes)} por mês</p><p>ou ${PI.brl(p.ano)} por ano</p><a class="go" href="#planos">Ver os planos</a>`:'<p class="v">Em breve</p><p>As assinaturas ainda não abriram. Quem já é aluno do Ramon entra confirmando o CPF.</p>'}</div>`};

/* ---------- acesso ---------- */
let A={uid:null};   /* {uid, acesso, professor, pedido, erro, em} */
const uid=()=>PI.user&&PI.user.id||null;
let buscando=null;
function buscaAcesso(){const u=uid();if(!u||!PI.sb)return Promise.resolve();if(buscando&&buscando.u===u)return buscando.p;
  const p=(async()=>{let n;
    try{const{data,error}=await PI.sb.rpc('aulas_acesso');if(error)throw error;n={uid:u,...data};
      if(n.acesso){const tinha=A.uid===u&&A.acesso;
        const[c,v]=await Promise.all([tinha?null:PI.sb.from('aulas_conteudo').select('chave,dados'),PI.sb.from('aulas_ao_vivo').select('*').gte('inicio',new Date(Date.now()-864e5).toISOString()).order('inicio').limit(60)]);
        if(c&&c.error)throw c.error;if(v.error)throw v.error;
        if(uid()!==u)return;
        VIVO=v.data;if(c){const d=Object.fromEntries(c.data.map(x=>[x.chave,x.dados]));AULAS=d.aulas||{};DICIONARIO=(d.dicionario||[]).sort((a,b)=>a[0].localeCompare(b[0],'pt',{sensitivity:'base'}));MATERIAIS=d.materiais||[];montaQuestoes(d.questoes||[]);fila=null}}
      if(n.professor)await buscaAlunos()}
    catch(e){n=A.uid===u&&A.acesso?{...A}:{uid:u,erro:true}}   /* sem internet: quem já entrou continua estudando */
    if(uid()!==u)return;n.em=Date.now();A=n})().finally(()=>{buscando=null});
  buscando={u,p};return p}

const soDig=s=>String(s||'').replace(/\D/g,''),fmtCPF=c=>c.length===11?`${c.slice(0,3)}.${c.slice(3,6)}.${c.slice(6,9)}-${c.slice(9)}`:c;
function cpfOk(c){if(c.length!==11||/^(\d)\1+$/.test(c))return false;const dv=n=>{let s=0;for(let i=0;i<n;i++)s+=+c[i]*(n+1-i);const r=s*10%11;return r===10?0:r};return dv(9)===+c[9]&&dv(10)===+c[10]}
const campoCPF=id=>`<input id="${id}" class="cpf" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="000.000.000-00">`;
let recado='';
const entrada=()=>`<div class="m"><div class="pg"><header><h1>Área de estudos</h1><p>As aulas são para quem assina o Peregrino Estudioso e para os alunos liberados pelo Ramon.</p></header><div class="pede">${planoHTML()}
  <section class="box"><h2 style="font-size:24px">Já sou aluno</h2>${!uid()?`<p>Entre na sua conta do Peregrino para confirmar o seu CPF. O acesso fica ligado a ela.</p><div class="acts"><button class="go" data-login="entrar">Entrar</button><button class="lin" data-login="criar">Criar conta</button></div>`
  :`${A.pedido?'<div class="ex"><b>CPF enviado</b><p>Se você é aluno, o Ramon confirma e as aulas abrem aqui, nesta mesma conta. Digitou errado? É só enviar de novo.</p></div>':'<p>Digite o seu CPF para confirmar o acesso. Ele serve só para isso, e só o Ramon vê.</p>'}
  <label class="c">Seu nome<input id="pNome" autocomplete="name" maxlength="120" value="${esc(PI.S.perfil&&PI.S.perfil.nome||'')}"></label><label class="c">CPF${campoCPF('pCpf')}</label><p class="msg er" id="pMsg" role="status">${esc(recado)}</p><div class="acts"><button class="go" data-a="pedir">Confirmar CPF</button>${A.pedido?'<button class="lin" data-a="atualiza">Já fui liberado</button>':''}</div>`}</section></div></div></div>`;

/* ---------- professor: alunos e aulas ao vivo ---------- */
let L={alunos:[],pedidos:[],assinantes:[]};
/* Assinantes que o professor ainda não marcou como avisados (S.ciente, na conta dele). */
const novos=()=>L.assinantes.filter(a=>a.status==='authorized'&&!(S.ciente||[]).includes(a.email));
async function buscaAlunos(){const{data,error}=await PI.sb.rpc('aulas_lista');if(error)throw error;L=data}
const dBR=d=>d?d.slice(0,10).split('-').reverse().join('/'):'';
T.alunos=()=>`<header><h1>Alunos</h1><p>Só você vê esta página. Quem assina o Peregrino Estudioso entra sozinho. Aqui você libera quem paga por fora.</p></header>
  ${novos().length?`<section class="ex"><h2 style="font-size:22px">${novos().length===1?'Novo assinante':'Novos assinantes'}</h2><p>Agende a primeira aula em até 7 dias depois da assinatura.</p><div class="lst">${novos().map(a=>`<div class="qb"><span class="f"><b>${esc(a.email)}</b></span><button class="go" data-ciente="${esc(a.email)}">Já agendei</button></div>`).join('')}</div></section>`:''}
  <section class="box"><h2 style="font-size:22px">Pedidos para confirmar</h2>${L.pedidos.length?`<div class="lst">${L.pedidos.map(p=>`<div class="qb"><span class="f"><b>${esc(p.nome||'Sem nome')}</b><span class="mut sm">${fmtCPF(p.cpf)} · ${esc(p.email)}</span></span>${p.outra?'<span class="sel">CPF já usado em outra conta</span>':p.confere?'<span class="sel ok">CPF está na sua lista</span>':'<span class="sel">Fora da sua lista</span>'}<span class="acts">${p.outra?'':`<button class="go" data-resp="1" data-id="${p.id}" data-cpf="${p.cpf}">Liberar</button>`}<button class="lin" data-resp="0" data-id="${p.id}" data-cpf="${p.cpf}">Recusar</button></span></div>`).join('')}</div>`:'<p class="mut">Nenhum pedido agora. Quando alguém digitar o CPF na entrada das aulas, aparece aqui.</p>'}</section>
  <section class="box"><h2 style="font-size:22px">Liberar um aluno</h2><p class="mut">Com o e-mail da conta, o aluno entra assim que confirmar o CPF. Sem o e-mail, você confirma o pedido dele aqui em cima.</p><div class="form"><label class="c">CPF${campoCPF('aCpf')}</label><label class="c">Nome<input id="aNome" maxlength="120" autocomplete="off"></label><label class="c">E-mail da conta (opcional)<input id="aMail" type="email" autocomplete="off"></label><label class="c">Vale até (opcional)<input id="aAte" type="date"></label><button class="go" data-a="liberar">Liberar</button></div><p class="msg" id="aMsg" role="status"></p></section>
  <section><h2 style="font-size:24px">Alunos liberados (${L.alunos.length})</h2><div class="lst">${L.alunos.map(a=>{const v=a.ate&&a.ate<hoje();return`<div class="qb"><span class="f"><b>${esc(a.nome||'Sem nome')}</b><span class="mut sm">${fmtCPF(a.cpf)}${a.email?' · '+esc(a.email):''}${a.ate?' · até '+dBR(a.ate):''}</span></span><span class="sel${a.confirmado&&!v?' ok':''}">${v?'Vencido':a.confirmado?'Com acesso':a.email?'Falta confirmar o CPF':'Falta entrar'}</span><button class="lin" data-rem="${a.cpf}">Remover</button></div>`}).join('')||'<p class="mut">Ninguém liberado por CPF ainda.</p>'}</div></section>
  <section><h2 style="font-size:24px">Assinantes do Estudioso (${L.assinantes.length})</h2><div class="lst">${L.assinantes.map(a=>`<div class="qb"><span class="f"><b>${esc(a.email)}</b><span class="mut sm">${a.status==='authorized'?'Renova':'Acesso'} até ${dBR(a.ate)}</span></span></div>`).join('')||'<p class="mut">Nenhuma assinatura ainda.</p>'}</div></section>
  <section class="box"><h2 style="font-size:22px">Marcar aula ao vivo</h2><div class="form"><label class="c">Título<input id="vT" maxlength="160"></label><label class="c">Módulo<select id="vM"><option value="">Nenhum</option>${MODULOS.map(m=>`<option value="${m.n}">${m.n}. ${m.t}</option>`).join('')}</select></label><label class="c">Data e hora<input id="vI" type="datetime-local"></label><label class="c">Duração (minutos)<input id="vD" type="number" min="10" max="480" value="60"></label><label class="c">Link do Meet, Zoom ou YouTube<input id="vL" type="url" placeholder="https://"></label><button class="go" data-a="marcar">Marcar aula</button></div><p class="msg" id="vMsg" role="status"></p>
  <div class="lst">${proximas().map(a=>`<div class="qb">${dt(a.inicio)}<span class="f"><b>${esc(a.titulo)}</b><span class="mut sm">${quando(a.inicio)}${a.link?'':' · sem link'}</span></span><button class="lin" data-des="${esc(a.id)}">Desmarcar</button></div>`).join('')}</div></section>`;
const diz=(id,t,er)=>{const e=$(id);if(e){e.textContent=t;e.classList.toggle('er',!!er)}};
const ERROS={cpf:'Esse CPF não é válido. Confira os 11 números.',limite:'Foram muitas tentativas hoje. Tente de novo amanhã.',conta:'Essa conta já está ligada a outro CPF.',outra:'Esse CPF já está ligado a outra conta.',mudou:'Esse pedido mudou. A lista foi atualizada.'};
const FALHA='Não deu certo agora. Confira a internet e tente de novo.';
const rpc=async(f,p)=>{const{data,error}=await PI.sb.rpc(f,p);if(error)throw error;return data||{}};
/* Remover e desmarcar pedem um segundo toque. */
const confirma=b=>{if(b.dataset.ok)return true;const t=b.textContent;b.dataset.ok='1';b.textContent='Toque de novo';setTimeout(()=>{delete b.dataset.ok;b.textContent=t},4000);return false};
async function acao(b){const d=b.dataset;b.disabled=true;
  try{
    if(d.a==='atualiza'){await buscaAcesso();mostra();if(A.pedido&&!A.acesso)toast('Ainda não foi liberado.')}
    else if(d.a==='pedir'){const c=soDig($('#pCpf').value);if(!cpfOk(c))return diz('#pMsg',ERROS.cpf,1);
      const j=await rpc('aulas_pedir',{p_cpf:c,p_nome:$('#pNome').value});if(j.erro)return diz('#pMsg',ERROS[j.erro]||FALHA,1);recado='';await buscaAcesso();mostra();if(A.acesso)toast('CPF confirmado. Boas aulas!')}
    else if(d.a==='liberar'){const c=soDig($('#aCpf').value),em=$('#aMail').value.trim();if(!cpfOk(c))return diz('#aMsg',ERROS.cpf,1);
      const j=await rpc('aulas_liberar',{p_cpf:c,p_nome:$('#aNome').value,p_email:em,p_ate:$('#aAte').value||null});if(j.erro)return diz('#aMsg',ERROS[j.erro]||FALHA,1);
      await buscaAlunos();mostra();diz('#aMsg',em&&!j.conta?'CPF na lista. Ainda não existe conta com esse e-mail: quando o aluno criar e digitar o CPF, confirme o pedido aqui.':'CPF liberado.')}
    else if(d.resp){const j=await rpc('aulas_responder',{p_user:d.id,p_cpf:d.cpf,p_aceitar:d.resp==='1'});await buscaAlunos();mostra();toast(j.erro?ERROS[j.erro]||FALHA:d.resp==='1'?'Aluno liberado.':'Pedido recusado.')}
    else if(d.rem){if(!confirma(b))return;await rpc('aulas_remover',{p_cpf:d.rem});await buscaAlunos();mostra();toast('Acesso removido.')}
    else if(d.a==='marcar'){const t=$('#vT').value.trim(),i=$('#vI').value,lk=$('#vL').value.trim();
      if(!t||!i)return diz('#vMsg','Preencha o título e a data.',1);if(lk&&!linkOk(lk))return diz('#vMsg','O link precisa começar com https://',1);
      const{error}=await PI.sb.from('aulas_ao_vivo').insert({titulo:t,modulo:+$('#vM').value||null,inicio:new Date(i).toISOString(),duracao_min:Math.min(480,Math.max(10,+$('#vD').value||60)),link:lk||null});if(error)throw error;
      await buscaAcesso();mostra();diz('#vMsg','Aula marcada. Os alunos já veem na agenda.')}
    else if(d.des){if(!confirma(b))return;const{error}=await PI.sb.from('aulas_ao_vivo').delete().eq('id',d.des);if(error)throw error;await buscaAcesso();mostra();toast('Aula desmarcada.')}
  }catch(e){toast(FALHA)}finally{b.disabled=false}}

/* ---------- navegação ---------- */
document.head.insertAdjacentHTML('beforeend',`<style>.au-tag,.au-pf{display:none}
body.aul .top nav,body.aul .lang-top,body.aul .refbar{display:none!important}body.aul .au-tag,body.aul .au-pf{display:inline-flex}body.aul .top .who{margin-left:auto}body.aul main{padding-bottom:0}
.au-tag{align-items:center;font-size:13px;font-weight:800;background:var(--sun);color:var(--sunink);border-radius:99px;padding:2px 10px}
.au-pf{align-items:center;gap:6px;text-decoration:none;color:var(--on);font-weight:700;font-size:14px;border:1px solid color-mix(in srgb,var(--on) 35%,transparent);border-radius:99px;padding:8px 14px;min-height:44px;flex:none}
.au-pf svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
@media(max-width:600px){.au-pf span{display:none}body.aul .cs-btn,body.aul .cs-dica,body.aul .fb-btn{display:none}}</style>`);
{const b=document.querySelector('.top .brand');if(b)b.insertAdjacentHTML('afterend',`<span class="au-tag">Aulas</span><a class="au-pf" href="#inicio" aria-label="Voltar ao Planejador"><svg viewBox="0 0 24 24" aria-hidden="true">${IC.ant}</svg><span>Voltar ao Planejador</span></a>`)}
const subDe=()=>location.hash.startsWith('#aulas')?location.hash.slice(7):null;
function mostra(){let h=subDe(),m,ab,html;if(h===null)return;S=ST();AV=PI.avatarSVG(PI.S.perfil&&PI.S.perfil.av);
  if(h===''||h==='modulos'){document.body.classList.remove('aul');
    DOM.innerHTML=`<style>${CSS}</style>${T.inicio()}<footer class="fim"><div class="wrap"><p>As aulas do Peregrino são um curso livre de educação financeira. O conteúdo é educativo e não é recomendação de compra ou venda de investimentos. Rendimento passado não garante rendimento futuro.</p></div></footer>`;
    if(h==='modulos')$('#modulos').scrollIntoView();return}
  document.body.classList.add('aul');document.title='Aulas · Planejador Peregrino';
  if(!uid()){DOM.innerHTML=`<style>${CSS}</style>${entrada()}`;return}
  if(A.uid!==uid()||A.erro){DOM.innerHTML=`<style>${CSS}</style><div class="esp">${A.uid===uid()?`<p>${FALHA}</p><p style="margin-top:14px"><button class="go" data-a="atualiza">Tentar de novo</button></p>`:'<p>Abrindo as aulas...</p>'}</div>`;return}
  if(!A.acesso){DOM.innerHTML=`<style>${CSS}</style>${entrada()}`;return}
  if(m=h.match(/^modulo-(\d+)$/)){if(mod(+m[1])){html=T.modulo(+m[1]);ab='estudos'}}
  else if(m=h.match(/^aula-(\d+)-([1-4])$/)){if(mod(+m[1])){html=T.aula(+m[1],+m[2]);ab='estudos'}}
  else if(ABAS.some(a=>a[0]===h)||(h==='alunos'&&A.professor))html=T[ab=h]();
  if(!html){ab='painel';html=T.painel()}
  if(h==='simulados'&&(S.prova||res?.p)?.mini)ab='mini-provas';
  const abas=A.professor?[...ABAS,['alunos','Alunos','alunos']]:ABAS,noAr=aberta(proximas()[0]);
  DOM.innerHTML=`<style>${CSS}</style><div class="area"><aside class="lado"><nav aria-label="Área de estudos">${abas.map(a=>`<a href="#aulas/${a[0]}"${a[0]===ab?' aria-current="page"':''}>${ic(a[2])}${a[1]}${a[0]==='gravadas'?'<small>breve</small>':''}${a[0]==='alunos'&&L.pedidos.length+novos().length?`<small>${L.pedidos.length+novos().length}</small>`:''}${a[0]==='ao-vivo'&&noAr?'<span class="ponto" role="img" aria-label="sala aberta"></span>':''}</a>`).join('')}</nav></aside><div class="m"><div class="pg">${html}</div></div></div>`;
  const c=$('.lado [aria-current]'),n=$('.lado nav');if(c)n.scrollLeft=c.offsetLeft-n.offsetLeft-n.clientWidth/2+c.offsetWidth/2;
  if($('#dL'))dic();calc();tique()}
const vai=h=>{if(location.hash==='#aulas/'+h)mostra();else location.hash='aulas/'+h};
/* Ao abrir a área, mostra o que já se sabe e confere o acesso de novo, no máximo uma vez por minuto. */
function render(){const h=subDe();if(h!=='simulados')res=null;mostra();
  if(h&&h!=='modulos'&&uid()&&(A.uid!==uid()||A.erro||Date.now()-A.em>6e4)){const antes=A;buscaAcesso().then(()=>{if(antes.uid!==A.uid||antes.acesso!==A.acesso||antes.erro!==A.erro)mostra()})}}

DOM.addEventListener('click',e=>{const b=e.target.closest('button,a,.st');if(!b)return;const d=b.dataset;
  if(d.login){try{localStorage.setItem('pi-aulas-ir','1');localStorage.removeItem('pi-anon');sessionStorage.setItem('pi-ir',d.login)}catch(x){}location.reload();return}
  if(d.a||d.resp||d.rem||d.des)return acao(b);
  if(d.ciente){S.ciente=[...(S.ciente||[]).filter(x=>L.assinantes.some(a=>a.email===x)),d.ciente];grava();return mostra()}
  if(d.m&&b.classList.contains('st'))return vai('modulo-'+d.m);
  if(d.let){const h=$('#let-'+d.let);h.scrollIntoView();h.focus({preventScroll:true});return}
  if(d.mini)return comeca(emb(qsDe(+d.mini)).map(q=>q.id),6,+d.mini);
  if(d.treino){tr={m:+d.treino,f:'todas',i:0,r:null};fila=null;return vai('questoes')}
  if(d.lido){const[n,t]=d.lido.split('-').map(Number);S.lidos[d.lido]=1;grava();return vai(t<4?`aula-${n}-${t+1}`:`modulo-${n}`)}
  if(d.f){tr.f=d.f;tr.i=0;tr.r=null;fila=null;return mostra()}
  if(d.p){tr.i+=+d.p;tr.r=null;return mostra()}
  if(d.j!==undefined){if(S.prova&&location.hash==='#aulas/simulados'){S.prova.r[S.prova.ids[pi]]=+d.j}else{const q=QI[fila[tr.i]];tr.r=+d.j;S.resp[q.id]=tr.r===q.c?1:0}grava();return mostra()}
  if(d.pp){pi=+d.pp;return mostra()}
  if('tod' in d){mt.ms=new Set(mt.ms.size===12?[]:MODULOS.map(m=>m.n));return mostra()}
  if(d.mm){const n=+d.mm;mt.ms.has(n)?mt.ms.delete(n):mt.ms.add(n);return mostra()}
  if(d.or){mt.or=d.or;return mostra()}if(d.qn){mt.n=+d.qn;return mostra()}if(d.tp){mt.tp=d.tp;return mostra()}
  if(b.id==='ini'){const q=emb(mpool()).slice(0,mt.n);return comeca(q.map(x=>x.id),mt.tp==='auto'?Math.ceil(q.length*1.5):0)}
  if(b.id==='ent'){const f=S.prova.ids.length-Object.keys(S.prova.r).length,c=$('#cf');if(f&&c.hidden){c.hidden=false;c.textContent=`${f===1?'Falta 1 questão':`Faltam ${f} questões`} sem resposta. Toque em Entregar de novo para terminar assim mesmo.`;return}return entrega()}
  if(b.id==='nova'){res=null;return mostra()}
  if(b.id==='refe'){const i=res.p.ids.filter(id=>res.p.r[id]!==QI[id].c);return comeca(emb(i),res.p.min?Math.ceil(i.length*1.5):0)}
});
DOM.addEventListener('keydown',e=>{const s=e.target.closest?.('.st');if(s&&(e.key==='Enter'||e.key===' ')){e.preventDefault();vai('modulo-'+s.dataset.m)}});
DOM.addEventListener('input',e=>{if(e.target.classList.contains('cpf')){const c=soDig(e.target.value).slice(0,11);e.target.value=c.replace(/^(\d{3})(\d)/,'$1.$2').replace(/^(\d{3}\.\d{3})(\d)/,'$1.$2').replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/,'$1-$2');return}if(e.target.id==='dB'||e.target.id==='dM')dic();else if(e.target.id==='qM'){tr.m=+e.target.value;tr.i=0;tr.r=null;fila=null;mostra()}else calc()});

/* Quem entrou pelo botão "Entrar" da área de estudos volta para ela. */
addEventListener('pi-login',()=>{let ir=null;try{ir=localStorage.getItem('pi-aulas-ir');localStorage.removeItem('pi-aulas-ir')}catch(x){}
  if(ir&&!subDe())location.hash='aulas/painel';else if(subDe()!==null)render()});
/* A parte das aulas na página de apresentação do site (#intro em index.html): a montanha e os 12 módulos. */
{const c=document.getElementById('inCena'),f=document.getElementById('inFases');
  if(c&&f){AV=PI.avatarSVG();S={lidos:{},mini:{}};c.innerHTML=cenas({id:'i',at:1,y:20});
    f.innerHTML=FASES.map(x=>`<div><h3>${x.t}</h3><p>${x.d}</p>${x.mods.map(n=>{const m=mod(n);return`<details id="inM${n}"><summary><i>${n}</i><span>${m.t}</span></summary><p>${m.d}</p><ul>${m.tp.map(t=>`<li>${t[0]}</li>`).join('')}</ul></details>`}).join('')}</div>`).join('');
    const abre=e=>{const s=e.target.closest('.st'),d=s&&document.getElementById('inM'+s.dataset.m);if(!d)return;e.preventDefault();d.open=true;d.scrollIntoView({block:'center'});d.firstChild.focus({preventScroll:true})};
    c.addEventListener('click',abre);c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')abre(e)})}}
/* Para o cadeado do menu no Grátis: diz se a pessoa tem as aulas. Pergunta ao servidor uma vez por conta, sem baixar o conteúdo, e chama "depois" se a resposta for sim. */
let lib={uid:null};
function liberada(depois){const u=uid();if(!u||!PI.sb)return false;if(A.uid===u&&!A.erro)return !!A.acesso;
  if(lib.uid!==u){const l=lib={uid:u,ok:false};PI.sb.rpc('aulas_acesso').then(({data})=>{l.ok=!!(data&&data.acesso);if(l.ok&&l===lib)depois()},()=>{})}
  return lib.ok}
window.AU={render,liberada,esquece(){A={uid:null};lib={uid:null}}};
if(root.classList.contains('show'))render();
})();
