/* Peregrino Empresas: o planejador financeiro do CNPJ, um módulo à parte (com preço próprio, separado do Peregrino+).
   Página #empresas em index.html. Este arquivo monta tudo: a apresentação, o cadastro pelo CNPJ e o planejador da empresa.
   - Os dados ficam no mesmo planejamento da conta, em S.emp = {inicio, atual, lista:[empresa]}. Cada empresa tem seus lançamentos
     (S.emp.lista[i].lanc), e nada se mistura com o planejamento pessoal.
   - Dentro do planejador da empresa (body.pj), o menu de cima troca as abas pessoais pelas abas da empresa
     (#empresas/painel, /lancamentos, /caixa, /resultado, /orcamento, /impostos, /empresa). "Peregrino PF" volta para o pessoal.
   - Cadastro: a pessoa digita só o CNPJ; os dados vêm da Receita Federal pela BrasilAPI (ou pela CNPJ.ws, se a primeira falhar).
     Precisa estar logada: o cadastro fica no e-mail dela.
   - Preço e teste grátis: PRECO e TESTE abaixo (e na função assinatura do Supabase). A assinatura é pelo Mercado Pago, como a do
     Peregrino+, mas com external_reference "emp:<id>" e a tabela assinaturas_empresas. Veja EMPRESAS.md. */
