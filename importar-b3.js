/* Importar a planilha da B3 (Área do Investidor) na página Investimentos.
   Lê os extratos em Excel (ou CSV) que a pessoa baixa em investidor.b3.com.br:
   - Negociação: cada compra e venda, pela data do negócio.
   - Movimentação: compras e vendas (como "Transferência - Liquidação", na data da liquidação), desdobramentos, bonificações e proventos.
   - Posição: o que a pessoa tem hoje (sem o preço pago: ela pode digitar o preço médio na revisão).
   O arquivo é lido só aqui no navegador. A pessoa revisa e só o que ela confirmar entra em S.lanc,
   como se tivesse sido lançado à mão. Proventos, renda fixa, opções e eventos que precisam de ajuste manual ficam de fora, com aviso.
   Depende de window.PI, exposto no fim do script principal de index.html. */
(() => {
'use strict';
if (window.PI_LOC && window.PI_LOC.pais !== 'BR') return; // B3 só existe no Brasil

/* ---------- utilidades ---------- */
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const p2 = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const todayISO = () => isoOf(new Date());
function ymd(y, m, d) {
  if (!(y >= 1990 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  const x = new Date(y, m - 1, d);
  return x.getMonth() === m - 1 ? `${y}-${p2(m)}-${p2(d)}` : null;
}
function pDate(v) {
  if (v instanceof Date) return isNaN(v) ? null : isoOf(v);
  if (typeof v === 'number') {
    if (v > 20000 && v < 80000 && window.XLSX) { const o = XLSX.SSF.parse_date_code(v); return o ? ymd(o.y, o.m, o.d) : null; }
    return null;
  }
  const s = String(v ?? '').trim(); let m;
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return ymd(+m[3], +m[2], +m[1]);
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return ymd(+m[1], +m[2], +m[3]);
  return null;
}
/* Números: 1.234,56 · R$1.979,71 · 1234.56 · 100 · "-" (vazio). */
function pNum(v) {
  if (typeof v === 'number') return isFinite(v) ? v : NaN;
  let s = String(v ?? '').trim();
  if (!/\d/.test(s)) return NaN;
  const neg = /^-|^R\$\s*-/.test(s);
  s = s.replace(/[^\d.,]/g, '');
  const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
  if (lc >= 0 && ld >= 0) s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (lc >= 0) s = s.match(/,/g).length > 1 ? s.replace(/,/g, '') : s.replace(',', '.');
  else if (ld >= 0 && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return isFinite(n) ? (neg ? -n : n) : NaN;
}
const r2 = v => Math.round(v * 100) / 100;
const r6 = v => Math.round(v * 1e6) / 1e6;

/* Código de negociação: PETR4, BOVA11, AAPL34, TAEE11. No fracionário a B3 escreve PETR4F: vira PETR4. */
function ticker(s) {
  const t = String(s ?? '').trim().toUpperCase().split(/\s+-\s+|\s/)[0];
  if (!/^[A-Z0-9]{4}\d{1,2}F?$/.test(t)) return '';
  return /^[A-Z0-9]{4}\d{1,2}F$/.test(t) ? t.slice(0, -1) : t;
}

/* Classe do ativo pelo nome do produto ou pela aba da Posição: FII, ETF ou BDR (sem classe = ação). */
function clOf(tk, nome) {
  const n = norm(nome);
  if (/3[2-5]$/.test(tk) || /\bbdr\b/.test(n)) return 'bdr';
  if (!/1[1-5]$/.test(tk)) return '';                    // final 3, 4... é ação (mesmo com "imobiliários" no nome, como MULT3)
  if (/\betf\b|fundo de i(ndice)?\b|fdo\.? de indice|fundo de indice|ishares?\b/.test(n)) return 'etf';
  if (/\bfii\b|fdo\.? inv\.? imob|fundo de investimento imobiliario|fiagro|^fundo de investimento\b/.test(n)) return 'fii';
  return n ? 'acao' : '';                                // unit com nome conhecido (BPAC11, TAEE11) é ação; sem nome, o app adivinha pelo código
}

/* ---------- leitura das planilhas ---------- */
const HDR = {
  emp: h => h.includes('natureza') && h.includes('quantidade') && h.includes('produto') && !h.includes('movimentacao'),
  neg: h => h.includes('data do negocio') && h.includes('codigo de negociacao'),
  mov: h => h.includes('entrada/saida') && h.includes('movimentacao') && h.includes('produto'),
  pos: h => h.includes('codigo de negociacao') && h.includes('quantidade') && (h.includes('preco de fechamento') || h.includes('valor atualizado')) && !h.includes('data do negocio'),
  rf: h => h.includes('produto') && (h.includes('indexador') || h.includes('vencimento')) && !h.includes('codigo de negociacao') && !h.includes('movimentacao')
};

function findHeader(rows) {
  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const h = (rows[i] || []).map(norm);
    for (const k of ['emp', 'neg', 'mov', 'pos', 'rf']) if (HDR[k](h)) return { i, h, kind: k };
  }
  return null;
}

/* Lê uma aba (já em linhas) e devolve as operações encontradas e o que ficou de fora. */
function parseRows(rows, sheetName) {
  const f = findHeader(rows);
  const res = { kind: null, ops: [], skip: { prov: 0, provN: 0, rf: 0, opc: 0, outros: 0, emp: 0 }, manual: [] };
  if (!f) return res;
  res.kind = f.kind;
  const c = n => f.h.indexOf(n);
  const body = rows.slice(f.i + 1).filter(r => r && r.some(x => String(x ?? '').trim()));
  if (f.kind === 'rf') { res.skip.rf += body.length; return res; }

  /* Posição > Empréstimo de ativos: ações alugadas para outra pessoa (doador) continuam sendo suas e entram na posição de hoje. */
  if (f.kind === 'emp') {
    const cP0 = c('produto'), cK = c('codigo de negociacao'), cN = c('natureza'), cQ = c('quantidade'), cP = f.h.findIndex(x => x.startsWith('preco')), dt = todayISO();
    for (const r of body) {
      if (!/doador/.test(norm(r[cN]))) continue;
      const tk = ticker(cK >= 0 && r[cK] ? r[cK] : r[cP0]), q = pNum(r[cQ]), p = cP >= 0 ? pNum(r[cP]) : NaN;
      if (tk && q > 0) res.ops.push({ src: 'pos', emp: true, dt, op: 'c', tk, q, p: p > 0 ? p : 0, cl: clOf(tk, String(r[cP0] ?? '')) });
    }
    res.kind = 'pos';
    return res;
  }

  if (f.kind === 'neg') {
    const cD = c('data do negocio'), cT = c('tipo de movimentacao'), cM = c('mercado'), cK = c('codigo de negociacao'), cQ = c('quantidade'), cP = c('preco'), cV = c('valor');
    for (const r of body) {
      const dt = pDate(r[cD]), tp = norm(r[cT]), mk = cM >= 0 ? norm(r[cM]) : '';
      if (!dt) continue;
      if (mk && !/vista|fracion/.test(mk)) { res.skip.opc++; continue; } // opções, termo, futuro
      const tk = ticker(r[cK]), q = pNum(r[cQ]);
      let p = pNum(r[cP]);
      const v = pNum(r[cV]);
      if (!(p > 0) && v > 0 && q > 0) p = v / q;
      if (!tk || !(q > 0) || !(p > 0) || !/^(compra|venda)/.test(tp)) { res.skip.outros++; continue; }
      res.ops.push({ src: 'neg', dt, op: tp.startsWith('venda') ? 'v' : 'c', tk, q, p, cl: clOf(tk, '') });
    }
    return res;
  }

  if (f.kind === 'mov') {
    const cE = c('entrada/saida'), cD = c('data'), cT = c('movimentacao'), cP0 = c('produto'), cQ = c('quantidade'), cP = c('preco unitario'), cV = c('valor da operacao');
    /* Em ordem de data (a B3 lista do mais novo para o mais antigo), para casar cada empréstimo com a devolução. */
    const lin = body.map((r, i) => ({ r, i, dt: pDate(r[cD]) || '' })).sort((a, b) => a.dt.localeCompare(b.dt) || b.i - a.i).map(x => x.r);
    const lent = {};
    for (const r of lin) {
      const dt = pDate(r[cD]), tp = norm(r[cT]), es = norm(r[cE]), prod = String(r[cP0] ?? '').trim();
      if (!dt || !tp) continue;
      if (/excluido|cancelado/.test(tp)) continue;
      const cred = /^cred/.test(es), deb = /^deb/.test(es);
      let tk = ticker(prod);
      if (/^[A-Z]{4}1[2-5]$/.test(tk)) tk = tk.slice(0, 4) + '11'; // direito ou recibo de subscrição de FII/unit: vira a cota (…11) depois
      const q = pNum(r[cQ]), p = pNum(r[cP]), v = pNum(r[cV]);
      if (/^(dividendo|juros sobre capital|rendimento|reembolso)/.test(tp)) { if (cred && v > 0) { res.skip.prov += v; res.skip.provN++; } continue; }
      if (!tk) { if (/tesouro|cdb|lci|lca|cri|cra|debenture/i.test(norm(prod)) || /^(aplicacao|resgate|juros|cobranca de taxa|amortizacao|vencimento)/.test(tp)) res.skip.rf++; else res.skip.outros++; continue; }
      /* Aluguel de ações (empréstimo): a saída vem sem preço e a volta vem como uma entrada da mesma quantidade.
         As ações emprestadas continuam sendo da pessoa, então nenhuma das duas linhas mexe na carteira. */
      const L = lent[tk] || (lent[tk] = []);
      if (/^transferencia - liquidacao/.test(tp) && deb && !(p > 0) && !(v > 0) && q > 0) { L.push(r6(q)); res.skip.emp++; continue; }
      if (/^transferencia - liquidacao/.test(tp) && cred && L.includes(r6(q))) { L.splice(L.indexOf(r6(q)), 1); continue; }
      if (/^transferencia - liquidacao|^compra|^venda/.test(tp) && (cred || deb)) {
        let pp = p > 0 ? p : (v > 0 && q > 0 ? v / q : NaN);
        if (!(q > 0) || !(pp > 0)) { res.skip.outros++; continue; }
        res.ops.push({ src: 'mov', dt, op: deb ? 'v' : 'c', tk, q, p: pp, liq: /liquidacao/.test(tp), cl: clOf(tk, prod) });
      } else if (/^(desdobro|bonificacao)/.test(tp) && cred && q > 0) {
        res.ops.push({ src: 'mov', dt, op: 'b', tk, q, p: p > 0 ? p : 0, ev: /^desdobro/.test(tp) ? 'Desdobramento' : 'Bonificação' });
      } else if (/^(grupamento|incorporacao|conversao|cisao|resgate|amortizacao)/.test(tp)) {
        res.manual.push(`${String(r[cT]).trim()} de ${tk} em ${dt.split('-').reverse().join('/')}`);
      } else res.skip.outros++; // transferência entre corretoras, empréstimo, direitos de subscrição, frações, atualização...
    }
    return res;
  }

  // posição de hoje (abas Acoes, BDR, ETF, Fundo de Investimento)
  const cK = c('codigo de negociacao'), cQ = c('quantidade'), cP = c('preco de fechamento'), cV = c('valor atualizado'), dt = todayISO();
  for (const r of body) {
    const tk = ticker(r[cK]), q = pNum(r[cQ]);
    if (!tk || !(q > 0)) { if (norm(r[0]).startsWith('total')) continue; res.skip.outros++; continue; }
    let p = cP >= 0 ? pNum(r[cP]) : NaN;
    if (!(p > 0) && cV >= 0) { const v = pNum(r[cV]); if (v > 0) p = v / q; }
    res.ops.push({ src: 'pos', dt, op: 'c', tk, q, p: p > 0 ? p : 0, aba: sheetName, cl: clOf(tk, sheetName + ' ' + String(r[0] ?? '')) });
  }
  return res;
}

async function loadXLSX() { if (!window.XLSX) await PI.load('vendor/xlsx.full.min.js'); }

function csvRows(t) {
  if (window.PIImport && PIImport.csvRows) return PIImport.csvRows(t);
  return t.split(/\r?\n/).map(l => l.split(';').map(x => x.replace(/^"|"$/g, '').trim()));
}

async function parseFile(file) {
  const name = (file.name || '').toLowerCase();
  const out = { name: file.name, kinds: new Set(), ops: [], skip: { prov: 0, provN: 0, rf: 0, opc: 0, outros: 0, emp: 0 }, manual: [] };
  const add = r => {
    if (!r.kind) return;
    out.kinds.add(r.kind); out.ops.push(...r.ops); out.manual.push(...r.manual);
    for (const k in r.skip) out.skip[k] += r.skip[k];
  };
  if (/\.(xlsx|xls|xlsm|ods)$/.test(name)) {
    await loadXLSX();
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    for (const sn of wb.SheetNames) add(parseRows(XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: '' }), sn));
  } else {
    const buf = await file.arrayBuffer();
    let t;
    try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { t = new TextDecoder('windows-1252').decode(buf); }
    add(parseRows(csvRows(t.replace(/^﻿/, '')), ''));
  }
  return out;
}

/* ---------- interface ---------- */
const PI = window.PI;
const host = document.getElementById('impB3');
if (!PI || !host) return;
const $ = s => host.querySelector(s);
const esc = PI.esc, brl2 = PI.brl2, fin = PI.fin || (v => String(v));
const fin2 = v => (+v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const br = d => d.split('-').reverse().join('/');

const css = document.createElement('style');
css.textContent = `
#impB3{flex-basis:100%;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#impB3 .hlp{position:relative;order:2}
#impB3 .hlp .q{width:34px;height:34px;min-height:34px;padding:0;border-radius:50%;font-weight:800;font-size:17px;line-height:1;border:2px solid var(--line);background:var(--bg);color:var(--pine2)}
#impB3 .hlp .q:hover,#impB3 .hlp.on .q{border-color:var(--pine2)}
#impB3 .pop{display:none;position:absolute;z-index:30;top:calc(100% + 8px);left:-60px;width:min(400px,calc(100vw - 32px));padding:14px 16px;border-radius:14px;background:var(--bg);color:var(--ink);border:1px solid var(--line);box-shadow:0 14px 36px rgba(0,0,0,.22);font-size:14px;line-height:1.45}
#impB3 .pop>b{display:block;font-size:16px;margin:0 30px 6px 0}#impB3 .pop .x{position:absolute;top:6px;right:6px}
#impB3 .pop ol{margin:0;padding-left:20px}#impB3 .pop li{margin:6px 0}#impB3 .pop a{color:var(--pine2);font-weight:700}
#impB3 .pop .go{display:inline-block;margin-top:8px}
@media (hover:hover){#impB3 .hlp:hover .pop{display:block}}
#impB3 .hlp.on .pop,#impB3 .hlp:focus-within .pop{display:block}
@media (max-width:640px){#impB3 .pop{position:fixed;left:16px;right:16px;top:auto;bottom:16px;width:auto;max-height:70dvh;overflow:auto}}
#impB3 .open{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:6px 14px;font-size:15px;font-weight:700;border-radius:10px}
#impB3 .open svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#impB3 dialog{border:0;border-radius:18px;padding:0;width:min(820px,calc(100vw - 24px));max-height:calc(100dvh - 24px);background:var(--bg);color:var(--ink);box-shadow:0 20px 48px rgba(0,0,0,.3)}
#impB3 dialog::backdrop{background:rgba(0,0,0,.45)}
#impB3 .dh{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:14px 12px 0 20px}#impB3 .dh h3{margin:0;font-size:19px}
#impB3 .ib{display:grid;gap:12px;padding:8px 20px 20px}
#impB3 .ib>p{margin:0}
#impB3 .ib.rv>.intro,#impB3 .ib.rv .how{display:none}#impB3 .ib.rv .drop{padding:8px}#impB3 .ib.rv .drop span{display:none}
#impB3 .slots{display:grid;grid-template-columns:1fr 1fr;gap:12px}
#impB3 .slot{display:grid;gap:8px;align-content:start;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--card)}
#impB3 .slot.ok{border-color:var(--pine2)}
#impB3 .sh{margin:0;display:flex;align-items:center;gap:8px;font-weight:800;font-size:16px}
#impB3 .sh .n{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--pine2);color:var(--on,#fff);font-size:14px}
#impB3 .slot.ok .sh .n{font-size:0}#impB3 .slot.ok .sh .n::after{content:'✓';font-size:15px}
#impB3 .slot .how{font-size:14px}#impB3 .slot .how summary{cursor:pointer;font-weight:600;color:var(--pine2);min-height:32px;display:flex;align-items:center}
#impB3 .slot .how ol{margin:4px 0 0;padding-left:20px}#impB3 .slot .how li{margin:5px 0}#impB3 .slot .how a{color:var(--pine2);font-weight:700}
#impB3 .slot .drop{padding:14px 10px;background:var(--bg)}
#impB3 .slot .st{margin:0;font-size:14px;color:var(--mut)}#impB3 .slot.ok .st{color:var(--ink);font-weight:600}#impB3 .slot .st.err{color:var(--red)}
#impB3 .pop .ph{margin:10px 0 2px;font-weight:800}#impB3 .pop .pq{margin:0 0 4px;color:var(--mut)}
@media (max-width:640px){#impB3 .slots{grid-template-columns:1fr}}
#impB3 .drop{display:grid;place-items:center;gap:6px;text-align:center;border:2px dashed var(--line);border-radius:14px;padding:20px 14px;background:var(--card);cursor:pointer}
#impB3 .drop.over{border-color:var(--pine2);background:var(--sky)}
#impB3 .drop span{font-size:14px;color:var(--mut)}
#impB3 .rev{display:grid;gap:10px}
#impB3 .rh{display:grid;gap:2px}#impB3 .rh b{font-size:18px}#impB3 .rh span{font-size:14px;color:var(--mut)}
#impB3 .outs{margin:0;padding:10px 12px 10px 30px;border-radius:12px;background:var(--card);border:1px solid var(--line);font-size:14px;color:var(--mut)}
#impB3 .outs li{margin:3px 0}
#impB3 .tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#impB3 .tools button{min-height:40px;padding:6px 12px;font-size:14px}
#impB3 .list{display:grid;gap:6px;max-height:min(440px,48vh);overflow:auto;padding:2px;border-radius:12px}
#impB3 .ir{display:grid;grid-template-columns:28px 66px 118px minmax(80px,1fr) 90px 110px 110px;gap:4px 10px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 10px}
#impB3 .ir.off{opacity:.55}
#impB3 .ir>input[type=checkbox]{width:22px;height:22px;min-height:22px;margin:0;accent-color:var(--pine2)}
#impB3 .ir .d{font-size:14px;color:var(--mut);font-variant-numeric:tabular-nums}
#impB3 .ir .tg{justify-self:start;margin:0;white-space:nowrap}
#impB3 .ir .tg.cp{--k:var(--pine2)}#impB3 .ir .tg.vd{--k:var(--red)}#impB3 .ir .tg.ev{--k:var(--mut)}#impB3 .ir .tg.ps{--k:var(--t-br)}
#impB3 .ir .tk{font-weight:700}
#impB3 .ir .q{text-align:right;font-variant-numeric:tabular-nums;font-size:15px}
#impB3 .ir input.p{min-height:36px;padding:4px 8px;font-size:15px;text-align:right;width:100%}
#impB3 .ir .v{font-weight:700;font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap}
#impB3 .ir small{grid-column:2/-1;font-size:13px;color:var(--mut)}
#impB3 .act{display:flex;flex-wrap:wrap;gap:8px}
@media (max-width:700px){
  #impB3 .ir{grid-template-columns:28px 70px minmax(0,1fr) 104px}
  #impB3 .ir .tg{grid-column:2/4;grid-row:1}#impB3 .ir .v{grid-column:4;grid-row:1}
  #impB3 .ir .tk{grid-column:2;grid-row:2}#impB3 .ir .q{grid-column:3;grid-row:2;text-align:left}#impB3 .ir label.pl{grid-column:4;grid-row:2}
  #impB3 .ir .d{grid-column:2/-1;grid-row:3;font-size:13px}#impB3 .ir small{grid-column:2/-1}}
body.discreto #impB3 :is(.ir .v,.ir input.p,.rh b){filter:blur(7px)}`;
document.head.appendChild(css);

/* Passo a passo para baixar as duas planilhas no site da B3: aparece no "?" ao lado do botão e dentro da janela de importação. */
const B3URL = 'https://www.investidor.b3.com.br';
const PASSOS_MOV = `
    <li>Abra a <a href="${B3URL}" target="_blank" rel="noopener">Área do Investidor da B3</a> e toque em <b>Entrar</b>. Use seu CPF e senha ou a conta <b>gov.br</b>.</li>
    <li>No menu do lado esquerdo (no celular, toque no ícone <b>☰</b> lá em cima), toque em <b>Extratos</b>. Em alguns aparelhos aparece como <b>Extratos e Informativos</b>.</li>
    <li>Escolha <b>Movimentação</b>.</li>
    <li>Em <b>Data inicial</b>, coloque o dia da sua primeira compra (a B3 guarda desde novembro de 2019). Em <b>Data final</b>, deixe hoje. Toque em <b>Filtrar</b>.</li>
    <li>Toque em <b>Baixar</b>, no alto da tabela, escolha <b>Excel</b> e toque em <b>Baixar</b> de novo. Se o site não deixar um período tão longo, baixe um ano por vez.</li>`;
const PASSOS_POS = `
    <li>Ainda em <b>Extratos</b>, escolha <b>Posição</b>.</li>
    <li>Deixe a data de hoje: ela mostra o que você tem agora, inclusive as ações alugadas.</li>
    <li>Toque em <b>Baixar</b>, escolha <b>Excel</b> e toque em <b>Baixar</b> de novo.</li>`;
const PQ = 'As duas planilhas são necessárias: a de Movimentação traz o que você comprou e vendeu (e o preço médio); a de Posição traz o que você tem hoje, para o site conferir as quantidades.';

host.innerHTML = `<span class="hlp" id="b3Hlp"><button type="button" class="q" id="b3Q" aria-label="Como baixar as planilhas na B3" aria-expanded="false" aria-controls="b3Pop">?</button>
<div class="pop" id="b3Pop" role="dialog" aria-label="Como baixar as planilhas na B3"><button type="button" class="x" id="b3QX" aria-label="Fechar">×</button><b>Como baixar as planilhas na B3</b>
<p class="pq">${PQ}</p>
<p class="ph">1. Planilha de Movimentação</p><ol>${PASSOS_MOV}</ol>
<p class="ph">2. Planilha de Posição</p><ol>${PASSOS_POS}</ol>
<p class="ph">3. Aqui no site</p><p class="pq" style="margin:0">Toque em <b>Importar planilha da B3</b> e escolha cada planilha no seu lugar. Os arquivos ficam na pasta Downloads.</p>
<a class="go" href="${B3URL}" target="_blank" rel="noopener">Abrir a Área do Investidor ↗</a></div></span><button type="button" class="open" id="b3Open"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>Importar planilha da B3</button>
<dialog id="b3D" aria-labelledby="b3T"><div class="dh"><h3 id="b3T">Importar planilhas da B3</h3><button type="button" class="x" id="b3X" aria-label="Fechar">×</button></div>
<div class="ib">
  <p class="note intro">Traga suas ações, FIIs, ETFs e BDRs direto da B3, de todas as corretoras de uma vez, sem digitar nada. ${PQ} Os arquivos são lidos aqui no seu aparelho e não são enviados para lugar nenhum.</p>
  <p class="note intro">Só quer lançar o que tem hoje, com o preço médio, sem todo o histórico? <button type="button" class="lnk-pi" data-posini="b3">Traga só a posição atual</button>.</p>
  <div class="slots">
    <div class="slot" data-s="mov"><p class="sh"><span class="n">1</span>Planilha de Movimentação</p>
      <details class="how"><summary>Como baixar</summary><ol>${PASSOS_MOV}</ol></details>
      <div class="drop"><button type="button" class="pri pick">Escolher Movimentação</button><span>ou arraste para cá · pode ser mais de um arquivo</span></div>
      <p class="st" role="status"></p></div>
    <div class="slot" data-s="pos"><p class="sh"><span class="n">2</span>Planilha de Posição</p>
      <details class="how"><summary>Como baixar</summary><ol>${PASSOS_POS}</ol></details>
      <div class="drop"><button type="button" class="pri pick">Escolher Posição</button><span>ou arraste para cá</span></div>
      <p class="st" role="status"></p></div>
  </div>
  <input type="file" id="b3F" accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" multiple hidden>
  <p class="note" id="b3Msg" role="status" aria-live="polite" style="margin:0"></p>
  <div class="rev" id="b3Rev" hidden>
    <div class="rh"><b id="b3Sum"></b><span id="b3Info"></span></div>
    <ul class="outs" id="b3Outs" hidden></ul>
    <div class="tools"><button type="button" id="b3All">Marcar todos</button><button type="button" id="b3None">Desmarcar todos</button></div>
    <div class="list" id="b3List"></div>
    <div class="act"><button type="button" class="pri" id="b3Save"></button><button type="button" id="b3Cancel">Cancelar</button></div>
  </div>
</div></dialog>`;

let files = [], rows = [];
const TAG = { c: ['cp', 'Compra'], v: ['vd', 'Venda'], b: ['ev', ''], a: ['ev', 'Ajuste'], pos: ['ps', 'Posição'] };
const dayDiff = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5;

/* Monta a lista para revisão: junta os arquivos, tira repetidos e marca o que parece já lançado. */
function build() {
  const S = PI.S, L = S.lanc || [];
  const keys = new Set(L.map(l => l.imp).filter(Boolean));
  const hasNeg = files.some(f => f.kinds.has('neg')), hasHist = files.some(f => f.kinds.has('neg') || f.kinds.has('mov'));
  const pool = L.filter(l => l.t === 'acao' && !l.m).map(l => ({ tk: (l.tk || '').toUpperCase(), d: l.d, q: +l.q || 0, p: +l.p || 0, op: l.op || 'c' }));
  const tksLanc = new Set(pool.map(x => x.tk));
  /* Dois arquivos com períodos que se sobrepõem trazem o mesmo negócio duas vezes: de cada linha igual fica o maior número de vezes que ela aparece num mesmo arquivo. */
  const max = {}, seen = {};
  for (const f of files) {
    const cnt = {};
    for (const o of f.ops) {
      if (o.src === 'mov' && o.liq && hasNeg) continue; // a Negociação já traz esse negócio, com a data certa
      const base = `b3|${o.src === 'pos' ? 'pos' : 'h'}|${o.dt}|${o.op}|${o.tk}|${r6(o.q)}|${r2(o.p)}`;
      cnt[base] = (cnt[base] || 0) + 1;
      if (cnt[base] > (max[base] || 0)) max[base] = cnt[base];
    }
  }
  rows = [];
  for (const f of files) for (const o of f.ops) {
    if (o.src === 'mov' && o.liq && hasNeg) continue;
    const base = `b3|${o.src === 'pos' ? 'pos' : 'h'}|${o.dt}|${o.op}|${o.tk}|${r6(o.q)}|${r2(o.p)}`;
    if ((seen[base] || 0) >= max[base]) continue;
    seen[base] = (seen[base] || 0) + 1;
    const key = base + '|' + seen[base];
    const r = { ...o, p: r2(o.p), key, on: true, why: '' };
    if (keys.has(key)) { r.on = false; r.why = 'Já importado antes.'; }
    else if (o.src === 'pos') {
      if (hasHist) { r.on = false; r.why = 'Você também escolheu o extrato com as compras: a posição repetiria as mesmas ações.'; }
      else if (tksLanc.has(o.tk)) { r.on = false; r.why = `Você já tem lançamentos de ${o.tk}. Marque só se quiser somar esta quantidade.`; }
      else r.why = o.p ? 'Preço de fechamento na data do arquivo. Troque pelo seu preço médio para ver o ganho certo.' : 'Digite o seu preço médio (aparece no app da corretora).';
    } else if (o.op !== 'b') {
      const i = pool.findIndex(x => x.tk === o.tk && x.op === o.op && Math.abs(x.q - o.q) < 1e-6 && dayDiff(x.d, o.dt) <= 5 && Math.abs(x.p - o.p) <= Math.max(0.02, o.p * 0.02));
      if (i >= 0) { pool.splice(i, 1); r.on = false; r.why = 'Parece já lançado (mesma ação, quantidade e preço em data próxima).'; }
    }
    if (o.op === 'b' && !r.why) r.why = o.ev === 'Desdobramento' ? 'Desdobramento: as ações novas entram sem custo, então o preço médio cai.' : (o.p ? 'Bonificação: as ações novas entram pelo custo informado pela B3.' : 'Bonificação: as ações novas entram sem custo.');
    rows.push(r);
  }
  if (hasHist && files.some(f => f.kinds.has('pos'))) reconcile(pool0());
  rows.sort((a, b) => b.dt.localeCompare(a.dt) || a.tk.localeCompare(b.tk));
  checkSells();
  render();
}

const pool0 = () => (PI.S.lanc || []).filter(l => l.t === 'acao' && !l.m).map(l => ({ tk: (l.tk || '').toUpperCase(), dt: l.d, q: +l.q || 0, op: l.op || 'c' }));

/* Quantidade de cada ativo depois de todos os lançamentos, na mesma regra da carteira:
   venda maior do que o que existe zera o ativo; aluguel não entra; ajuste soma ou tira. */
function qtyAfter(list) {
  const q = {};
  for (const x of list.slice().sort((a, b) => a.dt.localeCompare(b.dt) || ((a.op === 'v') - (b.op === 'v')))) {
    const cur = q[x.tk] || 0;
    q[x.tk] = x.op === 'v' ? Math.max(0, cur - x.q) : Math.max(0, cur + x.q);
  }
  return q;
}

/* Movimentação + Posição juntas: a Posição diz quanto a pessoa tem hoje, e o histórico é corrigido para chegar lá.
   - Venda com a mesma quantidade que falta: era aluguel com preço (a B3 às vezes lança assim), então sai da lista.
   - Ainda falta ação: desdobramento ou bonificação que não veio no extrato; entra um ajuste sem custo.
   - Sobra ação: grupamento ou saída que não veio no extrato; entra um ajuste que tira as ações sem mudar o preço médio.
   - Ativo que não aparece no histórico: entra pela Posição, com o preço de fechamento (a pessoa pode trocar pelo preço médio). */
function reconcile(existing) {
  const posRows = rows.filter(r => r.src === 'pos');
  rows = rows.filter(r => r.src !== 'pos');
  const posQ = {}, posP = {}, posCl = {}, dtPos = todayISO();
  for (const r of posRows) { posQ[r.tk] = r6((posQ[r.tk] || 0) + r.q); if (r.p) posP[r.tk] = r.p; if (r.cl) posCl[r.tk] = r.cl; }
  const hist = () => qtyAfter([...existing, ...rows.filter(r => r.on)]);
  let hq = hist();
  for (const tk of [...new Set([...Object.keys(posQ), ...Object.keys(hq)])].sort()) {
    const pq = posQ[tk] || 0;
    let h = r6(hq[tk] || 0);
    if (Math.abs(pq - h) < 1e-6) continue;
    if (pq > h) {
      const d = r6(pq - h);
      const sell = rows.filter(r => r.tk === tk && r.on && r.op === 'v' && Math.abs(r.q - d) < 1e-6).sort((a, b) => b.dt.localeCompare(a.dt))[0];
      if (sell) {
        sell.on = false; sell.why = 'Parece aluguel de ações, não venda: pela Posição de hoje, essas ações continuam com você.';
        hq = hist(); h = r6(hq[tk] || 0);
        if (Math.abs(pq - h) < 1e-6) continue;
      }
    }
    if (h <= 0) {
      const p = posP[tk] || 0;
      rows.push({ src: 'pos', dt: dtPos, op: 'c', tk, q: pq, p, cl: posCl[tk] || '', key: `b3|pos|${dtPos}|c|${tk}|${pq}|${p}|1`, on: true,
        why: 'Não aparece nas compras do extrato, então entra pela Posição de hoje, com o preço de fechamento. Troque pelo seu preço médio para ver o ganho certo.' });
      continue;
    }
    const d = r6(pq - h);
    rows.push({ src: 'aj', dt: dtPos, op: 'a', tk, q: d, p: 0, key: `b3|aj|${dtPos}|${tk}|${d}|1`, on: true,
      why: d > 0 ? `Faltavam ${fin(d)} para bater com a Posição de hoje (desdobramento ou bonificação que não veio no extrato). Entram sem custo.`
                 : `A Posição de hoje tem ${fin(-d)} a menos (grupamento ou saída que não veio no extrato). Saem sem mudar o preço médio.` });
  }
  rows.reconciled = true;
}

/* Avisa quando uma venda é maior do que as ações que existiriam até aquela data (faltam compras antigas no arquivo). */
function checkSells() {
  const L = (PI.S.lanc || []).filter(l => l.t === 'acao' && !l.m).map(l => ({ tk: (l.tk || '').toUpperCase(), dt: l.d, q: +l.q || 0, op: l.op || 'c' }));
  const all = [...L, ...rows.filter(r => r.on)].sort((a, b) => a.dt.localeCompare(b.dt) || ((a.op === 'v') - (b.op === 'v')));
  const q = {};
  for (const x of all) {
    const cur = q[x.tk] || 0;
    if (x.op === 'a') { q[x.tk] = Math.max(0, cur + x.q); continue; }
    if (x.op === 'v') {
      if (x.q > cur + 1e-6 && rows.includes(x) && !x.why && !rows.reconciled) x.why = `Venda maior do que as ${fin(r6(cur))} ações de ${x.tk} lançadas até essa data. Confira se as compras mais antigas estão no arquivo.`;
      q[x.tk] = Math.max(0, cur - x.q);
    } else q[x.tk] = cur + x.q;
  }
}

function render() {
  const all = files.flatMap(f => [...f.kinds]), nm = { neg: 'Negociação', mov: 'Movimentação', pos: 'Posição', rf: 'Renda fixa' };
  $('#b3List').innerHTML = rows.map((r, i) => {
    const [cls, lbl] = r.src === 'pos' ? TAG.pos : TAG[r.op];
    const posEdit = r.src === 'pos' || r.op === 'b';
    return `<div class="ir${r.on ? '' : ' off'}" data-i="${i}">
    <input type="checkbox" data-k="on"${r.on ? ' checked' : ''} aria-label="Importar ${esc(lbl || r.ev)} de ${esc(r.tk)}">
    <span class="d">${esc(br(r.dt).slice(0, 6) + r.dt.slice(2, 4))}</span>
    <span class="tg ${cls}">${esc(lbl || r.ev)}</span>
    <span class="tk" translate="no">${esc(r.tk)}</span>
    <span class="q">${r.op === 'a' ? (r.q > 0 ? '+' : '−') : ''}${esc(fin(r6(Math.abs(r.q))))} ${/11$/.test(r.tk) ? (Math.abs(r.q) === 1 ? 'cota' : 'cotas') : (Math.abs(r.q) === 1 ? 'ação' : 'ações')}</span>
    <label class="pl">${posEdit ? `<input class="p val" data-k="p" inputmode="decimal" value="${r.p ? esc(fin2(r.p)) : ''}" placeholder="${r.op === 'b' ? '0,00' : 'preço médio'}" aria-label="Preço por cota de ${esc(r.tk)}">` : `<span class="q" style="display:block">${r.op === 'a' ? '' : esc(brl2(r.p))}</span>`}</label>
    <span class="v">${r.op === 'a' ? '—' : (r.op === 'v' ? '−' : '') + esc(brl2(r.q * r.p))}</span>
    ${r.why ? `<small>${esc(r.why)}</small>` : ''}</div>`;
  }).join('') || '<p class="note">Nenhuma compra ou venda de ações encontrada neste arquivo.</p>';
  const dts = rows.map(r => r.dt).sort();
  const info = [];
  if (dts.length && rows.every(r => r.src === 'pos')) info.push('O que você tem hoje, lido do extrato de Posição da B3.');
  else if (dts.length) info.push(`De ${br(dts[0])} a ${br(dts[dts.length - 1])}, lido do extrato de ${[...new Set(all.filter(k => k !== 'rf'))].map(k => nm[k]).join(' e ')} da B3.`);
  $('#b3Info').textContent = info.join(' ');
  // o que ficou de fora
  const sk = { prov: 0, provN: 0, rf: 0, opc: 0, outros: 0, emp: 0 }, man = [];
  for (const f of files) { for (const k in sk) sk[k] += f.skip[k]; man.push(...f.manual); }
  const outs = [];
  if (sk.provN) outs.push(`Você recebeu <b>${esc(brl2(sk.prov))}</b> em proventos (dividendos, JCP e rendimentos de FIIs) neste período. Eles não mudam a quantidade de cotas, então não entram como lançamento.`);
  if (sk.rf) outs.push('Tesouro Direto, CDB e outras aplicações de renda fixa ficaram de fora: a B3 não informa a taxa de juros. Lance cada uma em <b>CDB e porquinho</b>.');
  if (sk.emp) outs.push(`${sk.emp} ${sk.emp === 1 ? 'empréstimo (aluguel) de ações ficou' : 'empréstimos (aluguel) de ações ficaram'} de fora: ações emprestadas continuam sendo suas, então seguem na carteira.`);
  if (sk.opc) outs.push(`${sk.opc} ${sk.opc === 1 ? 'operação' : 'operações'} de opções, termo ou futuro ficaram de fora.`);
  if (man.length) outs.push(`Confira na mão, porque mudam a quantidade de um jeito que a planilha não detalha: ${esc([...new Set(man)].slice(0, 6).join('; '))}${man.length > 6 ? '...' : ''}.`);
  const hasPos = files.some(f => f.kinds.has('pos')), hasH = files.some(f => f.kinds.has('mov') || f.kinds.has('neg'));
  if (rows.reconciled) {
    const na = rows.filter(r => r.op === 'a').length, nl = rows.filter(r => /^Parece aluguel/.test(r.why)).length;
    outs.unshift(`<b>Conferido com a sua Posição de hoje.</b> Depois de salvar, as quantidades ficam iguais às da B3${nl || na ? ` (${[nl ? `${nl} ${nl === 1 ? 'venda era aluguel e ficou de fora' : 'vendas eram aluguel e ficaram de fora'}` : '', na ? `${na} ${na === 1 ? 'ajuste' : 'ajustes'} de quantidade` : ''].filter(Boolean).join(' e ')})` : ''}.`);
  } else if (hasH && !hasPos) outs.unshift('<b>Dica:</b> escolha também a planilha de <b>Posição</b> (no site da B3, Extratos &gt; Posição &gt; Baixar em Excel), junto com esta. Assim o site confere tudo com o que você tem hoje e corrige sozinho aluguéis, desdobramentos e grupamentos que o extrato não mostra direito.');
  if (files.some(f => f.kinds.has('mov')) && !files.some(f => f.kinds.has('neg'))) outs.push('No extrato de Movimentação, a data de cada compra e venda é a da liquidação (cerca de 2 dias úteis depois do negócio).');
  $('#b3Outs').innerHTML = outs.map(x => `<li>${x}</li>`).join('');
  $('#b3Outs').hidden = !outs.length;
  totals();
  $('#b3Rev').hidden = false;
  host.querySelector('.ib').classList.add('rv');
}

function totals() {
  const on = rows.filter(r => r.on), bad = on.filter(r => r.src === 'pos' && !(r.p > 0));
  const nc = on.filter(r => r.op === 'c').length, nv = on.filter(r => r.op === 'v').length, ne = on.filter(r => r.op === 'b').length, na = on.filter(r => r.op === 'a').length;
  const parts = [];
  if (nc) parts.push(`${nc} ${nc === 1 ? 'compra' : 'compras'}`);
  if (nv) parts.push(`${nv} ${nv === 1 ? 'venda' : 'vendas'}`);
  if (na) parts.push(`${na} ${na === 1 ? 'ajuste' : 'ajustes'} pela Posição`);
  if (ne) parts.push(`${ne} ${ne === 1 ? 'desdobramento ou bonificação' : 'desdobramentos e bonificações'}`);
  $('#b3Sum').textContent = `${rows.length} ${rows.length === 1 ? 'lançamento encontrado' : 'lançamentos encontrados'}` + (on.length ? ` · para salvar: ${parts.join(', ')}` : '');
  const b = $('#b3Save');
  b.textContent = bad.length ? 'Digite o preço médio das ações marcadas' : on.length ? `Salvar ${on.length} ${on.length === 1 ? 'lançamento' : 'lançamentos'}` : 'Marque os lançamentos para salvar';
  b.disabled = !on.length || !!bad.length;
}

/* As duas planilhas: cada arquivo vai para o lugar certo pelo conteúdo (Movimentação ou Negociação no 1, Posição no 2),
   mesmo que a pessoa escolha no lugar trocado. A conferência só abre quando as duas estiverem lá. */
const slot = { mov: [], pos: [] };
async function handleFiles(list, alvo) {
  list = [...list].filter(Boolean);
  if (!list.length) return;
  $('#b3Msg').textContent = 'Lendo a planilha...';
  const bad = [];
  let novoMov = false;
  for (const f of list) {
    if (f.size > 15 * 1024 * 1024) { bad.push(f.name + ' (arquivo grande demais)'); continue; }
    try {
      const r = await parseFile(f);
      if (r.kinds.has('mov') || r.kinds.has('neg')) { if (!novoMov) { slot.mov = []; novoMov = true; } slot.mov.push(r); }
      else if (r.kinds.has('pos')) slot.pos = [r];
      else bad.push(f.name);
    } catch (e) { bad.push(f.name); }
  }
  showSlots(bad, alvo);
  if (slot.mov.length && slot.pos.length) {
    files = [...slot.mov, ...slot.pos];
    $('#b3Msg').textContent = '';
    build();
    $('#b3Rev').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } else {
    $('#b3Rev').hidden = true;
    host.querySelector('.ib').classList.remove('rv');
    $('#b3Msg').textContent = slot.mov.length ? 'Agora escolha a planilha de Posição (passo 2).' : slot.pos.length ? 'Agora escolha a planilha de Movimentação (passo 1).' : '';
  }
}
function showSlots(bad, alvo) {
  for (const k of ['mov', 'pos']) {
    const el = host.querySelector(`.slot[data-s="${k}"]`), st = el.querySelector('.st'), fs = slot[k];
    el.classList.toggle('ok', !!fs.length);
    st.classList.remove('err');
    st.textContent = fs.length ? '✓ ' + fs.map(f => f.name).join(', ') : '';
    if (bad && bad.length && alvo === k) { st.classList.add('err'); st.textContent = `Não reconheci ${bad.join(', ')} como planilha de ${k === 'mov' ? 'Movimentação' : 'Posição'} da B3. Confira o passo a passo e baixe em Excel.`; }
  }
}

function save() {
  const sel = rows.filter(r => r.on);
  if (!sel.length || sel.some(r => r.src === 'pos' && !(r.p > 0))) return;
  PI.snapshotUndo(`${sel.length} ${sel.length === 1 ? 'lançamento importado' : 'lançamentos importados'} da B3.`);
  const S = PI.S;
  S.lanc = S.lanc || [];
  for (const r of sel) {
    const l = { id: PI.nid(), t: 'acao', d: r.dt, tk: r.tk, q: r6(r.q), p: r2(r.p), imp: r.key };
    if (r.op !== 'c') l.op = r.op;
    if (r.cl) l.cl = r.cl;
    S.lanc.push(l);
  }
  PI.touched();
  rows = []; files = []; slot.mov = []; slot.pos = []; showSlots();
  $('#b3Rev').hidden = true;
  $('#b3Msg').textContent = '';
  fechar();
  PI.renderInv();
  if (PI.refreshQuotes) PI.refreshQuotes();
}

const dlg = $('#b3D');
const hlp = $('#b3Hlp'), hq = $('#b3Q');
const hlpSet = on => { hlp.classList.toggle('on', on); hq.setAttribute('aria-expanded', on); if (!on && hlp.contains(document.activeElement)) document.activeElement.blur(); };
$('#b3QX').onclick = e => { e.stopPropagation(); hlpSet(false); };
hq.onclick = e => { e.stopPropagation(); hlpSet(!hlp.classList.contains('on')); };
document.addEventListener('click', e => { if (hlp.classList.contains('on') && !hlp.contains(e.target)) hlpSet(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && (hlp.classList.contains('on') || hlp.contains(document.activeElement))) hlpSet(false); });
$('#b3Open').onclick = () => { host.querySelector('.ib').classList.toggle('rv', !$('#b3Rev').hidden); dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); };
const fechar = () => { dlg.close ? dlg.close() : dlg.removeAttribute('open'); };
$('#b3X').onclick = fechar;
dlg.addEventListener('click', e => { if (e.target === dlg) fechar(); });
dlg.addEventListener('close', () => host.querySelector('.ib').classList.remove('rv'));
let alvo = 'mov';
host.querySelectorAll('.slot').forEach(el => {
  const k = el.dataset.s, drop = el.querySelector('.drop');
  el.querySelector('.pick').onclick = () => { alvo = k; $('#b3F').multiple = k === 'mov'; $('#b3F').click(); };
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); handleFiles(e.dataTransfer.files, k); });
});
$('#b3F').onchange = e => { const f = [...e.target.files]; e.target.value = ''; handleFiles(f, alvo); };
$('#b3List').addEventListener('change', e => {
  const el = e.target, row = el.closest('.ir'); if (!row) return;
  const r = rows[+row.dataset.i], k = el.dataset.k;
  if (k === 'on') { r.on = el.checked; row.classList.toggle('off', !r.on); totals(); }
  else if (k === 'p') { r.p = r2(Math.max(0, pNum(el.value) || 0)); el.value = r.p ? fin2(r.p) : ''; row.querySelector('.v').textContent = brl2(r.q * r.p); totals(); }
});
$('#b3List').addEventListener('input', e => {
  const el = e.target, row = el.closest('.ir');
  if (row && el.dataset.k === 'p') { const r = rows[+row.dataset.i]; r.p = r2(Math.max(0, pNum(el.value) || 0)); row.querySelector('.v').textContent = brl2(r.q * r.p); totals(); }
});
$('#b3All').onclick = () => { rows.forEach(r => r.on = true); render(); };
$('#b3None').onclick = () => { rows.forEach(r => r.on = false); render(); };
$('#b3Save').onclick = save;
$('#b3Cancel').onclick = () => { rows = []; files = []; slot.mov = []; slot.pos = []; showSlots(); $('#b3Rev').hidden = true; $('#b3Msg').textContent = ''; fechar(); };

// Para testes automatizados.
window.PIB3 = { parseRows, ticker, pNum, pDate };
})();