(()=>{'use strict';
const PI=window.PI;if(!PI)return;
const LOC=window.PI_LOC||{pais:'BR'};if(LOC.pais!=='BR')return;
const $=s=>document.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const {esc,nid,brl,brl2,pct,num,fin,fmtD,fmtDM,mLbl,shiftM,today,thisMonth,monthName}=PI;
const p2=n=>String(n).padStart(2,'0');

/* ---------- preço, teste e regras de impostos ---------- */
const PRECO={mes:29.90,ano:249};          /* Peregrino Empresas, à parte do Peregrino+ */
const TESTE=30;                            /* dias grátis a partir do cadastro da primeira empresa */
/* MEI em 2026: DAS = 5% do salário mínimo (R$ 1.621) + R$ 1 de ICMS (comércio/indústria) e/ou R$ 5 de ISS (serviços).
   Teto: R$ 81 mil por ano (R$ 6.750 por mês de atividade no ano em que abriu). Atualize todo ano. */
const MEI={ano:2026,sm:1621,lim:81000,mes:6750,extra:{comercio:1,servicos:5,ambos:6}};
/* Simples Nacional (LC 123/2006, tabelas da LC 155/2016): [receita bruta 12 meses até, alíquota nominal %, parcela a deduzir]. */
const SIMPLES={
  I:  {n:'Anexo I · Comércio',f:[[180e3,4,0],[360e3,7.3,5940],[720e3,9.5,13860],[1.8e6,10.7,22500],[3.6e6,14.3,87300],[4.8e6,19,378000]]},
  II: {n:'Anexo II · Indústria',f:[[180e3,4.5,0],[360e3,7.8,5940],[720e3,10,13860],[1.8e6,11.2,22500],[3.6e6,14.7,85500],[4.8e6,30,720000]]},
  III:{n:'Anexo III · Serviços',f:[[180e3,6,0],[360e3,11.2,9360],[720e3,13.5,17640],[1.8e6,16,35640],[3.6e6,21,125640],[4.8e6,33,648000]]},
  IV: {n:'Anexo IV · Obras, limpeza, vigilância, advocacia',f:[[180e3,4.5,0],[360e3,9,8100],[720e3,10.2,12420],[1.8e6,14,39780],[3.6e6,22,183780],[4.8e6,33,828000]]},
  V:  {n:'Anexo V · Serviços intelectuais e técnicos',f:[[180e3,15.5,0],[360e3,18,4500],[720e3,19.5,9900],[1.8e6,20.5,17100],[3.6e6,23,62100],[4.8e6,30.5,540000]]}};
const REGIMES={mei:'MEI',simples:'Simples Nacional',presumido:'Lucro Presumido',real:'Lucro Real'};

/* ---------- categorias: cada uma cai num grupo da DRE ---------- */
const CATS=[
  ['Venda de produtos','r','rop'],['Prestação de serviços','r','rop'],['Outras receitas','r','rop'],
  ['Rendimentos e juros recebidos','r','rfin'],['Aporte dos sócios','r','rnop'],['Empréstimo recebido','r','rnop'],
  ['Impostos sobre vendas (DAS, ISS, ICMS)','d','imp'],
  ['Mercadorias e matéria-prima','d','var'],['Comissões','d','var'],['Taxas de cartão e maquininha','d','var'],['Frete e embalagens','d','var'],['Serviços terceirizados','d','var'],
  ['Aluguel e condomínio','d','fix'],['Salários e encargos','d','fix'],['Pró-labore','d','fix'],['Contador','d','fix'],['Água, luz, internet e telefone','d','fix'],['Sistemas e assinaturas','d','fix'],['Marketing e anúncios','d','fix'],['Manutenção e limpeza','d','fix'],['Material e escritório','d','fix'],['Transporte e combustível','d','fix'],['Tarifas bancárias','d','fix'],['Outras despesas','d','fix'],
  ['Juros e parcelas de empréstimo','d','fin'],['Compra de equipamentos','d','inv'],['Distribuição de lucros','d','soc']];
const GR={rop:['Vendas e serviços','var(--c3)'],rfin:['Receitas financeiras','var(--c6)'],rnop:['Aportes e empréstimos','var(--cx)'],
  imp:['Impostos sobre vendas','var(--c8)'],var:['Custos variáveis','var(--c2)'],fix:['Despesas fixas','var(--c1)'],fin:['Juros e empréstimos','var(--c5)'],inv:['Investimentos','var(--c7)'],soc:['Distribuição de lucros','var(--c4)']};
const GRUPOS_R=['rop','rfin','rnop'],GRUPOS_D=['imp','var','fix','fin','inv','soc'];
const catDe=n=>CATS.find(c=>c[0]===n)||['Outras despesas','d','fix'];
const grp=l=>{const c=CATS.find(x=>x[0]===l.c);return c?c[2]:(l.t==='r'?'rop':'fix')};

/* ---------- dados ---------- */
const ST=()=>{const S=PI.S;if(!S.emp||typeof S.emp!=='object')S.emp={};if(!Array.isArray(S.emp.lista))S.emp.lista=[];return S.emp};
const EMP=()=>{const e=ST();return e.lista.find(x=>x.id===e.atual)||e.lista[0]||null};
const LS=e=>e.lanc=Array.isArray(e.lanc)?e.lanc:[];
const salvar=()=>PI.touched();
const soDig=s=>String(s||'').replace(/\D/g,'');
const fmtCNPJ=c=>{c=soDig(c);return c.length===14?`${c.slice(0,2)}.${c.slice(2,5)}.${c.slice(5,8)}/${c.slice(8,12)}-${c.slice(12)}`:c};
function cnpjOk(c){c=soDig(c);if(c.length!==14||/^(\d)\1+$/.test(c))return false;
  const dv=n=>{let s=0,p=n-7;for(let i=0;i<n;i++){s+=+c[i]*p--;if(p<2)p=9}const r=s%11;return r<2?0:11-r};return dv(12)===+c[12]&&dv(13)===+c[13]}
const nomeEmp=e=>e.fantasia||e.razao||fmtCNPJ(e.cnpj);
const titulo=s=>String(s||'').toLowerCase().replace(/(^|[\s\-/(])([a-zà-ú])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\b(De|Da|Do|Das|Dos|E|Em)\b/g,w=>w.toLowerCase());
const iso=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const addDias=(d,n)=>{const[y,m,dd]=d.split('-').map(Number);return iso(new Date(y,m-1,dd+n))};
const noMes=(m,dia)=>{const[y,mm]=m.split('-').map(Number),fim=new Date(y,mm,0).getDate();return `${m}-${p2(Math.min(Math.max(1,dia|0),fim))}`};
const fimMes=m=>noMes(m,31);
const somaV=a=>a.reduce((s,l)=>s+(+l.v||0),0);
const doMes=(e,m)=>LS(e).filter(l=>l.dt&&l.dt.startsWith(m));
let ref=thisMonth(),fil='todos',drePer='mes',chartsFn=null;

/* ---------- contas ---------- */
/* DRE gerencial (competência: pela data do lançamento, pago ou não). ms: um mês ou uma lista de meses. */
function dre(e,ms){ms=[].concat(ms);const g={};for(const k in GR)g[k]=0;
  for(const l of LS(e))if(l.dt&&ms.includes(l.dt.slice(0,7)))g[grp(l)]+=+l.v||0;
  const rb=g.rop,rl=rb-g.imp,mc=rl-g.var,ro=mc-g.fix,ll=ro+g.rfin-g.fin,mcp=rb?mc/rb:0,fixos=g.fix+g.fin;
  return{g,rb,rl,mc,ro,ll,mcp,pe:mcp>0?fixos/mcp:null,fixos,ml:rb?ll/rb:0,desp:g.imp+g.var+g.fix+g.fin,ent:g.rop+g.rfin+g.rnop,sai:g.imp+g.var+g.fix+g.fin+g.inv+g.soc}}
/* Caixa no fim do dia d. O saldo inicial vale na data dele: pagamentos anteriores já estão nele.
   comPend: soma também o que ainda vai entrar e sair (atrasados contam como se fossem hoje). */
function caixaAte(e,d,comPend){const s0=e.saldoDt||'0000-00-00',h=today();let v=+e.saldo||0;
  for(const l of LS(e)){if(!l.dt)continue;const sg=l.t==='r'?1:-1,x=+l.v||0;
    if(l.pago){if(l.dt>=s0&&l.dt<=d)v+=sg*x}else if(comPend&&(l.dt<h?h:l.dt)<=d)v+=sg*x}
  return v}
const caixaHoje=e=>caixaAte(e,today(),false);
const pendentes=(e,t)=>LS(e).filter(l=>!l.pago&&(!t||l.t===t)).sort((a,b)=>a.dt.localeCompare(b.dt));
const atrasado=l=>!l.pago&&l.dt<today();
/* Faturamento e folha de um mês: pelos lançamentos; meses sem lançamento usam o que a pessoa informou (fatAnt/folhaAnt). */
function fatMes(e,m){const L=doMes(e,m).filter(l=>grp(l)==='rop');return L.length?somaV(L):+((e.fatAnt||{})[m])||0}
function folhaMes(e,m){const L=doMes(e,m).filter(l=>l.c==='Salários e encargos'||l.c==='Pró-labore');return L.length?somaV(L):+((e.folhaAnt||{})[m])||0}
const abriuEm=e=>(e.abertura||'').slice(0,7);
/* Receita bruta dos 12 meses anteriores (RBT12). Empresa com menos de 12 meses: média dos meses × 12 (LC 123, art. 18, § 2º). */
function rbt12(e,m){let s=0,f=0,n=0;const ab=abriuEm(e);
  for(let i=1;i<=12;i++){const k=shiftM(m,-i);if(ab&&k<ab)continue;n++;s+=fatMes(e,k);f+=folhaMes(e,k)}
  const raw=s;if(n===0){s=fatMes(e,m)*12;f=folhaMes(e,m)*12}else if(n<12){s=s/n*12;f=f/n*12}
  return{rbt:s,folha:f,raw,n,fr:s?f/s:null}}
function simplesDe(e,m){const r=rbt12(e,m);let a=e.anexo||'III',fr=r.fr;
  if(a==='R'){a=fr!=null&&fr>=.28?'III':'V'}
  const T=SIMPLES[a],fx=T.f.findIndex(x=>r.rbt<=x[0]);if(fx<0)return{...r,a,fr,fora:true,ef:null,T};
  const[,nom,pd]=T.f[fx],ef=r.rbt>0?Math.max(0,(r.rbt*nom/100-pd)/r.rbt):nom/100;return{...r,a,fr,fx,nom,pd,ef,T}}
const dasMEI=e=>Math.round((MEI.sm*.05+(MEI.extra[e.meiAtiv||'servicos']||5))*100)/100;
function meiDe(e){const y=today().slice(0,4),ab=e.abertura||'',m0=ab.slice(0,4)===y?+ab.slice(5,7):1,lim=m0>1?MEI.mes*(13-m0):MEI.lim;
  let fat=0;for(let i=m0;i<=12;i++)fat+=fatMes(e,`${y}-${p2(i)}`);
  const mAt=+today().slice(5,7),dec=Math.max(1,mAt-m0+1),proj=fat/dec*(13-m0);
  return{lim,fat,p:lim?fat/lim:0,proj,dec,das:dasMEI(e)}}
/* Imposto estimado de um mês, pelo regime. */
function impostoMes(e,m){const r=e.regime;if(r==='mei')return{v:dasMEI(e),t:'DAS do MEI'};
  const fat=fatMes(e,m);if(r==='simples'){const s=simplesDe(e,m);return{v:s.ef!=null?fat*s.ef:0,t:'DAS estimado',s}}
  return{v:fat*(+e.aliq||0)/100,t:'Impostos estimados'}}

/* ---------- plano: teste grátis e acesso ---------- */
/* Segurança: as simulações (?empresas=...) só valem em localhost. No site de verdade, ninguém libera o Peregrino Empresas pela URL. */
let SIM=null;try{if(!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)&&location.protocol!=='file:')localStorage.removeItem('pi-emp-sim');else{const q=new URLSearchParams(location.search).get('empresas');if(q==='off')localStorage.removeItem('pi-emp-sim');else if(q==='fim'||q==='pago')localStorage.setItem('pi-emp-sim',q);SIM=localStorage.getItem('pi-emp-sim')}}catch(e){}
function diasTeste(){if(SIM==='fim')return 0;const e=ST();if(!e.inicio)return TESTE;return Math.max(0,Math.ceil((new Date(e.inicio).getTime()+TESTE*864e5-Date.now())/864e5))}
/* Assinatura do Peregrino Empresas: tabela assinaturas_empresas (supabase/assinaturas-empresas.sql), escrita só pelo servidor.
   Vale até o fim do período pago, mesmo depois de cancelar. */
let ASSE={uid:null};const VOLTOU=/[?&]assinatura=ok/.test(location.search);let perAss='ano';
const assinante=()=>SIM==='pago'||(!!PI.user&&ASSE.uid===PI.user.id&&ASSE.plano==='empresas');
async function carregaAss(forca){const u=PI.user,sb=PI.sb;if(!u||!sb||(!forca&&ASSE.uid===u.id))return;ASSE={uid:u.id,carregando:1};
  try{if(VOLTOU&&!carregaAss.conf){carregaAss.conf=1;await PI.chamarAssinatura({acao:'conferir',produto:'empresas'}).catch(()=>{});
      try{history.replaceState(history.state,'',location.pathname+location.hash)}catch(x){}}
    const{data,error}=await sb.from('assinaturas_empresas').select('plano,status,periodo,valido_ate,valor,ultimo_pagamento,proxima_cobranca').eq('user_id',u.id).maybeSingle();if(error)throw error;
    const ok=data&&data.plano==='empresas'&&(data.valido_ate?new Date(data.valido_ate)>new Date():data.status==='authorized');
    ASSE={uid:u.id,plano:ok?'empresas':'gratis',status:data&&data.status,periodo:data&&data.periodo,valido:data&&data.valido_ate,valor:data&&data.valor,ultimo:data&&data.ultimo_pagamento,proxima:data&&data.proxima_cobranca}}
  catch(x){ASSE={uid:u.id,plano:'gratis'}}
  if(location.hash.startsWith('#empresas'))render()}
const dataLonga=v=>v?new Date(v).toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'}):'';
const fimTesteData=()=>{const e=ST();return new Date((e.inicio?new Date(e.inicio).getTime():Date.now())+TESTE*864e5)};
function assinarHTML(escuro){const u=PI.user,dt=diasTeste(),pago=ASSE.status==='cancelled'&&ASSE.valido&&new Date(ASSE.valido)>new Date();
  return `<div class="pj-ass${escuro?' esc':''}"><div class="seg" role="group" aria-label="Período">${[['mes','Mensal'],['ano','Anual']].map(([k,n])=>`<button type="button" data-pj="per-ass" data-p="${k}" class="${perAss===k?'on':''}">${n}</button>`).join('')}</div>
    <div class="v">${perAss==='ano'?`${esc(brl(PRECO.ano))}<small> por ano · dá ${esc(brl2(Math.floor(PRECO.ano/12*100)/100))} por mês, ${Math.round((1-PRECO.ano/(PRECO.mes*12))*100)}% de economia</small>`:`${esc(brl2(PRECO.mes))}<small> por mês · cancele quando quiser</small>`}</div>
    <label>Seu e-mail para o pagamento<input type="email" id="pjMpEmail" autocomplete="email" value="${esc(u&&u.email||'')}"><small style="font-weight:400">Pague com cartão de crédito numa tela segura do Mercado Pago. Se você tem conta lá, use o mesmo e-mail.</small></label>
    ${dt>0||pago?`<p class="nt">Assine agora e só pague a partir de ${esc(dataLonga(pago?new Date(new Date(ASSE.valido).getTime()-3*864e5):fimTesteData()))}${pago?', quando acaba o período que você já pagou':', quando acaba o seu teste grátis'}. Se cancelar antes, nada é cobrado.</p>`:''}
    <button type="button" class="pj-go" data-pj="assinar" style="justify-self:start">${ASSE.status==='cancelled'||ASSE.status==='refunded'?'Assinar de novo':'Assinar o Peregrino Empresas'}</button>
    <p class="nt" id="pjAssMsg" role="status"></p>
    <small class="nt">Ao assinar, você concorda com os <a href="termos.html">termos de uso</a> (renovação, cancelamento e os 7 dias para desistir com o dinheiro de volta).</small></div>`}
function planoHTML(){const ativo=ASSE.plano==='empresas'&&ASSE.status==='authorized';
  if(SIM==='pago')return '<p style="margin:0">Simulação: Peregrino Empresas ativo.</p>';
  if(assinante())return `<div class="pj-dados" style="background:var(--bg)"><div><span>Plano</span><b>Peregrino Empresas ${ASSE.periodo==='ano'?'Anual':'Mensal'}</b></div><div><span>Situação</span><b>${ativo?'Ativo':'Cancelado'}</b></div>
    ${ASSE.valor?`<div><span>Valor</span><b>${esc(brl2(ASSE.valor))} ${ASSE.periodo==='ano'?'por ano':'por mês'}</b></div>`:''}${ativo&&ASSE.proxima?`<div><span>${ASSE.ultimo?'Próxima cobrança':'Primeira cobrança'}</span><b>${esc(dataLonga(ASSE.proxima))}</b></div>`:''}
    ${!ativo&&ASSE.valido?`<div><span>Acesso até</span><b>${esc(dataLonga(ASSE.valido))}</b></div>`:''}</div>
    ${ativo?`<div style="margin-top:10px"><button type="button" class="dng" data-pj="cancelar-ass">Cancelar assinatura</button></div>`:''}<p class="note" id="pjCancMsg" role="status"></p>`;
  if(!PI.cobrando())return '<p style="margin:0">Liberado para todos por enquanto.</p>';
  return `<p style="margin:0 0 10px">${diasTeste()>0?`Teste grátis: ${diasTeste()===1?'último dia':`faltam ${diasTeste()} dias`}.`:'O teste grátis acabou.'}${ASSE.status==='refunded'?' A última assinatura foi cancelada e o pagamento devolvido.':''}</p>${assinarHTML()}`}
const acesso=()=>!PI.cobrando()||assinante()||diasTeste()>0;
const precoTxt=()=>`${brl2(PRECO.mes)} por mês ou ${brl(PRECO.ano)} por ano`;

/* ---------- ícones ---------- */
const IC={
  painel:'<rect x="3" y="3" width="7.5" height="9" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="5" rx="1.5"/><rect x="13.5" y="11" width="7.5" height="10" rx="1.5"/><rect x="3" y="15" width="7.5" height="6" rx="1.5"/>',
  lanc:'<path d="M4 6h16M4 12h16M4 18h10"/>',caixa:'<path d="M3 17l5-5 4 3 8-8"/><path d="M15 7h5v5"/>',dre:'<path d="M5 3h14v18H5z"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',
  orc:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',imp:'<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  emp:'<path d="M3 21h18M5 21V7l7-4 7 4v14"/><path d="M9.5 10h1M13.5 10h1M9.5 14h1M13.5 14h1M10.5 21v-3h3v3"/>',
  sep:'<path d="M8 3v18M16 3v18"/><path d="M3 9l5-3 5 3M11 15l5 3 5-3"/>',mais:'<path d="M12 5v14M5 12h14"/>',ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  alerta:'<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4.5M12 17.5v.01"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  volta:'<path d="M15 5l-7 7 7 7"/>',equi:'<path d="M12 4v16M5 20h14M6 8h12M6 8l-3 6a3 3 0 0 0 6 0zM18 8l-3 6a3 3 0 0 0 6 0z"/>',lupa:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  baixar:'<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>'};
const ic=(k,cls)=>`<svg viewBox="0 0 24 24" aria-hidden="true"${cls?` class="${cls}"`:''}>${IC[k]}</svg>`;
const TABS=[['painel','Painel'],['lancamentos','Lançamentos'],['caixa','Fluxo de caixa'],['resultado','Resultado'],['orcamento','Orçamento'],['impostos','Impostos'],['empresa','Empresa']];

/* ---------- estilo ---------- */
const css=`
.top .pj-nav,.pj-tag,.pj-pf{display:none}
body.pj .top nav:not(.pj-nav),body.pj .lang-top{display:none}body.pj .top .pj-nav{display:flex}body.pj .pj-tag,body.pj .pj-pf{display:inline-flex}
.pj-tag{align-items:center;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;background:var(--sun);color:var(--sunink);border-radius:99px;padding:3px 10px;margin-left:-10px}
.pj-pf{align-items:center;gap:6px;text-decoration:none;color:var(--on);font-weight:700;font-size:14px;border:1px solid color-mix(in srgb,var(--on) 35%,transparent);border-radius:99px;padding:8px 14px;min-height:40px;flex:none}
.pj-pf:hover{background:color-mix(in srgb,var(--pine),#fff 12%)}.pj-pf svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
@media(max-width:700px){.pj-tag{margin-left:-2px}body.pj .top .wrap{gap:4px 10px}body.pj .top .pj-nav{order:9;flex-basis:100%}.pj-pf{padding:6px 11px;font-size:13px}}
#pj svg{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.pj-kick svg,.pj-head .kk svg,.pj-teste svg,.pj-info svg,.pj-go svg,.pri svg,#pjBusca svg{width:18px;height:18px;flex:none;vertical-align:-3px}.pj-info svg{margin-right:4px}.pj-kick svg{width:20px;height:20px}
#pj .ic .h svg,#pj .don svg,#pj .evo svg,#pj svg.ring{fill:revert;stroke:revert}
#pj .ic .h svg{fill:none;stroke:currentColor}
/* apresentação */
.pj-hero{background:var(--pine);color:var(--on);padding:clamp(36px,6vw,80px) max(5vw,16px) clamp(32px,5vw,64px);position:relative;overflow:hidden}
.pj-hero .wrap{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:clamp(24px,4vw,56px);align-items:center}
.pj-hero h1{color:#fff;margin:14px 0 14px}.pj-hero .lead{max-width:52ch;color:var(--on2);font-size:18px}
.pj-kick{display:inline-flex;gap:8px;align-items:center;font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--sun)}
.pj-ctas{display:flex;flex-wrap:wrap;gap:10px;margin-top:26px}
.pj-go{background:var(--sun);color:var(--sunink);border:0;border-radius:99px;font-weight:800;padding:12px 24px;min-height:48px;font-size:16px}
.pj-sec{background:none;color:var(--on);border:1px solid color-mix(in srgb,var(--on) 40%,transparent);border-radius:99px;padding:12px 22px;min-height:48px}
.pj-mock{background:var(--bg);color:var(--ink);border-radius:20px;padding:16px;display:grid;gap:10px;box-shadow:0 24px 60px rgba(0,0,0,.3);transform:rotate(-1.2deg)}
.pj-mock .mh{display:flex;justify-content:space-between;align-items:center;font-size:13px;color:var(--mut);font-weight:700}
.pj-mock .mk{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.pj-mock .mk div{background:var(--card);border-radius:12px;padding:10px 12px;display:grid;gap:2px}.pj-mock .mk span{font-size:12px;color:var(--mut);font-weight:600}.pj-mock .mk b{font-size:19px;font-variant-numeric:tabular-nums}
.pj-mock .mk .up{color:var(--up)}.pj-mock .mb{display:flex;align-items:end;gap:6px;height:86px;padding:8px 4px 0;border-bottom:1px solid var(--line)}
.pj-mock .mb i{flex:1;border-radius:4px 4px 0 0;display:block}.pj-mock .ma{font-size:13px;display:flex;gap:8px;align-items:center;background:color-mix(in srgb,var(--sun) 18%,transparent);border-radius:10px;padding:8px 10px}
.pj-mock .ma svg{width:18px;height:18px;flex:none;stroke:var(--c4)}
.pj-band{padding:clamp(36px,5vw,72px) max(5vw,16px)}.pj-band.alt{background:var(--card)}
.pj-band h2{margin-bottom:8px}.pj-sub{color:var(--mut);max-width:64ch;margin-bottom:28px}
.pj-mods{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));gap:14px}
@media(min-width:1000px){.pj-mods{grid-template-columns:repeat(4,minmax(0,1fr))}}
.pj-mod{border:1px solid var(--line);border-radius:18px;padding:18px;display:grid;gap:8px;align-content:start;background:var(--bg)}
.pj-mod i{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;color:var(--c);background:color-mix(in srgb,var(--c) 16%,transparent)}.pj-mod i svg{width:22px;height:22px}
.pj-mod h3{font-size:17px}.pj-mod p{font-size:14.5px;color:var(--mut)}
.pj-vs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.pj-vs>div{border-radius:18px;padding:20px;display:grid;gap:10px;align-content:start}.pj-vs .pf{background:var(--bg);border:1px solid var(--line)}.pj-vs .pjc{background:var(--pine);color:var(--on)}
.pj-vs h3{display:flex;gap:10px;align-items:center}.pj-vs ul{margin:0;padding-left:1.1em;display:grid;gap:6px}.pj-vs .pjc li::marker{color:var(--sun)}
.pj-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;counter-reset:s;list-style:none;margin:0;padding:0}
.pj-steps li{counter-increment:s;border:1px solid var(--line);border-radius:18px;padding:18px;display:grid;gap:6px;align-content:start;background:var(--bg)}
.pj-steps li::before{content:counter(s);width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--sun);color:var(--sunink);font-weight:800}
.pj-steps p{color:var(--mut);font-size:14.5px}
.pj-2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(20px,4vw,48px);align-items:start}
.pj-preco{background:var(--pine);color:var(--on);border-radius:22px;padding:24px;display:grid;gap:10px}
.pj-preco .v{font-size:40px;font-weight:800;color:#fff;line-height:1}.pj-preco .v small{font-size:16px;font-weight:600;color:var(--on2)}
.pj-preco ul{margin:0;padding:0;list-style:none;display:grid;gap:6px}.pj-preco li{display:flex;gap:8px}.pj-preco li svg{width:18px;height:18px;flex:none;stroke:var(--sun);stroke-width:2.6;margin-top:3px}
.pj-faq{display:grid;gap:10px}.pj-faq details{border:1px solid var(--line);border-radius:14px;padding:12px 16px;background:var(--bg)}.pj-faq summary{font-weight:700;cursor:pointer}.pj-faq p{color:var(--mut);margin-top:8px;font-size:15px}
.pj-cad{max-width:720px;margin:0 auto;background:var(--bg);border:2px solid var(--pine2);border-radius:22px;padding:clamp(18px,3vw,30px);display:grid;gap:14px}
.pj-cad .lin{display:flex;gap:10px;align-items:end;flex-wrap:wrap}.pj-cad .lin label{flex:1 1 220px}
.pj-cad input#pjCnpj{font-size:22px;font-weight:700;letter-spacing:.02em;font-variant-numeric:tabular-nums}
.pj-cad .msg{font-size:14.5px;color:var(--mut)}.pj-cad .msg.err{color:var(--red)}
.pj-dados{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 18px;background:var(--card);border-radius:14px;padding:14px 16px}
.pj-dados div{display:grid;gap:1px}.pj-dados span{font-size:12.5px;color:var(--mut);font-weight:600}.pj-dados b{font-size:15px;overflow-wrap:anywhere}.pj-dados .w{grid-column:1/-1}
.pj-ok{display:inline-flex;align-items:center;gap:6px;color:var(--up);font-weight:700;font-size:14px}.pj-ok svg{width:18px;height:18px;stroke-width:2.6}
@media(max-width:860px){.pj-hero .wrap,.pj-2,.pj-vs{grid-template-columns:minmax(0,1fr)}.pj-steps{grid-template-columns:minmax(0,1fr)}.pj-mock{transform:none}}
@media(max-width:520px){.pj-dados{grid-template-columns:minmax(0,1fr)}}
/* planejador da empresa */
.pj-app{padding-top:clamp(20px,3vw,36px)}
.pj-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:12px 20px;margin-bottom:18px}
.pj-head h2{font-size:clamp(26px,3.2vw,36px)}.pj-head p{color:var(--mut);margin-top:6px;font-size:14.5px}
.pj-head .kk{font-size:12.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--pine2)}
:root[data-theme=dark] .pj-head .kk{color:var(--sun)}
.pj-acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.pj-acts button svg,.pj-btn svg,.pj-btns button svg{width:18px;height:18px;margin-right:4px;vertical-align:-3px;stroke-width:2.4}
button.pj-r{background:var(--up);border-color:var(--up);color:#fff}button.pj-d{background:var(--red);border-color:var(--red);color:#fff}
:root[data-theme=dark] button.pj-r,:root[data-theme=dark] button.pj-d{color:#0b1413}
.pj-btns{display:flex;flex-wrap:wrap;gap:10px}
.pj-teste{display:flex;gap:10px;align-items:center;background:color-mix(in srgb,var(--sun) 16%,transparent);border-radius:12px;padding:8px 14px;font-size:14px;margin-bottom:16px}
.pj-teste a{font-weight:700}
.pj-mes{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--line);border-radius:99px;padding:3px}
.pj-mes button{min-height:34px;width:34px;padding:0;border:0;border-radius:50%;background:none;font-size:18px;color:var(--ink)}.pj-mes button:hover{background:var(--card)}
.pj-mes b{min-width:9.5em;text-align:center;font-size:15px}
.pj-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:16px}
.pj-ttl{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:clamp(20px,3vw,32px) 0 12px}.pj-ttl h3{font-size:22px}.pj-ttl p{color:var(--mut);font-size:14px}
#pj .ihero.pj4{grid-template-columns:repeat(4,minmax(0,1fr))}
@media(max-width:1100px){#pj .ihero.pj4{grid-template-columns:repeat(2,minmax(0,1fr))}}
#pj .ic .v.up{color:var(--up)}#pj .ic .v.dn{color:var(--red)}#pj .ic.tot .v.dn{color:#ffb4ad}
.pj-al{display:grid;gap:8px;margin:0;padding:0;list-style:none}
.pj-al li{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:12px;background:var(--bg);border:1px solid var(--line);font-size:14.5px}
.pj-al li svg{width:20px;height:20px;flex:none;margin-top:1px}.pj-al li.r svg{color:var(--red)}.pj-al li.a svg{color:var(--c4)}.pj-al li.g svg{color:var(--up)}
.pj-al li a{font-weight:700}
.pj-ls{display:grid}
.pj-l{display:grid;grid-template-columns:40px 4.4em minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px 4px;border-bottom:1px solid var(--line);cursor:pointer}
.pj-l:last-child{border-bottom:0}.pj-l:hover{background:color-mix(in srgb,var(--card),var(--line) 30%)}
.pj-l .dt{font-size:13.5px;color:var(--mut);font-variant-numeric:tabular-nums;font-weight:600}
.pj-l .ds{display:grid;min-width:0}.pj-l .ds b{font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pj-l .ds small{font-size:12.5px;color:var(--mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pj-l .vl{font-weight:800;font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap}.pj-l .vl.r{color:var(--up)}.pj-l .vl small{display:block;font-size:12px;font-weight:700;color:var(--mut)}
.pj-l .vl small.at{color:var(--red)}
.pj-ck{width:36px;height:36px;min-height:36px;padding:0;border-radius:10px;border:2px solid var(--line);background:var(--bg);display:grid;place-items:center;color:transparent}
.pj-ck svg{width:20px;height:20px;stroke-width:3}.pj-ck:hover{border-color:var(--up)}.pj-ck.on{background:var(--up);border-color:var(--up);color:#fff}
@media(max-width:560px){.pj-l{grid-template-columns:36px minmax(0,1fr) auto;gap:2px 10px}.pj-l .pj-ck{grid-row:1/3}.pj-l .ds{grid-column:2;grid-row:1}.pj-l .dt{grid-column:2;grid-row:2;font-size:12.5px}.pj-l .vl{grid-column:3;grid-row:1/3}}
.pj-l.pend .vl{opacity:.85}.pj-l.atr .dt{color:var(--red)}
.pj-vz{color:var(--mut);font-size:14.5px;padding:10px 4px}
.pj-tot{display:flex;flex-wrap:wrap;gap:8px 22px;font-size:14.5px;color:var(--mut);margin:0 0 10px}.pj-tot b{color:var(--ink);font-variant-numeric:tabular-nums}
.pj-tab{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:15px}
.pj-tab th,.pj-tab td{padding:9px 8px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}
.pj-tab th:first-child,.pj-tab td:first-child{text-align:left;white-space:normal}
.pj-tab th{font-size:13px;color:var(--mut);font-weight:700}
.pj-tab tr.sub td{font-weight:800;background:color-mix(in srgb,var(--card),var(--line) 25%)}.pj-tab tr.fim td{font-weight:800;font-size:17px;border-bottom:0}
.pj-tab td small{display:block;font-size:12.5px;color:var(--mut);font-weight:500;white-space:normal}
.pj-tab .pj-neg{color:var(--red)}.pj-tab .pj-pos{color:var(--up)}.pj-tab tr.hl td{background:color-mix(in srgb,var(--sun) 16%,transparent)}
.pj-scroll{overflow-x:auto}
.pj-orc{display:grid;gap:4px}
.pj-o{display:grid;grid-template-columns:minmax(0,1.4fr) 8.5em minmax(0,1fr);gap:12px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}
.pj-o .nm{font-weight:600;font-size:15px}.pj-o .nm small{display:block;font-size:12.5px;color:var(--mut);font-weight:500}
.pj-o .br{display:grid;gap:3px;font-size:13px;color:var(--mut);font-variant-numeric:tabular-nums}.pj-o .br b{color:var(--ink)}
.pj-o .mt{height:8px;border-radius:99px;background:var(--line);overflow:hidden}.pj-o .mt i{display:block;height:100%;border-radius:99px}
@media(max-width:620px){.pj-o{grid-template-columns:minmax(0,1fr) 7.5em}.pj-o .br{grid-column:1/-1}}
.pj-form{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr));gap:12px}
.pj-cal{display:grid;gap:8px;margin:0;padding:0;list-style:none}
.pj-cal li{display:grid;grid-template-columns:5.2em minmax(0,1fr);gap:12px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--bg)}
.pj-cal li b:first-child{color:var(--pine2);font-variant-numeric:tabular-nums}:root[data-theme=dark] .pj-cal li b:first-child{color:var(--sun)}
.pj-cal li span{font-size:14.5px}.pj-cal li small{display:block;color:var(--mut);font-size:13px}
.pj-info{font-size:14px;color:var(--mut);background:var(--card);border-radius:12px;padding:12px 14px;margin-top:14px}
.pj-emps{display:grid;gap:8px}
.pj-emp{display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--bg)}
.pj-emp.on{border-color:var(--pine2);box-shadow:inset 0 0 0 1px var(--pine2)}.pj-emp div{flex:1;display:grid;min-width:0}.pj-emp small{color:var(--mut)}
.pj-ass{display:grid;gap:10px}.pj-ass .seg{justify-self:start}.pj-ass .v{font-size:28px;font-weight:800;line-height:1.1}.pj-ass .v small{font-size:14px;font-weight:600;color:var(--mut)}
.pj-ass .nt{font-size:14px;color:var(--mut);margin:0}.pj-ass.esc .v{color:#fff}.pj-ass.esc .v small,.pj-ass.esc .nt,.pj-ass.esc label{color:var(--on2)}.pj-ass.esc .nt a{color:#fff}
.pj-ass.esc .seg{background:transparent;border-color:color-mix(in srgb,var(--on) 30%,transparent)}.pj-ass.esc .seg button{color:var(--on2)}.pj-ass.esc .seg button.on{background:var(--sun);color:var(--sunink)}
.pj-blq{max-width:640px;margin:clamp(20px,4vw,48px) auto;text-align:center;display:grid;gap:14px;justify-items:center}
.pj-blq .pj-preco{text-align:left;width:100%}
.pj-rapido{display:grid;gap:8px}.pj-rapido .rw{display:grid;grid-template-columns:minmax(0,1fr) 9em;gap:10px;align-items:center}
.pj-rapido .rw span{font-weight:600;font-size:15px}
.pj-ini{display:grid;gap:16px;grid-template-columns:repeat(3,minmax(0,1fr))}@media(max-width:960px){.pj-ini{grid-template-columns:minmax(0,1fr)}}
.pj-ini .box{border:1px solid var(--line);display:grid;gap:10px;align-content:start}
.pj-ini .n{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--sun);color:var(--sunink);font-weight:800}
#pjDlg{border:0;border-radius:18px;padding:0;width:min(560px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;background:var(--bg);color:var(--ink);box-shadow:0 20px 48px rgba(0,0,0,.3)}
#pjDlg::backdrop{background:rgba(5,20,18,.55)}#pjDlg form{padding:20px;display:grid;gap:12px}#pjDlg h3{font-size:21px}
#pjDlg .tp{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:var(--card);border-radius:12px;padding:4px}
#pjDlg .tp button{border:0;background:none;min-height:40px}#pjDlg .tp button[aria-pressed=true]{background:var(--bg);box-shadow:0 1px 4px rgba(0,0,0,.15)}
#pjDlg .tp button[data-t=r][aria-pressed=true]{color:var(--up)}#pjDlg .tp button[data-t=d][aria-pressed=true]{color:var(--red)}
#pjDlg .g2{display:grid;grid-template-columns:1fr 1fr;gap:10px}#pjDlg .ck{display:flex;gap:10px;align-items:center;font-size:15px;color:var(--ink)}#pjDlg .ck input{width:22px;height:22px;min-height:22px}
#pjDlg .act{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}#pjDlg .act .sp{flex:1}
#pjDlg .val{font-size:20px;font-weight:700}
@media(max-width:600px){#pjDlg{margin:auto auto 0;width:100%;max-width:100%;border-radius:20px 20px 0 0}}
`;
document.head.insertAdjacentHTML('beforeend',`<style id="pjCss">${css}</style>`);

/* ---------- cabeçalho: abas da empresa e "Peregrino PF" ---------- */
function cabecalho(){if($('.pj-nav'))return;const nav=$('.top nav');if(!nav)return;
  nav.insertAdjacentHTML('afterend',`<nav class="pj-nav" aria-label="Peregrino Empresas">${TABS.map(([k,n])=>`<a href="#empresas/${k}" data-pjt="${k}">${n}</a>`).join('')}</nav><a class="pj-pf" href="#inicio" title="Voltar para o seu planejamento pessoal">${ic('volta')}Peregrino PF</a>`);
  $('.top .brand').insertAdjacentHTML('afterend','<span class="pj-tag">Empresas</span>')}

/* ---------- apresentação e cadastro ---------- */
const MODS=[
  ['painel','#5ac8fa','Painel do negócio','Caixa de hoje, faturamento, despesas e lucro do mês numa tela só, com alertas do que pede atenção.'],
  ['lanc','#7bd88f','Receitas e despesas','Lance vendas, serviços e contas. O que ainda não foi pago vira conta a pagar ou a receber, com vencimento.'],
  ['caixa','#ffb000','Fluxo de caixa','Veja o saldo dos próximos 90 dias e descubra antes se vai faltar dinheiro para pagar alguém.'],
  ['dre','#6e8ff5','Resultado do mês (DRE)','Faturar não é lucrar. Veja quanto sobra depois de impostos, custos e despesas, mês a mês.'],
  ['equi','#f48fb1','Margem e ponto de equilíbrio','Quanto você precisa vender por mês só para empatar, e quanto cada venda deixa para pagar as contas.'],
  ['orc','#ff8a65','Orçamento e meta de vendas','Meta de faturamento e um teto para cada tipo de despesa, comparados com o que aconteceu.'],
  ['imp','#c792ea','Impostos do MEI e do Simples','DAS do mês, alíquota efetiva do Simples, Fator R, limite de faturamento do MEI e um calendário de obrigações.'],
  ['sep','#4dd0e1','PF separado do PJ','O pró-labore é o seu salário: sai da empresa como despesa e entra no seu orçamento pessoal. Nada se mistura.']];
function apresentacao(){const u=PI.user,e=EMP();
  return `<div class="pj-hero"><div class="wrap">
    <div><span class="pj-kick">${ic('emp')}Peregrino Empresas · para o seu CNPJ</span>
      <h1>O planejador financeiro da sua empresa</h1>
      <p class="lead">Separe o dinheiro da empresa do seu, saiba se o negócio dá lucro de verdade e veja o caixa dos próximos meses antes de faltar dinheiro. Feito para MEI, microempresa e pequena empresa.</p>
      <div class="pj-ctas"><button type="button" class="pj-go" data-pj="ir-cad">${e?'Cadastrar outra empresa':'Cadastrar minha empresa'}</button>${e?`<a class="pj-sec" href="#empresas/painel" style="text-decoration:none;display:inline-flex;align-items:center">Abrir ${esc(nomeEmp(e))}</a>`:`<button type="button" class="pj-sec" data-pj="ir-como">Ver como funciona</button>`}</div>
      <p style="margin-top:14px;color:var(--on3);font-size:14px">${TESTE} dias grátis, sem cartão. Depois, ${esc(precoTxt())}, à parte do Peregrino+.</p></div>
    <div class="pj-mock" aria-hidden="true"><div class="mh"><span>Padaria Exemplo · dezembro</span><span>MEI</span></div>
      <div class="mk"><div><span>Caixa hoje</span><b>R$ 12.480</b></div><div><span>Faturamento</span><b>R$ 6.320</b></div><div><span>Despesas</span><b>R$ 4.150</b></div><div><span>Lucro do mês</span><b class="up">R$ 2.170</b></div></div>
      <div class="mb">${[48,62,55,70,66,82,74,90].map((h,i)=>`<i style="height:${h}%;background:${i%2?'var(--c2)':'var(--c3)'};opacity:${i>5?1:.6}"></i>`).join('')}</div>
      <div class="ma">${ic('alerta')}Faturamento do ano em 78% do limite do MEI.</div></div>
  </div></div>
  <div class="pj-band" id="pjComo"><div class="wrap">
    <h2>O que você acompanha</h2><p class="pj-sub">O que os sistemas de gestão para pequenas empresas medem, num formato simples, no mesmo app que você já usa para o seu dinheiro.</p>
    <div class="pj-mods">${MODS.map(([k,c,t,p])=>`<div class="pj-mod" style="--c:${c}"><i>${ic(k)}</i><h3>${t}</h3><p>${p}</p></div>`).join('')}</div>
  </div></div>
  <div class="pj-band alt"><div class="wrap">
    <h2>Por que a empresa tem um planejador só dela</h2><p class="pj-sub">No pessoal, o foco é gastar menos do que ganha e investir a sobra. Na empresa, as perguntas são outras.</p>
    <div class="pj-vs"><div class="pf"><h3>${ic('sep')}Pessoal (PF)</h3><ul><li>Salário entra, contas saem, a sobra vai para metas e investimentos.</li><li>O orçamento é dividido por categorias de vida.</li><li>A pergunta é: quanto sobra no fim do mês?</li></ul></div>
      <div class="pjc"><h3>${ic('emp')}Empresa (PJ)</h3><ul><li>Faturamento não é lucro: antes vêm impostos, custos de cada venda e despesas fixas.</li><li>Vender hoje e receber em 30 dias muda o caixa: por isso existe conta a pagar, conta a receber e fluxo de caixa.</li><li>O dono recebe pelo pró-labore, não pelo caixa da empresa.</li><li>O imposto depende do regime: MEI, Simples, Presumido ou Real.</li><li>As perguntas são: dá lucro? quanto preciso vender? vai faltar caixa?</li></ul></div></div>
  </div></div>
  <div class="pj-band"><div class="wrap">
    <h2>Como funciona</h2><p class="pj-sub">Três passos, usando o mesmo e-mail da sua conta do Peregrino.</p>
    <ol class="pj-steps"><li><b>Digite o CNPJ</b><p>Buscamos os dados públicos da Receita Federal: razão social, atividade, cidade e se a empresa é MEI ou do Simples.</p></li>
      <li><b>Lance receitas e despesas</b><p>Uma por uma ou as despesas fixas do mês de uma vez. Contas que se repetem são lançadas para os próximos meses.</p></li>
      <li><b>Acompanhe o painel</b><p>Lucro, caixa, impostos e alertas são calculados sozinhos. Para voltar ao seu planejamento pessoal, toque em Peregrino PF.</p></li></ol>
  </div></div>
  <div class="pj-band alt"><div class="wrap pj-2">
    <div class="pj-preco"><span class="pj-kick">Peregrino Empresas</span><div class="v">${esc(brl2(PRECO.mes))}<small> por mês</small></div><span style="color:var(--on2)">ou ${esc(brl(PRECO.ano))} por ano. Um módulo à parte, separado do Peregrino+.</span>
      <ul>${[`${TESTE} dias grátis para testar, sem cartão de crédito`,'Painel, lançamentos, fluxo de caixa, DRE, orçamento e impostos','Mais de uma empresa na mesma conta','Planilha em Excel para mandar ao contador'].map(t=>`<li>${ic('ok')}<span>${t}</span></li>`).join('')}</ul></div>
    <div class="pj-faq">
      <details><summary>Preciso criar outra conta?</summary><p>Não. A empresa fica na sua conta do Peregrino, no seu e-mail. Os dados dela não se misturam com o seu planejamento pessoal.</p></details>
      <details><summary>Posso cadastrar mais de uma empresa?</summary><p>Pode. Cada CNPJ tem os próprios lançamentos, e você troca de empresa na aba Empresa.</p></details>
      <details><summary>Substitui o contador?</summary><p>Não. O Peregrino Empresas é para você planejar e acompanhar o dinheiro do negócio. Os impostos aparecem como estimativa; a apuração oficial continua com o seu contador.</p></details>
      <details><summary>De onde vêm os dados do CNPJ?</summary><p>Do cadastro público da Receita Federal, consultado pela BrasilAPI. Só os dados abertos da empresa são buscados.</p></details>
      <details><summary>Preciso ter o Peregrino+?</summary><p>Não. O Peregrino Empresas é cobrado à parte, e funciona com o plano Grátis ou com o Peregrino+.</p></details>
    </div></div></div>
  <div class="pj-band" id="pjCadBand"><div class="wrap">${u?cadastroHTML():loginHTML()}</div></div>`}
function loginHTML(){return `<div class="pj-cad"><span class="pj-kick" style="color:var(--pine2)">${ic('emp')}Cadastro da empresa</span><h2>Entre na sua conta para cadastrar a empresa</h2>
  <p style="color:var(--mut)">A empresa fica guardada no seu e-mail, junto com a sua conta do Peregrino. Depois de entrar, você volta direto para cá.</p>
  <div class="pj-btns" style=";gap:10px"><button type="button" class="pri" data-pj="login" data-m="entrar">Entrar</button><button type="button" data-pj="login" data-m="criar">Criar conta grátis</button></div></div>`}
function cadastroHTML(){return `<div class="pj-cad" id="pjCad"><span class="pj-kick" style="color:var(--pine2)">${ic('emp')}Cadastro da empresa</span><h2>Qual é o CNPJ da empresa?</h2>
  <p style="color:var(--mut);margin-top:-6px">Só o CNPJ. O resto a gente busca na Receita Federal.</p>
  <form class="lin" id="pjCadF" autocomplete="off"><label>CNPJ<input id="pjCnpj" inputmode="numeric" placeholder="00.000.000/0000-00" maxlength="18"></label><button class="pri" type="submit" id="pjBusca">${ic('lupa')}Buscar</button></form>
  <p class="msg" id="pjCadMsg" role="status"></p><div id="pjCadRes"></div></div>`}

async function buscaCNPJ(c){
  try{const r=await fetch('https://brasilapi.com.br/api/cnpj/v1/'+c);
    if(r.ok){const j=await r.json();return{razao:j.razao_social,fantasia:j.nome_fantasia,cnae:String(j.cnae_fiscal||''),cnaeD:j.cnae_fiscal_descricao,uf:j.uf,mun:j.municipio,abertura:j.data_inicio_atividade,porte:j.porte||j.descricao_porte,situacao:j.descricao_situacao_cadastral,simples:j.opcao_pelo_simples,mei:j.opcao_pelo_mei}}
    if(r.status===404||r.status===400)return{nao:true}}catch(e){}
  try{const r=await fetch('https://publica.cnpj.ws/cnpj/'+c);
    if(r.ok){const j=await r.json(),es=j.estabelecimento||{},sn=j.simples||{},at=es.atividade_principal||{};
      return{razao:j.razao_social,fantasia:es.nome_fantasia,cnae:soDig(at.id||at.subclasse||''),cnaeD:at.descricao,uf:es.estado&&es.estado.sigla,mun:es.cidade&&es.cidade.nome,abertura:es.data_inicio_atividade,porte:j.porte&&j.porte.descricao,situacao:es.situacao_cadastral,simples:sn.simples==null?null:sn.simples==='Sim',mei:sn.mei==null?null:sn.mei==='Sim'}}
    if(r.status===404||r.status===400)return{nao:true}}catch(e){}
  return null}
/* Anexo provável do Simples pela atividade (CNAE): comércio (45 a 47) Anexo I, indústria (05 a 33) Anexo II, o resto serviços (Anexo III). */
const anexoPorCnae=c=>{const d=+String(c||'').slice(0,2);return d>=45&&d<=47?'I':d>=5&&d<=33?'II':'III'};
const meiAtivPorCnae=c=>{const d=+String(c||'').slice(0,2);return d>=45&&d<=47||d>=5&&d<=33?'comercio':'servicos'};
let achado=null;
function regimeCampos(pre,r){r=r||{};const reg=r.regime||'simples';
  return `<div class="pj-form"><label>Regime de impostos<select id="${pre}Reg">${Object.entries(REGIMES).map(([k,n])=>`<option value="${k}"${k===reg?' selected':''}>${n}</option>`).join('')}</select></label>
    <label data-so="mei"${reg==='mei'?'':' hidden'}>Atividade do MEI<select id="${pre}Ativ"><option value="comercio"${r.meiAtiv==='comercio'?' selected':''}>Comércio ou indústria</option><option value="servicos"${r.meiAtiv!=='comercio'&&r.meiAtiv!=='ambos'?' selected':''}>Serviços</option><option value="ambos"${r.meiAtiv==='ambos'?' selected':''}>Comércio e serviços</option></select></label>
    <label data-so="simples"${reg==='simples'?'':' hidden'}>Anexo do Simples<select id="${pre}Anexo">${['I','II','III','IV','V'].map(a=>`<option value="${a}"${(r.anexo||'III')===a?' selected':''}>${SIMPLES[a].n}</option>`).join('')}<option value="R"${r.anexo==='R'?' selected':''}>Anexo III ou V, pelo Fator R</option></select></label>
    <label data-so="presumido real"${reg==='presumido'||reg==='real'?'':' hidden'}>Impostos sobre o faturamento (%)<input id="${pre}Aliq" class="val" inputmode="decimal" value="${esc(fin(r.aliq))}" placeholder="Ex.: 13,33"></label></div>`}
function regimeLiga(pre,box){const s=box.querySelector('#'+pre+'Reg');if(!s)return;const f=()=>box.querySelectorAll('[data-so]').forEach(l=>l.hidden=!l.dataset.so.split(' ').includes(s.value));s.addEventListener('change',f)}
function regimeLe(pre,box,o){o.regime=box.querySelector('#'+pre+'Reg').value;o.meiAtiv=box.querySelector('#'+pre+'Ativ').value;o.anexo=box.querySelector('#'+pre+'Anexo').value;o.aliq=num(box.querySelector('#'+pre+'Aliq').value);return o}
function mostraAchado(c,d){const res=$('#pjCadRes');achado={cnpj:c,...(d||{})};
  const reg=d?(d.mei?'mei':d.simples?'simples':d.simples===false?'presumido':'simples'):'simples';
  achado.regime=reg;achado.anexo=anexoPorCnae(d&&d.cnae);achado.meiAtiv=meiAtivPorCnae(d&&d.cnae);
  const ja=ST().lista.find(x=>x.cnpj===c);
  res.innerHTML=(d?`<div class="pj-dados"><div class="w"><span>Razão social</span><b translate="no">${esc(d.razao||'')}</b></div>${d.fantasia?`<div><span>Nome fantasia</span><b translate="no">${esc(d.fantasia)}</b></div>`:''}<div><span>CNPJ</span><b>${esc(fmtCNPJ(c))}</b></div>
      ${d.cnaeD?`<div class="w"><span>Atividade principal</span><b>${esc(d.cnaeD)}</b></div>`:''}<div><span>Cidade</span><b>${esc(titulo(d.mun||''))}${d.uf?' / '+esc(d.uf):''}</b></div><div><span>Aberta em</span><b>${esc(fmtD(d.abertura||''))}</b></div>
      <div><span>Situação</span><b>${esc(titulo(d.situacao||''))}</b></div><div><span>Enquadramento</span><b>${d.mei?'MEI':d.simples?'Simples Nacional':d.simples===false?'Fora do Simples':'Não informado'}</b></div></div>`
    :`<label>Nome da empresa<input id="pjNomeM" placeholder="Como você chama a empresa" translate="no"></label>`)+
    `<p class="msg">Confira o regime de impostos. ${d&&(d.mei||d.simples)?'Ele veio da Receita Federal.':'Se não souber, pergunte ao seu contador; dá para mudar depois.'}</p>${regimeCampos('pjC',achado)}
    ${ja?`<p class="msg">Essa empresa já está cadastrada na sua conta.</p><a class="pri" href="#empresas/painel" data-pj="abrir" data-id="${esc(ja.id)}" style="display:inline-flex;align-items:center;justify-content:center;min-height:48px;border-radius:99px;text-decoration:none;background:var(--pine);color:#fff;font-weight:700;padding:0 22px">Abrir ${esc(nomeEmp(ja))}</a>`
      :`<button type="button" class="pj-go" data-pj="cadastrar" style="justify-self:start">Cadastrar e abrir o planejador</button>`}`;
  regimeLiga('pjC',res);if(d&&d.situacao&&!/ativa/i.test(d.situacao))$('#pjCadMsg').textContent=`Atenção: a situação dessa empresa na Receita é "${titulo(d.situacao)}".`}
async function buscar(){const c=soDig($('#pjCnpj').value),m=$('#pjCadMsg');m.classList.remove('err');$('#pjCadRes').innerHTML='';achado=null;
  if(!cnpjOk(c)){m.textContent='Esse CNPJ não é válido. Confira os 14 números.';m.classList.add('err');$('#pjCnpj').focus();return}
  m.textContent='Buscando na Receita Federal...';$('#pjBusca').disabled=true;const d=await buscaCNPJ(c);$('#pjBusca').disabled=false;
  if(d&&d.nao){m.textContent='Não encontramos esse CNPJ na Receita. Confira o número ou cadastre com o nome da empresa.';m.classList.add('err');mostraAchado(c,null);return}
  if(!d){m.textContent='A consulta à Receita não respondeu agora. Você pode cadastrar com o nome da empresa e atualizar os dados depois.';mostraAchado(c,null);return}
  m.innerHTML=`<span class="pj-ok">${ic('ok')}Encontramos a empresa</span>`;mostraAchado(c,d)}
function cadastrar(){if(!achado||!PI.user)return;const box=$('#pjCadRes'),nm=$('#pjNomeM');
  if(nm&&!nm.value.trim()){$('#pjCadMsg').textContent='Digite o nome da empresa.';nm.focus();return}
  const d=achado,e={id:nid(),cnpj:d.cnpj,razao:d.razao?titulo(d.razao):(nm?nm.value.trim():''),fantasia:d.fantasia?titulo(d.fantasia):'',cnae:d.cnae||'',cnaeD:d.cnaeD||'',uf:d.uf||'',mun:titulo(d.mun||''),
    abertura:d.abertura||'',porte:d.porte||'',situacao:d.situacao||'',criada:new Date().toISOString(),saldo:0,saldoDt:today(),lanc:[],orc:{},metaFat:0,fatAnt:{},folhaAnt:{}};
  regimeLe('pjC',box,e);const S=ST();if(!S.inicio)S.inicio=new Date().toISOString();S.lista.push(e);S.atual=e.id;salvar();
  try{PI.gcEvento('empresas/cadastro')}catch(x){}
  location.hash='#empresas/painel'}

/* ---------- planejador da empresa ---------- */
function cabEmpresa(e,tab){const S=ST(),dt=diasTeste(),mostraTeste=PI.cobrando()&&!assinante()&&dt>0;
  return `<div class="pj-head"><div><span class="kk">${ic('emp')} Peregrino Empresas · ${esc(TABS.find(t=>t[0]===tab)[1])}</span><h2 translate="no">${esc(nomeEmp(e))}</h2>
    <p>CNPJ ${esc(fmtCNPJ(e.cnpj))} · ${esc(REGIMES[e.regime]||'')}${e.mun?' · '+esc(e.mun)+(e.uf?'/'+esc(e.uf):''):''}</p></div>
    <div class="pj-acts">${S.lista.length>1?`<select id="pjTroca" aria-label="Trocar de empresa" style="width:auto">${S.lista.map(x=>`<option value="${esc(x.id)}"${x.id===e.id?' selected':''} translate="no">${esc(nomeEmp(x))}</option>`).join('')}</select>`:''}
    <button type="button" class="pj-r" data-pj="novo" data-t="r">${ic('mais')}Receita</button><button type="button" class="pj-d" data-pj="novo" data-t="d">${ic('mais')}Despesa</button></div></div>
  ${mostraTeste?`<div class="pj-teste">${ic('cal')}<span>Teste grátis do Peregrino Empresas: ${dt===1?'último dia':`faltam ${dt} dias`}. Depois, ${esc(precoTxt())}. <a href="#empresas/empresa">Assinar</a></span></div>`:''}`}
const mesNav=()=>`<div class="pj-mes" role="group" aria-label="Mês"><button type="button" data-pj="mes" data-n="-1" aria-label="Mês anterior">‹</button><b>${esc(monthName(ref))}</b><button type="button" data-pj="mes" data-n="1" aria-label="Próximo mês">›</button></div>`;
function linha(l){const at=atrasado(l),g=grp(l);
  return `<div class="pj-l${l.pago?'':' pend'}${at?' atr':''}" data-id="${esc(l.id)}" role="button" tabindex="0" aria-label="Editar ${esc(l.d||l.c)}">
    <button type="button" class="pj-ck${l.pago?' on':''}" data-pj="pago" aria-pressed="${!!l.pago}" aria-label="${l.t==='r'?(l.pago?'Recebido':'Marcar como recebido'):(l.pago?'Pago':'Marcar como pago')}">${ic('ok')}</button>
    <span class="dt">${esc(fmtDM(l.dt))}</span>
    <span class="ds"><b translate="no">${esc(l.d||l.c)}</b><small><span style="color:${GR[g][1]}">●</span> ${esc(l.c)}${l.quem?' · <span translate="no">'+esc(l.quem)+'</span>':''}${l.rep?` · ${l.rep.i}/${l.rep.n}`:''}</small></span>
    <span class="vl${l.t==='r'?' r':''}">${l.t==='r'?'+':'−'} ${esc(brl2(l.v))}${l.pago?'':`<small class="${at?'at':''}">${at?'atrasado':l.t==='r'?'a receber':'a pagar'}</small>`}</span></div>`}
const lista=(L,vz)=>L.length?`<div class="pj-ls">${L.map(linha).join('')}</div>`:`<p class="pj-vz">${vz}</p>`;

function painel(e){const d=dre(e,ref),dAnt=dre(e,shiftM(ref,-1)),cx=caixaHoje(e),cx30=caixaAte(e,addDias(today(),30),true),h=today(),em30=addDias(h,30);
  const rec=pendentes(e,'r'),pag=pendentes(e,'d'),rec30=rec.filter(l=>l.dt<=em30),pag30=pag.filter(l=>l.dt<=em30),recAt=rec.filter(atrasado),pagAt=pag.filter(atrasado);
  const vazio=!LS(e).length,imp=impostoMes(e,ref),var_=dAnt.rb?(d.rb-dAnt.rb)/dAnt.rb*100:null;
  if(vazio)return mesNav()+comecar(e);
  const peP=d.pe?d.rb/d.pe:null;
  return `<div class="pj-bar">${mesNav()}<span class="note" style="margin:0">Lucro e despesas pela data de cada lançamento, pagos ou não.</span></div>
  <div class="ihero pj4">
    ${PI.kcard('wal','var(--sun)','Caixa hoje',`<span class="${cx<0?'dn':''}">${esc(brl(cx))}</span>`,`<div class="s">Em 30 dias, com o que vence: <b>${esc(brl(cx30))}</b></div>`,'tot')}
    ${PI.kcard('up','var(--c3)','Faturamento do mês',esc(brl(d.rb)),`<div class="s">${var_!=null?`${var_>=0?'▲':'▼'} ${esc(pct(Math.abs(var_)))} sobre ${esc(mLbl(shiftM(ref,-1)))}`:'Vendas e serviços'}${e.metaFat?` · meta <b>${esc(brl(e.metaFat))}</b>`:''}</div>`)}
    ${PI.kcard('dn','var(--c2)','Despesas do mês',esc(brl(d.desp)),`<div class="s">Impostos, custos e despesas fixas</div>`)}
    ${PI.kcard('gn',d.ll>=0?'var(--up)':'var(--red)','Lucro do mês',`<span class="${d.ll>=0?'up':'dn'}">${esc(brl(d.ll))}</span>`,`<div class="s">Margem líquida <b>${esc(pct(d.ml*100))}</b></div>`,'gn')}
  </div>
  <div class="ihero pj4">
    ${PI.kcard('cal','var(--c3)','A receber em 30 dias',esc(brl(somaV(rec30))),`<div class="s">${recAt.length?`<b style="color:var(--red)">${esc(brl(somaV(recAt)))}</b> atrasado`:'Nada atrasado'}</div>`)}
    ${PI.kcard('cal','var(--c8)','A pagar em 30 dias',esc(brl(somaV(pag30))),`<div class="s">${pagAt.length?`<b style="color:var(--red)">${esc(brl(somaV(pagAt)))}</b> atrasado`:'Nada atrasado'}</div>`)}
    ${PI.kcard('target','var(--c7)','Ponto de equilíbrio',d.pe!=null?esc(brl(d.pe)):'—',d.pe!=null?`<div class="s">${peP>=1?'Já passou: ':'Atingido: '}<b>${esc(pct(Math.min(peP,9.99)*100))}</b></div><div class="meter"><i style="width:${Math.min(100,peP*100)}%;background:${peP>=1?'var(--up)':'var(--c7)'}"></i></div>`:`<div class="s">Lance vendas e custos do mês para calcular.</div>`)}
    ${e.regime==='mei'?(()=>{const m=meiDe(e);return PI.kcard('pct',m.p>=.8?'var(--red)':'var(--c4)','Limite do MEI no ano',esc(pct(m.p*100)),`<div class="s"><b>${esc(brl(m.fat))}</b> de ${esc(brl(m.lim))}</div><div class="meter"><i style="width:${Math.min(100,m.p*100)}%;background:${m.p>=.8?'var(--red)':'var(--c4)'}"></i></div>`)})()
      :PI.kcard('pct','var(--c4)',imp.t,esc(brl(imp.v)),`<div class="s">${imp.s&&imp.s.ef!=null?`Alíquota efetiva <b>${esc(pct(imp.s.ef*100))}</b> · `:''}vence dia 20 de ${esc(mLbl(shiftM(ref,1)))}</div>`)}
  </div>
  <div class="ichart"><div class="box"><div class="bh"><h3>Receitas e despesas · 12 meses</h3></div><div class="evo" id="pjBars"></div><div class="legend ileg"><span><i class="sq" style="background:var(--c3)"></i>Faturamento</span><span><i class="sq" style="background:var(--c2)"></i>Despesas</span><span><i class="sq" style="background:var(--c1)"></i>Lucro</span></div></div>
    <div class="box"><div class="bh"><h3>Para onde foi o dinheiro</h3></div><div class="don" id="pjDon"></div></div></div>
  <div class="grid2"><div class="box"><h3>O que pede atenção</h3>${alertas(e)}</div>
    <div class="box"><h3>Próximos vencimentos <small><a href="#empresas/caixa" style="font-size:14px">Fluxo de caixa</a></small></h3>${lista([...rec,...pag].filter(l=>l.dt<=addDias(h,15)).sort((a,b)=>a.dt.localeCompare(b.dt)).slice(0,10),'Nada vence nos próximos 15 dias.')}</div></div>`}
function chartsPainel(e){const el=$('#pjBars');if(el){const ms=Array.from({length:12},(_,i)=>shiftM(ref,i-11)),pts=ms.map(m=>{const d=dre(e,m);return{l:mLbl(m),r:d.rb,d:d.desp,ll:d.ll}});
    PI.barChart(el,pts,[{k:'r',col:'var(--c3)'},{k:'d',col:'var(--c2)'},{k:'ll',col:'var(--c1)'}],{cur:11,tip:i=>`<b>${esc(monthName(ms[i]))}</b><span>Faturamento <em>${esc(brl(pts[i].r))}</em></span><span>Despesas <em>${esc(brl(pts[i].d))}</em></span><span>Lucro <em>${esc(brl(pts[i].ll))}</em></span>`})}
  const dn=$('#pjDon');if(dn){const d=dre(e,ref),it=GRUPOS_D.map(k=>({n:GR[k][0],v:d.g[k],col:GR[k][1]})).filter(x=>x.v>0),t=somaV(it);
    if(!t)dn.innerHTML=PI.chVazio('Sem despesas neste mês.');else PI.donut(dn,it,t,brl(t),'saíram no mês')}}
function alertas(e){const A=[],h=today(),d=dre(e,ref),cx=caixaHoje(e);
  const atr=pendentes(e).filter(atrasado);if(atr.length){const r=atr.filter(l=>l.t==='r'),p=atr.filter(l=>l.t==='d');
    if(p.length)A.push(['r',`${p.length===1?'Uma conta está atrasada':p.length+' contas estão atrasadas'}: ${brl(somaV(p))}. <a href="#empresas/caixa">Ver</a>`]);
    if(r.length)A.push(['a',`${r.length===1?'Um cliente está atrasado':r.length+' recebimentos estão atrasados'}: ${brl(somaV(r))}. Vale cobrar.`])}
  let neg=null;for(let i=0;i<=90;i++){const dd=addDias(h,i);if(caixaAte(e,dd,true)<0){neg=dd;break}}
  if(neg)A.push(['r',neg===h&&cx<0?`O caixa está negativo hoje (${brl(cx)}). Confira o saldo inicial na aba <a href="#empresas/empresa">Empresa</a>.`:`Pelo que está lançado, o caixa fica negativo em ${fmtD(neg)}. <a href="#empresas/caixa">Ver o fluxo de caixa</a>`]);
  if(d.rb&&d.ll<0)A.push(['r',`Em ${monthName(ref)} a empresa teve prejuízo de ${brl(-d.ll)}.`]);
  if(d.pe&&d.rb<d.pe&&ref===thisMonth())A.push(['a',`Faltam ${brl(d.pe-d.rb)} em vendas este mês para cobrir os custos (ponto de equilíbrio).`]);
  if(e.regime==='mei'){const m=meiDe(e);if(m.p>=1)A.push(['r',`O faturamento do ano passou do limite do MEI (${brl(m.lim)}). Fale com um contador: ${m.p<=1.2?'até 20% acima, você paga a diferença e vira microempresa no ano que vem':'mais de 20% acima, o desenquadramento vale desde janeiro'}.`]);
    else if(m.p>=.8)A.push(['a',`O faturamento do ano já está em ${pct(m.p*100)} do limite do MEI.`]);else if(m.proj>m.lim)A.push(['a',`No ritmo atual, a empresa fatura ${brl(m.proj)} no ano, acima do limite do MEI (${brl(m.lim)}).`])}
  if(e.regime==='simples'){const s=simplesDe(e,ref);if(s.fora)A.push(['r','A receita dos últimos 12 meses passou de R$ 4,8 milhões, o limite do Simples.']);else if(e.anexo==='R'&&s.fr!=null&&s.fr<.28)A.push(['a',`Fator R em ${pct(s.fr*100)}: abaixo de 28%, a empresa cai no Anexo V. <a href="#empresas/impostos">Entenda</a>`])}
  const sobre=Object.entries(e.orc||{}).filter(([c,v])=>+v>0&&somaV(doMes(e,ref).filter(l=>l.c===c))>+v);
  if(sobre.length)A.push(['a',`Acima do orçado em ${sobre.map(([c])=>c).join(', ')}. <a href="#empresas/orcamento">Ver orçamento</a>`]);
  const dia=+h.slice(8,10);if(dia>=13&&dia<=20&&e.regime!=='real'&&e.regime!=='presumido')A.push(['a',`O DAS vence dia 20.${e.regime==='mei'?` Este mês: ${brl(dasMEI(e))}.`:''}`]);
  if(!A.length)A.push(['g','Tudo em dia por aqui.']);
  return `<ul class="pj-al">${A.map(([k,t])=>`<li class="${k}">${ic(k==='g'?'ok':'alerta')}<span>${t}</span></li>`).join('')}</ul>`}
const RAPIDO=['Aluguel e condomínio','Contador','Água, luz, internet e telefone','Sistemas e assinaturas','Pró-labore','Salários e encargos','Marketing e anúncios'];
function comecar(e){return `<div class="pj-ttl"><h3>Vamos montar o planejador da empresa</h3><p>Três passos rápidos. Dá para mudar tudo depois.</p></div>
  <div class="pj-ini">
    <div class="box"><span class="n">1</span><h3>Quanto a empresa tem hoje?</h3><p class="note" style="margin:0">Some a conta da empresa e o dinheiro em caixa. É o ponto de partida do fluxo de caixa.</p>
      <label>Saldo hoje<input class="val" id="pjIniSaldo" inputmode="decimal" placeholder="0" value="${e.saldo?esc(fin(e.saldo)):''}"></label></div>
    <div class="box"><span class="n">2</span><h3>Despesas fixas do mês</h3><p class="note" style="margin:0">Valor mensal de cada uma. Elas são lançadas como contas a pagar nos próximos 12 meses.</p>
      <div class="pj-rapido">${RAPIDO.map(c=>`<div class="rw"><span>${esc(c)}</span><input class="val" data-rap="${esc(c)}" inputmode="decimal" placeholder="0"></div>`).join('')}</div>
      <label>Vencem todo dia<input id="pjIniDia" inputmode="numeric" value="10" style="width:6em"></label></div>
    <div class="box"><span class="n">3</span><h3>O que entrou e saiu este mês</h3><p class="note" style="margin:0">Lance as vendas, os serviços e as contas do mês. O que ainda não foi pago fica como conta a pagar ou a receber.</p>
      <div class="pj-btns" style=";gap:8px"><button type="button" class="pj-r" data-pj="novo" data-t="r">${ic('mais')}Receita</button><button type="button" class="pj-d" data-pj="novo" data-t="d">${ic('mais')}Despesa</button></div>
      <p class="note" style="margin:0">Confira também o regime de impostos na aba <a href="#empresas/impostos">Impostos</a>.</p></div>
  </div>
  <div style="display:flex;justify-content:flex-end;margin-top:16px"><button type="button" class="pj-go" data-pj="comecar">Salvar e ver o painel</button></div>`}
function salvarComeco(e){const s=$('#pjIniSaldo');if(s&&s.value.trim()){e.saldo=num(s.value);e.saldoDt=today()}
  const dia=Math.min(28,Math.max(1,parseInt($('#pjIniDia')&&$('#pjIniDia').value)||10));let n=0;
  $$('[data-rap]').forEach(i=>{const v=num(i.value);if(v>0){criar(e,{t:'d',d:i.dataset.rap,c:i.dataset.rap,v,dt:noMes(thisMonth(),dia),pago:false},'mes',12);n++}});
  if(!n&&!(s&&s.value.trim())){PI.aviso('Preencha o saldo ou alguma despesa fixa, ou lance uma receita.');return}
  if(!LS(e).length&&s&&s.value.trim())LS(e).push({id:nid(),t:'r',d:'Saldo inicial registrado',c:'Aporte dos sócios',v:0,dt:today(),pago:true,ini:true});
  salvar();render()}

function lancamentos(e){const L=doMes(e,ref).filter(l=>fil==='todos'||fil==='r'&&l.t==='r'||fil==='d'&&l.t==='d'||fil==='pend'&&!l.pago).sort((a,b)=>a.dt.localeCompare(b.dt)||(a.t===b.t?0:a.t==='r'?-1:1));
  const M=doMes(e,ref),ent=somaV(M.filter(l=>l.t==='r')),sai=somaV(M.filter(l=>l.t==='d'));
  return `<div class="pj-bar">${mesNav()}<div class="seg" role="group" aria-label="Filtrar">${[['todos','Todos'],['r','Receitas'],['d','Despesas'],['pend','Em aberto']].map(([k,n])=>`<button type="button" data-pj="fil" data-f="${k}" class="${fil===k?'on':''}">${n}</button>`).join('')}</div></div>
  <div class="box"><p class="pj-tot"><span>Entradas <b style="color:var(--up)">${esc(brl2(ent))}</b></span><span>Saídas <b style="color:var(--red)">${esc(brl2(sai))}</b></span><span>Saldo do mês <b>${esc(brl2(ent-sai))}</b></span></p>
    ${lista(L.filter(l=>!l.ini),fil==='todos'?'Nenhum lançamento neste mês. Use os botões Receita e Despesa lá em cima.':'Nada aqui com esse filtro.')}</div>
  <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:14px"><p class="note" style="margin:0">Toque num lançamento para editar. O quadrado marca como pago ou recebido.</p><button type="button" class="pj-btn" data-pj="excel">${ic('baixar')}Baixar em Excel para o contador</button></div>`}

function caixa(e){const h=today(),cx=caixaHoje(e),rec=pendentes(e,'r'),pag=pendentes(e,'d');let min=cx,minD=h;
  for(let i=0;i<=90;i++){const d=addDias(h,i),v=caixaAte(e,d,true);if(v<min){min=v;minD=d}}
  const fim=caixaAte(e,addDias(h,90),true),ms=Array.from({length:9},(_,i)=>shiftM(thisMonth(),i-5));
  return `<div class="ihero pj4">
    ${PI.kcard('wal','var(--sun)','Caixa hoje',`<span class="${cx<0?'dn':''}">${esc(brl(cx))}</span>`,`<div class="s">Saldo inicial de ${esc(brl(e.saldo||0))} em ${esc(fmtD(e.saldoDt||h))} · <a href="#empresas/empresa" style="color:var(--on)">alterar</a></div>`,'tot')}
    ${PI.kcard('up','var(--c3)','A receber',esc(brl(somaV(rec))),`<div class="s">${rec.length} ${rec.length===1?'lançamento':'lançamentos'} em aberto</div>`)}
    ${PI.kcard('dn','var(--c8)','A pagar',esc(brl(somaV(pag))),`<div class="s">${pag.length} ${pag.length===1?'conta':'contas'} em aberto</div>`)}
    ${PI.kcard('clock',min<0?'var(--red)':'var(--c1)',min<0?'Caixa fica negativo':'Menor saldo em 90 dias',`<span class="${min<0?'dn':''}">${esc(brl(min))}</span>`,`<div class="s">em ${esc(fmtD(minD))} · em 90 dias: <b>${esc(brl(fim))}</b></div>`)}
  </div>
  <div class="box" style="border:1px solid var(--line);border-radius:18px;margin-bottom:clamp(16px,2.4vw,24px)"><div class="bh"><h3>Saldo previsto · próximos 90 dias</h3></div><div class="evo" id="pjProj"></div>
    <p class="note" style="margin:0">Parte do caixa de hoje e soma o que ainda vai entrar e sair, na data de vencimento. O que está atrasado conta como se fosse hoje.</p></div>
  <div class="grid2"><div class="box"><h3>A receber <small>${esc(brl(somaV(rec)))}</small></h3>${lista(rec,'Nada a receber em aberto.')}</div><div class="box"><h3>A pagar <small>${esc(brl(somaV(pag)))}</small></h3>${lista(pag,'Nenhuma conta em aberto.')}</div></div>
  <div class="pj-ttl"><h3>Mês a mês</h3><p>Entradas e saídas de cada mês (pagas e em aberto) e o caixa no fim dele.</p></div>
  <div class="box pj-scroll"><table class="pj-tab"><thead><tr><th>Mês</th><th>Entradas</th><th>Saídas</th><th>Resultado</th><th>Caixa no fim do mês</th></tr></thead><tbody>
    ${ms.map(m=>{const d=dre(e,m),r=d.ent-d.sai,f=fimMes(m),c=f<h?caixaAte(e,f,false):caixaAte(e,f,true);return `<tr class="${m===thisMonth()?'hl':''}"><td>${esc(monthName(m))}${m>thisMonth()?' <small>previsto</small>':''}</td><td>${esc(brl(d.ent))}</td><td>${esc(brl(d.sai))}</td><td class="${r<0?'pj-neg':'pj-pos'}">${esc(brl(r))}</td><td class="${c<0?'pj-neg':''}"><b>${esc(brl(c))}</b></td></tr>`}).join('')}
  </tbody></table></div>`}
function chartsCaixa(e){const el=$('#pjProj');if(!el)return;const h=today(),pts=Array.from({length:91},(_,i)=>{const d=addDias(h,i);return{l:fmtDM(d),d,v:caixaAte(e,d,true)}}),mn=Math.min(...pts.map(p=>p.v));
  PI.lineChart(el,pts,[{k:'v',col:mn<0?'var(--red)':'var(--c1)',area:true}],{hl:mn<0?{v:0,l:'Zero'}:null,end:true,tip:i=>`<b>${esc(fmtD(pts[i].d))}</b><span>Saldo previsto <em>${esc(brl(pts[i].v))}</em></span>`})}

function resultado(e){const y=ref.slice(0,4),ms=drePer==='mes'?[ref]:drePer==='12'?Array.from({length:12},(_,i)=>shiftM(ref,i-11)):Array.from({length:12},(_,i)=>`${y}-${p2(i+1)}`);
  const d=dre(e,ms),rb=d.rb,p=v=>rb?pct(v/rb*100):'—',per=drePer==='mes'?monthName(ref):drePer==='12'?`${mLbl(ms[0])} a ${mLbl(ms[11])}`:`Ano de ${y}`;
  const ln=(t,v,sx,cls,sg)=>`<tr class="${cls||''}"><td>${t}${sx?`<small>${sx}</small>`:''}</td><td class="${v<0&&cls?'pj-neg':''}">${sg?'− ':''}${esc(brl2(Math.abs(v)))}</td><td>${p(v)}</td></tr>`;
  const n=drePer==='mes'?1:12,ind=[
    ['Margem de contribuição',rb?pct(d.mcp*100):'—','Quanto sobra de cada R$ 100 vendidos depois dos impostos e custos variáveis, para pagar as despesas fixas.'],
    ['Ponto de equilíbrio',d.pe!=null?brl(d.pe/n)+' por mês':'—','O faturamento mensal que só cobre os custos: lucro zero. Abaixo dele, prejuízo.'],
    ['Margem líquida',rb?pct(d.ml*100):'—','O lucro sobre o faturamento.'],
    ['Peso das despesas fixas',rb?pct(d.g.fix/rb*100):'—','Quanto do faturamento vai para as despesas fixas (aluguel, salários, pró-labore...).']];
  return `<div class="pj-bar">${drePer==='mes'?mesNav():`<b>${esc(per)}</b>`}<div class="seg" role="group" aria-label="Período">${[['mes','Mês'],['12','12 meses'],['ano','Ano']].map(([k,t])=>`<button type="button" data-pj="per" data-p="${k}" class="${drePer===k?'on':''}">${t}</button>`).join('')}</div></div>
  <div class="grid2" style="grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)">
  <div class="box pj-scroll"><h3>Demonstrativo de resultado (DRE) <small>${esc(per)}</small></h3><table class="pj-tab"><thead><tr><th></th><th>Valor</th><th>% do faturamento</th></tr></thead><tbody>
    ${ln('Faturamento bruto',rb,'Vendas e serviços','sub')}
    ${ln('Impostos sobre vendas',d.g.imp,'DAS, ISS, ICMS','',1)}
    ${ln('Receita líquida',d.rl,'','sub')}
    ${ln('Custos variáveis',d.g.var,'Mercadorias, comissões, taxas de cartão, frete','',1)}
    ${ln('Margem de contribuição',d.mc,'O que sobra para pagar as despesas fixas','sub')}
    ${ln('Despesas fixas',d.g.fix,'Aluguel, salários, pró-labore, contador, sistemas...','',1)}
    ${ln('Resultado operacional',d.ro,'','sub')}
    ${ln('Receitas financeiras',d.g.rfin,'Rendimentos e juros recebidos')}
    ${ln('Juros e empréstimos',d.g.fin,'','',1)}
    ${ln('Lucro líquido',d.ll,'','fim '+(d.ll<0?'pj-neg':'pj-pos'))}
  </tbody></table>
  <p class="note">Fora do resultado: distribuição de lucros ${esc(brl2(d.g.soc))}, compra de equipamentos ${esc(brl2(d.g.inv))} e aportes ou empréstimos recebidos ${esc(brl2(d.g.rnop))}. Eles mexem no caixa, mas não são receita nem despesa do negócio.</p></div>
  <div style="display:grid;gap:12px;align-content:start">${ind.map(([t,v,x])=>`<div class="ic"><div class="h"><span>${t}</span></div><div class="v" style="font-size:24px">${esc(v)}</div><div class="s">${x}</div></div>`).join('')}</div></div>
  <div class="box" style="border:1px solid var(--line);border-radius:18px;margin-top:clamp(16px,2.4vw,24px)"><div class="bh"><h3>Lucro por mês</h3></div><div class="evo" id="pjLucro"></div></div>`}
function chartsResultado(e){const el=$('#pjLucro');if(!el)return;const ms=Array.from({length:12},(_,i)=>shiftM(ref,i-11)),pts=ms.map(m=>({l:mLbl(m),v:dre(e,m).ll}));
  PI.barChart(el,pts,[{k:'v',col:'var(--c1)'}],{cur:11,tip:i=>`<b>${esc(monthName(ms[i]))}</b><span>Lucro <em>${esc(brl(pts[i].v))}</em></span>`})}

function orcamento(e){const M=doMes(e,ref),fat=fatMes(e,ref),meta=+e.metaFat||0,pm=meta?fat/meta:0,cats=CATS.filter(c=>c[1]==='d');
  const tOrc=cats.reduce((s,c)=>s+(+(e.orc||{})[c[0]]||0),0),tReal=somaV(M.filter(l=>l.t==='d'));
  return `<div class="pj-bar">${mesNav()}<span class="note" style="margin:0">A meta e os limites valem para todos os meses.</span></div>
  <div class="grid2" style="grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);align-items:start">
    <div class="box" style="display:grid;gap:12px;justify-items:center;text-align:center"><h3 style="justify-self:stretch">Meta de faturamento</h3>
      ${PI.ringSVG(pm,pm>=1?'var(--up)':'var(--c3)',{sz:150,a:meta?pct(pm*100):'—',b:'da meta'})}
      <p style="margin:0">Faturou <b>${esc(brl(fat))}</b>${meta?` de ${esc(brl(meta))}`:''}</p>
      <label style="justify-self:stretch;text-align:left">Meta por mês<input class="val" id="pjMeta" inputmode="decimal" placeholder="0" value="${meta?esc(fin(meta)):''}"></label>
      ${(()=>{const d=dre(e,ref);return d.pe?`<p class="note" style="margin:0">Para não ter prejuízo, a empresa precisa vender pelo menos ${esc(brl(d.pe))} por mês (ponto de equilíbrio deste mês).</p>`:''})()}</div>
    <div class="box"><h3>Teto de despesas <small>${esc(brl(tReal))}${tOrc?' de '+esc(brl(tOrc)):''}</small></h3>
      <div class="pj-orc">${cats.map(([c,,g])=>{const lim=+(e.orc||{})[c]||0,real=somaV(M.filter(l=>l.c===c)),pp=lim?real/lim:0,cor=lim&&real>lim?'var(--red)':GR[g][1];
        if(!lim&&!real&&!['fix','var','imp'].includes(g))return '';
        return `<div class="pj-o"><span class="nm">${esc(c)}<small>${esc(GR[g][0])}</small></span><input class="val" data-orc="${esc(c)}" inputmode="decimal" placeholder="Sem teto" value="${lim?esc(fin(lim)):''}" aria-label="Teto para ${esc(c)}">
          <span class="br"><span><b>${esc(brl(real))}</b>${lim?` de ${esc(brl(lim))}`:''}${lim&&real>lim?` · <b style="color:var(--red)">${esc(brl(real-lim))} acima</b>`:''}</span>${lim?`<span class="mt"><i style="width:${Math.min(100,pp*100)}%;background:${cor}"></i></span>`:''}</span></div>`}).join('')}</div></div>
  </div>`}

function impostos(e){const r=e.regime||'simples';let body='';
  if(r==='mei'){const m=meiDe(e),das=dasMEI(e),ano=today().slice(0,4);
    body=`<div class="ihero pj4">
      ${PI.kcard('pct','var(--sun)','DAS do MEI',esc(brl2(das)),`<div class="s">Todo mês, até o dia 20 · valor de ${MEI.ano}</div>`,'tot')}
      ${PI.kcard('up',m.p>=.8?'var(--red)':'var(--c3)','Faturamento em '+ano,esc(brl(m.fat)),`<div class="s">Limite: <b>${esc(brl(m.lim))}</b>${m.lim<MEI.lim?' (proporcional aos meses abertos)':''}</div><div class="meter"><i style="width:${Math.min(100,m.p*100)}%;background:${m.p>=.8?'var(--red)':'var(--c3)'}"></i></div>`)}
      ${PI.kcard('target','var(--c7)','Ainda cabe no ano',esc(brl(Math.max(0,m.lim-m.fat))),`<div class="s">${esc(pct(m.p*100))} do limite usado</div>`)}
      ${PI.kcard('up',m.proj>m.lim?'var(--red)':'var(--c1)','Projeção para o ano',esc(brl(m.proj)),`<div class="s">No ritmo dos últimos ${m.dec} ${m.dec===1?'mês':'meses'}</div>`)}
    </div>
    <div class="box"><h3>Como funciona o MEI</h3><ul style="margin:0;padding-left:1.2em;display:grid;gap:6px;color:var(--mut)">
      <li>O DAS é fixo: 5% do salário mínimo (INSS) mais R$ 1 de ICMS para comércio e indústria e R$ 5 de ISS para serviços. Em ${MEI.ano}, ${esc(brl2(MEI.sm*.05+1))}, ${esc(brl2(MEI.sm*.05+5))} ou ${esc(brl2(MEI.sm*.05+6))}.</li>
      <li>O limite é de ${esc(brl(MEI.lim))} por ano (${esc(brl(MEI.mes))} por mês no ano em que a empresa abriu).</li>
      <li>Passou até 20% do limite: paga a diferença no DAS e vira microempresa no ano seguinte. Passou mais de 20%: o desenquadramento vale desde janeiro, com imposto retroativo.</li>
      <li>Há propostas no Congresso para subir o teto, mas enquanto não forem aprovadas vale ${esc(brl(MEI.lim))}.</li></ul>
      <div class="pj-btns" style=";margin-top:14px"><button type="button" class="pri" data-pj="das-mei">Lançar o DAS até dezembro como contas a pagar</button></div></div>`}
  else if(r==='simples'){const s=simplesDe(e,ref),im=impostoMes(e,ref);
    body=`<div class="pj-bar">${mesNav()}</div><div class="ihero pj4">
      ${PI.kcard('pct','var(--sun)','DAS estimado de '+mLbl(ref),esc(brl2(im.v)),`<div class="s">Vence dia 20 de ${esc(monthName(shiftM(ref,1)))}</div>`,'tot')}
      ${PI.kcard('target','var(--c7)','Alíquota efetiva',s.ef!=null?esc(pct(s.ef*100)):'—',`<div class="s">${s.fora?'Acima do limite do Simples':`Faixa ${s.fx+1} do ${esc(SIMPLES[s.a].n.split(' · ')[0])} · nominal ${esc(pct(s.nom))}`}</div>`)}
      ${PI.kcard('up','var(--c3)','Receita dos últimos 12 meses',esc(brl(s.rbt)),`<div class="s">${s.n<12?`Média de ${s.n||1} ${s.n===1||!s.n?'mês':'meses'} × 12 (empresa nova ou meses sem dados)`:'RBT12, a base da alíquota'}</div>`)}
      ${PI.kcard('pie',e.anexo==='R'&&s.fr!=null&&s.fr<.28?'var(--red)':'var(--up)','Fator R',s.fr!=null?esc(pct(s.fr*100)):'—',`<div class="s">Folha ÷ receita em 12 meses. ${e.anexo==='R'?(s.fr!=null&&s.fr>=.28?'28% ou mais: Anexo III':'Abaixo de 28%: Anexo V'):'Só muda o anexo de algumas atividades'}</div>`)}
    </div>
    <div class="grid2"><div class="box pj-scroll"><h3>${esc(SIMPLES[s.a].n)}</h3><table class="pj-tab"><thead><tr><th>Receita em 12 meses até</th><th>Alíquota</th><th>Deduzir</th></tr></thead><tbody>
      ${s.T.f.map((f,i)=>`<tr class="${i===s.fx?'hl':''}"><td>${esc(brl(f[0]))}</td><td>${esc(pct(f[1]))}</td><td>${esc(brl(f[2]))}</td></tr>`).join('')}</tbody></table>
      <p class="note">Alíquota efetiva = (receita de 12 meses × alíquota − parcela a deduzir) ÷ receita de 12 meses. O DAS do mês é o faturamento do mês vezes essa alíquota.</p></div>
      <div class="box"><h3>Fator R</h3><p style="color:var(--mut);margin:0">Para muitos serviços (consultoria, tecnologia, engenharia, saúde...), se a folha de pagamento dos últimos 12 meses, contando o pró-labore, for 28% ou mais da receita, a empresa paga pelo Anexo III, mais barato. Abaixo disso, pelo Anexo V. Por isso, ajustar o pró-labore pode baixar o imposto. Confira com o contador se a sua atividade tem Fator R e escolha "Anexo III ou V, pelo Fator R" no regime abaixo.</p>
        <div class="pj-btns" style=";margin-top:14px"><button type="button" class="pri" data-pj="das-simples">Lançar o DAS de ${esc(mLbl(ref))} como conta a pagar</button></div></div></div>`}
  else{const im=impostoMes(e,ref);
    body=`<div class="pj-bar">${mesNav()}</div><div class="ihero pj4">
      ${PI.kcard('pct','var(--sun)','Impostos estimados de '+mLbl(ref),esc(brl2(im.v)),`<div class="s">${esc(pct(+e.aliq||0))} do faturamento de ${esc(brl(fatMes(e,ref)))}</div>`,'tot')}</div>
    <div class="box"><h3>${esc(REGIMES[r])}</h3><p style="color:var(--mut);margin:0">${r==='presumido'?'No Lucro Presumido, PIS, Cofins, IRPJ e CSLL somam cerca de 11,33% do faturamento para serviços e 5,93% para comércio, mais o ISS (2% a 5%) ou o ICMS, que depende do estado. Acima de R$ 20 mil de lucro presumido por mês, há 10% a mais de IRPJ sobre o excedente.':'No Lucro Real, o IRPJ e a CSLL dependem do lucro de verdade, e o PIS e a Cofins somam até 9,25% com créditos. A conta varia muito de empresa para empresa.'} Peça ao contador a alíquota média da sua empresa e coloque abaixo, para o planejador estimar os impostos de cada mês.</p></div>`}
  const ms=Array.from({length:12},(_,i)=>shiftM(thisMonth(),i-12));
  return `${body}
  <div class="pj-ttl"><h3>Regime de impostos</h3><p>Veio do CNPJ. Mude se o contador disser outra coisa.</p></div>
  <div class="box" id="pjReg">${regimeCampos('pjR',e)}<div style="margin-top:12px"><button type="button" class="pri" data-pj="regime">Salvar regime</button></div></div>
  <div class="pj-ttl"><h3>Calendário</h3><p>Datas mais comuns. Seu contador confirma as da sua empresa.</p></div>
  <ul class="pj-cal">${calendario(e).map(([d,t,x])=>`<li><b>${d}</b><span>${t}${x?`<small>${x}</small>`:''}</span></li>`).join('')}</ul>
  ${r!=='mei'?`<details class="box" style="margin-top:18px"><summary style="font-weight:700;cursor:pointer">Faturamento e folha antes de usar o Peregrino</summary>
    <p class="note">Para calcular a alíquota do Simples e o Fator R, o planejador usa os 12 meses anteriores. Meses que já têm lançamentos usam os lançamentos; para os outros, informe aqui.</p>
    <div class="pj-scroll"><table class="pj-tab"><thead><tr><th>Mês</th><th>Faturamento</th><th>Folha e pró-labore</th></tr></thead><tbody>
    ${ms.map(m=>{const tem=doMes(e,m).some(l=>grp(l)==='rop');return `<tr><td>${esc(monthName(m))}</td><td>${tem?esc(brl(fatMes(e,m)))+'<small>dos lançamentos</small>':`<input class="val" data-fant="${m}" inputmode="decimal" placeholder="0" value="${(e.fatAnt||{})[m]?esc(fin(e.fatAnt[m])):''}" style="max-width:9em">`}</td><td><input class="val" data-folant="${m}" inputmode="decimal" placeholder="0" value="${(e.folhaAnt||{})[m]?esc(fin(e.folhaAnt[m])):''}" style="max-width:9em"></td></tr>`}).join('')}
    </tbody></table></div></details>`:''}
  <p class="pj-info">${ic('alerta')} Estimativas para planejamento, com as regras de ${MEI.ano}. A apuração oficial é feita pelo contador ou no Portal do Simples Nacional. Em 2026 a reforma tributária está em fase de teste (CBS e IBS só aparecem na nota, sem cobrança), e o MEI e o Simples continuam pagando pelo DAS.</p>`}
function calendario(e){const r=e.regime,L=[];
  if(r==='mei'||r==='simples')L.push(['Dia 20','DAS do mês anterior','Pelo Portal do Simples Nacional ou pelo app MEI.']);
  if(r==='presumido'||r==='real')L.push(['Dia 20','DARF de PIS e Cofins',''],['Trimestral','IRPJ e CSLL','Até o último dia útil do mês seguinte ao trimestre (no Presumido).']);
  L.push(['Dia 20','INSS e FGTS de quem tem funcionário ou pró-labore','DCTFWeb e FGTS Digital.']);
  if(r==='mei')L.push(['31 de maio','DASN-SIMEI','Declaração anual do MEI, com o faturamento do ano anterior.']);
  if(r==='simples')L.push(['31 de março','DEFIS','Declaração anual do Simples Nacional.']);
  L.push(['Todo mês','Separar o pró-labore','Transfira para a sua conta pessoal só o pró-labore e a distribuição de lucros, e lance no Peregrino PF como receita.']);
  return L}
function lancarDas(e,tipo){const ini=tipo==='mei'?thisMonth():ref,fimA=ini.slice(0,4)+'-12';let n=0;
  for(let m=ini;m<=(tipo==='mei'?fimA:ini);m=shiftM(m,1)){const chave='das-'+m,v=tipo==='mei'?dasMEI(e):impostoMes(e,m).v,venc=noMes(shiftM(m,tipo==='mei'?0:1),20);
    if(!v)continue;const ja=LS(e).find(l=>l.auto===chave);
    if(ja){if(!ja.pago){ja.v=Math.round(v*100)/100;ja.dt=venc}}else{LS(e).push({id:nid(),t:'d',d:tipo==='mei'?`DAS MEI ${mLbl(m)}`:`DAS ${mLbl(m)}`,c:'Impostos sobre vendas (DAS, ISS, ICMS)',v:Math.round(v*100)/100,dt:venc,pago:false,auto:chave});n++}}
  salvar();PI.aviso(n?(n===1?'DAS lançado como conta a pagar.':`${n} DAS lançados como contas a pagar.`):'O DAS já estava lançado. O valor foi atualizado.');render()}

function empresaAba(e){const S=ST();
  return `<div class="grid2" style="align-items:start">
    <div class="box"><h3>Dados do CNPJ</h3><div class="pj-dados" style="background:var(--bg)">
      <div class="w"><span>Razão social</span><b translate="no">${esc(e.razao||'—')}</b></div><div><span>CNPJ</span><b>${esc(fmtCNPJ(e.cnpj))}</b></div><div><span>Porte</span><b>${esc(titulo(e.porte||'—'))}</b></div>
      <div class="w"><span>Atividade principal</span><b>${esc(e.cnaeD||'—')}</b></div><div><span>Cidade</span><b>${esc(e.mun||'—')}${e.uf?' / '+esc(e.uf):''}</b></div><div><span>Aberta em</span><b>${esc(fmtD(e.abertura)||'—')}</b></div>
      <div><span>Situação</span><b>${esc(titulo(e.situacao||'—'))}</b></div><div><span>Regime</span><b>${esc(REGIMES[e.regime]||'—')}</b></div></div>
      <label style="margin-top:12px">Nome que aparece no planejador<input id="pjNome" value="${esc(nomeEmp(e))}" translate="no"></label>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="pri" data-pj="salva-nome">Salvar nome</button><button type="button" data-pj="atualiza">Atualizar dados da Receita</button></div><p class="note" id="pjAtuMsg" role="status"></p></div>
    <div style="display:grid;gap:16px">
      <div class="box"><h3>Saldo inicial do caixa</h3><p class="note" style="margin:0 0 10px">Quanto a empresa tinha em conta e em caixa numa data. Pagamentos e recebimentos marcados depois dela mexem no caixa.</p>
        <div class="pj-form"><label>Saldo<input class="val" id="pjSaldo" inputmode="decimal" value="${esc(fin(e.saldo||0))}"></label><label>Em<input type="date" id="pjSaldoDt" value="${esc(e.saldoDt||today())}"></label></div>
        <button type="button" class="pri" data-pj="salva-saldo" style="margin-top:10px">Salvar saldo</button></div>
      <div class="box"><h3>Suas empresas</h3><div class="pj-emps">${S.lista.map(x=>`<div class="pj-emp${x.id===e.id?' on':''}"><div><b translate="no">${esc(nomeEmp(x))}</b><small>${esc(fmtCNPJ(x.cnpj))} · ${esc(REGIMES[x.regime]||'')}</small></div>${x.id===e.id?'<small>Aberta</small>':`<button type="button" data-pj="abrir" data-id="${esc(x.id)}">Abrir</button>`}</div>`).join('')}</div>
        <a href="#empresas/nova" style="display:inline-block;margin-top:12px;font-weight:700">+ Cadastrar outra empresa</a></div>
      <div class="box" id="pjPlano"><h3>Seu plano do Peregrino Empresas</h3>${planoHTML()}</div>
      <div class="box"><h3>Excluir empresa</h3><p class="note" style="margin:0 0 10px">Apaga esta empresa e todos os lançamentos dela. O seu planejamento pessoal não muda.</p><button type="button" class="dng" data-pj="excluir">Excluir ${esc(nomeEmp(e))}</button></div>
    </div></div>`}

function bloqueio(e){return `<div class="pj-blq"><span class="pj-kick" style="color:var(--pine2)">${ic('emp')}Peregrino Empresas</span><h2>O seu teste grátis acabou</h2>
  <p style="color:var(--mut)">Os dados de <b translate="no">${esc(nomeEmp(e))}</b> continuam guardados e voltam assim que você assinar. Enquanto isso, o seu planejamento pessoal segue normal.</p>
  <div class="pj-preco">${assinarHTML(true)}</div>
  <a href="#inicio">Voltar para o Peregrino PF</a></div>`}

/* ---------- janela de lançamento ---------- */
function dialogo(){let d=$('#pjDlg');if(d)return d;
  document.body.insertAdjacentHTML('beforeend',`<dialog id="pjDlg" aria-labelledby="pjDlgT"><form method="dialog" id="pjDlgF" novalidate>
    <h3 id="pjDlgT">Novo lançamento</h3>
    <div class="tp" role="group" aria-label="Tipo"><button type="button" data-t="r">Receita</button><button type="button" data-t="d">Despesa</button></div>
    <div class="g2"><label>Valor<input class="val" id="pjV" inputmode="decimal" placeholder="0,00" required></label><label id="pjDtL">Data<input type="date" id="pjDt" required></label></div>
    <label>Descrição<input id="pjDs" placeholder="Ex.: venda balcão, nota 123, aluguel" translate="no"></label>
    <label>Categoria<select id="pjC"></select></label>
    <label id="pjQL">Cliente<input id="pjQ" placeholder="Opcional" translate="no"></label>
    <label class="ck"><input type="checkbox" id="pjPg"><span id="pjPgT">Já recebido</span></label>
    <div class="g2" id="pjRepBox"><label>Repetir<select id="pjRep"><option value="">Não repete</option><option value="mes">Todo mês</option><option value="parc">Parcelado</option></select></label><label id="pjNL" hidden><span id="pjNT">Por quantos meses</span><input id="pjN" inputmode="numeric" value="12"></label></div>
    <p class="note" id="pjDlgMsg" role="status" style="margin:0"></p>
    <div class="act"><button type="button" class="dng" id="pjDel" hidden>Excluir</button><span class="sp"></span><button value="no" type="button" id="pjCancel">Cancelar</button><button type="submit" class="pri" id="pjOk">Salvar</button></div>
  </form></dialog>`);
  d=$('#pjDlg');const f=$('#pjDlgF');
  d.querySelector('.tp').addEventListener('click',ev=>{const b=ev.target.closest('[data-t]');if(b)tipoDlg(b.dataset.t)});
  $('#pjRep').addEventListener('change',()=>{const v=$('#pjRep').value;$('#pjNL').hidden=!v;$('#pjNT').textContent=v==='parc'?'Em quantas parcelas':'Por quantos meses';if(v==='parc'&&$('#pjN').value==='12')$('#pjN').value='3';if(v==='mes'&&$('#pjN').value==='3')$('#pjN').value='12'});
  $('#pjCancel').onclick=()=>d.close();
  $('#pjV').addEventListener('blur',()=>{const v=num($('#pjV').value);if(v)$('#pjV').value=fin(v)});
  f.addEventListener('submit',ev=>{ev.preventDefault();salvaDlg()});
  $('#pjDel').onclick=()=>excluiDlg();
  return d}
let dlgT='r',dlgId=null,delConf=0;
function tipoDlg(t){dlgT=t;$$('#pjDlg .tp button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));
  const cur=$('#pjC').value;$('#pjC').innerHTML=(t==='r'?GRUPOS_R:GRUPOS_D).map(g=>`<optgroup label="${esc(GR[g][0])}">${CATS.filter(c=>c[2]===g).map(c=>`<option>${esc(c[0])}</option>`).join('')}</optgroup>`).join('');
  if(CATS.some(c=>c[0]===cur&&c[1]===t))$('#pjC').value=cur;
  $('#pjPgT').textContent=t==='r'?'Já recebido':'Já pago';$('#pjQL').firstChild.textContent=t==='r'?'Cliente':'Fornecedor'}
function abreDlg(t,l){const d=dialogo();dlgId=l?l.id:null;delConf=0;$('#pjDlgMsg').textContent='';
  $('#pjDlgT').textContent=l?'Editar lançamento':t==='r'?'Nova receita':'Nova despesa';tipoDlg(l?l.t:t);
  $('#pjV').value=l?fin(l.v):'';$('#pjDt').value=l?l.dt:(ref===thisMonth()?today():noMes(ref,1));$('#pjDs').value=l?(l.d||''):'';$('#pjQ').value=l?(l.quem||''):'';
  $('#pjC').value=l?l.c:(t==='r'?'Venda de produtos':'Outras despesas');$('#pjPg').checked=l?!!l.pago:true;
  $('#pjRepBox').hidden=!!l;$('#pjRep').value='';$('#pjNL').hidden=true;$('#pjN').value='12';
  $('#pjDel').hidden=!l;$('#pjDel').textContent=l&&l.rep?'Excluir...':'Excluir';
  if(!d.open)d.showModal();setTimeout(()=>$('#pjV').focus(),30)}
/* Cria um lançamento; 'mes' repete n meses (mesmo valor), 'parc' divide o valor em n parcelas. Só o primeiro pode vir pago. */
function criar(e,o,rep,n){n=Math.max(1,Math.min(120,n|0||1));if(!rep||n===1){LS(e).push({id:nid(),...o});return}
  const g=nid(),c=Math.round(o.v*100),q=Math.floor(c/n),resto=c%n,dia=+o.dt.slice(8,10);
  for(let i=0;i<n;i++){const m=shiftM(o.dt.slice(0,7),i),v=rep==='parc'?(q+(i<resto?1:0))/100:o.v;
    LS(e).push({id:nid(),...o,v,dt:noMes(m,dia),pago:i===0?o.pago:false,d:rep==='parc'?`${o.d||o.c} (${i+1}/${n})`:o.d,rep:{g,i:i+1,n,k:rep}})}}
function salvaDlg(){const e=EMP();if(!e)return;const v=num($('#pjV').value),dt=$('#pjDt').value,msg=$('#pjDlgMsg');
  if(!(v>0)){msg.textContent='Digite o valor.';$('#pjV').focus();return}if(!/^\d{4}-\d{2}-\d{2}$/.test(dt)){msg.textContent='Escolha a data.';return}
  const o={t:dlgT,v:Math.round(v*100)/100,dt,d:$('#pjDs').value.trim(),c:$('#pjC').value,quem:$('#pjQ').value.trim(),pago:$('#pjPg').checked};
  if(dlgId){const l=LS(e).find(x=>x.id===dlgId);if(l)Object.assign(l,o)}else criar(e,o,$('#pjRep').value,parseInt($('#pjN').value));
  if(!dlgId&&dt.slice(0,7)!==ref)ref=dt.slice(0,7);
  salvar();$('#pjDlg').close();render()}
function excluiDlg(){const e=EMP(),l=e&&LS(e).find(x=>x.id===dlgId);if(!l)return;
  if(l.rep&&!delConf){delConf=1;$('#pjDlgMsg').innerHTML=`Este lançamento faz parte de uma série. <button type="button" class="dng" id="pjDel1" style="min-height:34px">Só este</button> <button type="button" class="dng" id="pjDelN" style="min-height:34px">Este e os próximos</button>`;
    $('#pjDel1').onclick=()=>{delConf=2;excluiDlg()};$('#pjDelN').onclick=()=>{delConf=3;excluiDlg()};return}
  PI.snapshotUndo('Lançamento excluído.');
  e.lanc=LS(e).filter(x=>!(x.id===l.id||(delConf===3&&x.rep&&l.rep&&x.rep.g===l.rep.g&&x.rep.i>=l.rep.i)));PI.touched();$('#pjDlg').close();render()}

/* ---------- Excel ---------- */
async function excel(e){try{await PI.load('vendor/xlsx.full.min.js')}catch(x){PI.aviso('Não foi possível gerar o arquivo. Tente de novo.');return}
  const rows=LS(e).filter(l=>!l.ini).slice().sort((a,b)=>a.dt.localeCompare(b.dt)).map(l=>({Data:fmtD(l.dt),Tipo:l.t==='r'?'Receita':'Despesa',Descrição:l.d||'',Categoria:l.c,Grupo:GR[grp(l)][0],'Cliente ou fornecedor':l.quem||'',Valor:(l.t==='r'?1:-1)*(+l.v||0),Situação:l.pago?(l.t==='r'?'Recebido':'Pago'):(l.t==='r'?'A receber':'A pagar')}));
  const ms=[...new Set(LS(e).map(l=>l.dt.slice(0,7)))].sort(),dr=ms.map(m=>{const d=dre(e,m);return{Mês:monthName(m),'Faturamento bruto':d.rb,'Impostos':d.g.imp,'Custos variáveis':d.g.var,'Margem de contribuição':d.mc,'Despesas fixas':d.g.fix,'Resultado financeiro':d.g.rfin-d.g.fin,'Lucro líquido':d.ll}});
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),'Lançamentos');XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(dr),'DRE por mês');
  XLSX.writeFile(wb,`Peregrino Empresas - ${nomeEmp(e).replace(/[\\/:*?"<>|]/g,'')} - ${today()}.xlsx`)}

/* ---------- desenhar ---------- */
function render(){const root=$('#pj');if(!root)return;cabecalho();
  const sub=location.hash.slice(1).split('/')[1]||'',e=EMP(),u=PI.user;chartsFn=null;
  if(!e||sub==='nova'||!u){document.body.classList.remove('pj');root.classList.remove('band','pj-app');root.innerHTML=apresentacao();
    if(sub==='nova'||sub==='cadastro'){const c=$('#pjCadBand');if(c)setTimeout(()=>c.scrollIntoView({block:'start'}),30)}
    const i=$('#pjCnpj');if(i)i.addEventListener('input',()=>{const c=soDig(i.value).slice(0,14);let f=c;if(c.length>2)f=c.slice(0,2)+'.'+c.slice(2);if(c.length>5)f=f.slice(0,6)+'.'+c.slice(5);if(c.length>8)f=f.slice(0,10)+'/'+c.slice(8);if(c.length>12)f=f.slice(0,15)+'-'+c.slice(12);i.value=f});
    return}
  carregaAss();
  const tab=TABS.some(t=>t[0]===sub)?sub:'painel';document.body.classList.add('pj');
  $$('.pj-nav a').forEach(a=>{if(a.dataset.pjt===tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  const cur=$('.pj-nav a[aria-current]');if(cur)cur.scrollIntoView({block:'nearest',inline:'center'});
  document.title=`${TABS.find(t=>t[0]===tab)[1]} · ${nomeEmp(e)} · Peregrino Empresas`;
  root.classList.add('band','pj-app');
  if(!acesso()){root.innerHTML=`<div class="wrap">${bloqueio(e)}</div>`;return}
  const F={painel,lancamentos,caixa,resultado,orcamento,impostos,empresa:empresaAba}[tab];
  root.innerHTML=`<div class="wrap">${cabEmpresa(e,tab)}${F(e)}</div>`;
  chartsFn={painel:chartsPainel,caixa:chartsCaixa,resultado:chartsResultado}[tab]||null;
  if(tab==='impostos')regimeLiga('pjR',$('#pjReg'));
  charts()}
function charts(){const e=EMP(),f=chartsFn;if(f&&e)requestAnimationFrame(()=>{if(chartsFn===f)f(e)})}

/* ---------- cliques e campos ---------- */
document.addEventListener('click',async ev=>{const root=$('#pj');const b=ev.target.closest('[data-pj]');
  if(!b){const row=ev.target.closest('#pj .pj-l');if(row&&!ev.target.closest('a')){const e=EMP(),l=e&&LS(e).find(x=>x.id===row.dataset.id);if(l)abreDlg(l.t,l)}return}
  if(!root||(!root.contains(b)&&!b.closest('#pjDlg')))return;
  const a=b.dataset.pj,e=EMP();
  if(a==='ir-cad'){const c=$('#pjCadBand');if(c)c.scrollIntoView({behavior:'smooth',block:'start'});setTimeout(()=>{const i=$('#pjCnpj');if(i)i.focus({preventScroll:true})},500)}
  else if(a==='ir-como')$('#pjComo').scrollIntoView({behavior:'smooth',block:'start'});
  else if(a==='login'){try{localStorage.setItem('pi-emp-ir','1');localStorage.removeItem('pi-anon');sessionStorage.setItem('pi-ir',b.dataset.m)}catch(x){}location.hash='#empresas/cadastro';location.reload()}
  else if(a==='cadastrar')cadastrar();
  else if(a==='abrir'){ev.preventDefault();ST().atual=b.dataset.id;salvar();ref=thisMonth();location.hash='#empresas/painel';render()}
  else if(!e)return;
  else if(a==='novo')abreDlg(b.dataset.t);
  else if(a==='pago'){ev.stopPropagation();const row=b.closest('.pj-l'),l=LS(e).find(x=>x.id===row.dataset.id);if(!l)return;l.pago=!l.pago;if(l.pago&&l.dt>today()&&ref===thisMonth())l.dt=today();salvar();render()}
  else if(a==='mes'){ref=shiftM(ref,+b.dataset.n);render()}
  else if(a==='fil'){fil=b.dataset.f;render()}
  else if(a==='per'){drePer=b.dataset.p;render()}
  else if(a==='comecar')salvarComeco(e);
  else if(a==='excel')excel(e);
  else if(a==='das-mei')lancarDas(e,'mei');
  else if(a==='das-simples')lancarDas(e,'simples');
  else if(a==='regime'){regimeLe('pjR',$('#pjReg'),e);salvar();PI.aviso('Regime salvo.');render()}
  else if(a==='salva-nome'){const v=$('#pjNome').value.trim();if(v){e.fantasia=v;salvar();PI.aviso('Nome salvo.');render()}}
  else if(a==='salva-saldo'){e.saldo=num($('#pjSaldo').value);e.saldoDt=$('#pjSaldoDt').value||today();salvar();PI.aviso('Saldo salvo.');render()}
  else if(a==='atualiza'){const m=$('#pjAtuMsg');m.textContent='Buscando na Receita Federal...';const d=await buscaCNPJ(e.cnpj);
    if(!d||d.nao){m.textContent='Não deu para buscar agora. Tente de novo mais tarde.';return}
    Object.assign(e,{razao:titulo(d.razao||e.razao),cnae:d.cnae||e.cnae,cnaeD:d.cnaeD||e.cnaeD,uf:d.uf||e.uf,mun:titulo(d.mun||e.mun),abertura:d.abertura||e.abertura,porte:d.porte||e.porte,situacao:d.situacao||e.situacao});
    if(!e.fantasia&&d.fantasia)e.fantasia=titulo(d.fantasia);salvar();render();const m2=$('#pjAtuMsg');if(m2)m2.textContent='Dados atualizados.'}
  else if(a==='excluir'){if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Toque de novo para confirmar';return}
    PI.snapshotUndo('Empresa excluída.');const S=ST();S.lista=S.lista.filter(x=>x.id!==e.id);S.atual=S.lista[0]?S.lista[0].id:null;PI.touched();location.hash=S.lista.length?'#empresas/painel':'#empresas';render()}
  else if(a==='per-ass'){perAss=b.dataset.p;const box=b.closest('.pj-ass'),esc_=box.classList.contains('esc'),em=$('#pjMpEmail').value;box.outerHTML=assinarHTML(esc_);$('#pjMpEmail').value=em}
  else if(a==='assinar'){const m=$('#pjAssMsg'),em=$('#pjMpEmail').value.trim();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){m.textContent='Digite um e-mail válido.';$('#pjMpEmail').focus();return}
    if(SIM){m.textContent='Simulação: o pagamento não é aberto.';return}
    b.disabled=true;m.textContent='Abrindo o Mercado Pago...';
    try{const j=await PI.chamarAssinatura({acao:'assinar',produto:'empresas',periodo:perAss,email:em});if(!j.link)throw 0;try{PI.gcEvento('empresas/assinatura-iniciada-'+perAss)}catch(x){}location.href=j.link}
    catch(x){b.disabled=false;if(x&&x.message==='Você já assina este plano.'){m.textContent='Você já assina este plano. Atualizando...';await PI.chamarAssinatura({acao:'conferir',produto:'empresas'}).catch(()=>{});carregaAss(true);return}
      m.textContent='Não deu para abrir o pagamento agora. Tente de novo em instantes.'}}
  else if(a==='cancelar-ass'){const m=$('#pjCancMsg');if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='Toque de novo para confirmar';return}
    b.disabled=true;m.textContent='Cancelando...';
    try{const j=await PI.chamarAssinatura({acao:'cancelar',produto:'empresas'});await carregaAss(true);const m2=$('#pjCancMsg');
      if(m2)m2.textContent=j&&j.devolvido?`Assinatura cancelada. Como foi em até 7 dias, devolvemos ${brl2(j.devolvido.valor)}. Não haverá novas cobranças.`:'Assinatura cancelada. Não haverá novas cobranças.'}
    catch(x){b.disabled=false;m.textContent='Não deu para cancelar agora. Tente de novo em instantes.'}}
});
document.addEventListener('keydown',ev=>{if(ev.key!=='Enter'&&ev.key!==' ')return;const row=ev.target.closest&&ev.target.closest('#pj .pj-l');if(row&&ev.target===row){ev.preventDefault();const e=EMP(),l=e&&LS(e).find(x=>x.id===row.dataset.id);if(l)abreDlg(l.t,l)}});
document.addEventListener('submit',ev=>{if(ev.target.id==='pjCadF'){ev.preventDefault();buscar()}});
document.addEventListener('change',ev=>{const t=ev.target,e=EMP();if(!e||!t.closest||!t.closest('#pj'))return;
  if(t.id==='pjTroca'){ST().atual=t.value;salvar();ref=thisMonth();render();return}
  if(t.id==='pjMeta'){e.metaFat=num(t.value);salvar();render();return}
  if(t.dataset.orc){e.orc=e.orc||{};const v=num(t.value);if(v>0)e.orc[t.dataset.orc]=v;else delete e.orc[t.dataset.orc];salvar();render();return}
  if(t.dataset.fant){e.fatAnt=e.fatAnt||{};const v=num(t.value);if(v>0)e.fatAnt[t.dataset.fant]=v;else delete e.fatAnt[t.dataset.fant];salvar();t.value=v?fin(v):'';return}
  if(t.dataset.folant){e.folhaAnt=e.folhaAnt||{};const v=num(t.value);if(v>0)e.folhaAnt[t.dataset.folant]=v;else delete e.folhaAnt[t.dataset.folant];salvar();t.value=v?fin(v):'';return}});

/* ---------- Planos: um cartão do Peregrino Empresas ---------- */
{const pl=document.querySelector('[data-page=planos] .planos');if(pl){
  const st=document.createElement('style');st.textContent=`
.pl-emp{position:relative;color:#fff;background:linear-gradient(120deg,#1b74d1,#0d4f9e 45%,#082f66);border:2px solid #6db7ff;border-radius:20px;margin-top:clamp(14px,2.4vw,28px);padding:clamp(20px,2.8vw,34px);display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:20px clamp(20px,4vw,56px);align-items:center}
.pl-emp>svg{position:absolute;right:-10px;bottom:-26px;width:300px;height:auto;z-index:-1;fill:#fff;opacity:.09}
.pl-emp .pj-kick svg{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.pl-emp h3{font-size:clamp(24px,2.6vw,32px);margin:6px 0 8px}.pl-emp p{color:#dcecff;max-width:56ch}
.pl-emp ul{list-style:none;margin:16px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:8px}.pl-emp li{display:flex;align-items:center;gap:7px;background:rgba(255,255,255,.14);border-radius:99px;padding:6px 13px;font-size:15px;font-weight:600}
.pl-emp li svg{width:17px;height:17px;flex:none;fill:none;stroke:#ffd166;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.pl-emp .vv{display:grid;gap:8px;justify-items:start}.pl-emp .vv b{font-size:clamp(30px,3.4vw,40px);font-weight:800;line-height:1.1}.pl-emp .vv b small{font-size:16px;font-weight:600}.pl-emp .vv span:not(.selo){color:#dcecff;font-size:15px}
.pl-emp .btn-plus{min-height:52px;font-size:17px;margin-top:6px;box-shadow:0 6px 18px rgba(0,0,0,.25)}.pl-emp .btn-plus:hover{filter:brightness(1.07)}
@media(max-width:820px){.pl-emp{grid-template-columns:minmax(0,1fr)}}`;document.head.appendChild(st);
  pl.insertAdjacentHTML('afterend',`<div class="pl-emp" id="plEmp">
  <svg viewBox="0 0 300 190" aria-hidden="true"><path d="M20 190V92h52v98ZM88 190V30h76v160h-24v-34h-28v34ZM180 190V70h50v120ZM246 190v-76h40v76ZM102 48v14h16V48ZM134 48v14h16V48ZM102 78v14h16V78ZM134 78v14h16V78ZM102 108v14h16v-14ZM134 108v14h16v-14Z" fill-rule="evenodd"/></svg>
  <div><span class="pj-kick" style="color:#ffd166">${ic('emp')}Para o seu CNPJ</span><h3>Peregrino Empresas</h3><p>O planejador financeiro da sua empresa, separado do seu dinheiro pessoal.</p>
    <ul>${['Fluxo de caixa','Resultado (DRE)','Contas a pagar e a receber','Impostos do MEI e do Simples'].map(x=>`<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>${x}</li>`).join('')}</ul></div>
  <div class="vv"><span class="selo">${TESTE} dias grátis, sem cartão</span><b>${esc(brl2(PRECO.mes))}<small> por mês</small></b><span>ou ${esc(brl(PRECO.ano))} por ano. Cobrado à parte do Peregrino+.</span><a href="#empresas" class="btn-plus">Conhecer o Empresas</a></div></div>`)}}

/* Quem entrou pelo botão "Entrar" do cadastro volta para o cadastro da empresa. */
addEventListener('pi-login',()=>{let ir=null;try{ir=localStorage.getItem('pi-emp-ir');localStorage.removeItem('pi-emp-ir')}catch(x){}
  if(ir){if(!location.hash.startsWith('#empresas'))location.hash='#empresas/cadastro';else render()}});
addEventListener('hashchange',()=>{if(!location.hash.startsWith('#empresas'))document.body.classList.remove('pj')});

window.PJ={render,charts};
if(location.hash.slice(1).split('/')[0]==='empresas'&&$('[data-page=empresas].show'))render();
})();
