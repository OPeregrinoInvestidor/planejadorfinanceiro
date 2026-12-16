/* Lançar várias compras e vendas de ações de uma vez, na página Investimentos.
   Para quem tem muitas compras a preços diferentes (e às vezes já controla tudo numa planilha):
   - a pessoa cola a lista (do Excel, do Google Planilhas ou digitada, uma compra por linha: código, quantidade, preço e data)
     ou escolhe a planilha dela (Excel ou CSV), ou baixa um modelo para preencher;
   - o site lê na hora, mostra cada lançamento, o que não entendeu (com o número da linha) e o resumo por ativo:
     quantidade, preço médio e total pago;
   - só o que a pessoa confirmar entra em S.lanc, como se tivesse sido lançado à mão. Tudo é lido no navegador.
   Funciona no Brasil (ações, FIIs, ETFs e BDRs da B3, e ações dos EUA pelo código, como AAPL) e fora dele (ações dos EUA).
   Depende de window.PI, exposto no fim do script principal de index.html. */
(() => {
'use strict';
const PI = window.PI, host = document.getElementById('loteInv');
if (!PI || !host) return;
const LOC = window.PI_LOC || { pais: 'BR', lang: 'pt-BR' }, BR = LOC.pais === 'BR', EN = !!LOC.en;
const T = window.T || (s => s);
const tl = window.t || ((s, ...a) => s.reduce((r, x, i) => r + x + (i < a.length ? a[i] : ''), ''));
const esc = PI.esc, brl2 = PI.brl2, fin = PI.fin || (v => String(v));
const usd2 = PI.usd2 || (v => (+v || 0).toLocaleString(LOC.lang, { style: 'currency', currency: 'USD' }));
const fxNow = PI.fxNow || (() => 1);

/* ---------- leitura ---------- */
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const p2 = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const todayISO = () => isoOf(new Date());
const r2 = v => Math.round(v * 100) / 100;
const r6 = v => Math.round(v * 1e6) / 1e6;
const fin2 = v => (+v || 0).toLocaleString(LOC.lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = iso => { const [y, m, d] = iso.split('-'); return EN ? `${m}/${d}/${y}` : `${d}/${m}/${y}`; };

function ymd(y, m, d) {
  if (y < 100) y += 2000;
  if (!(y >= 1990 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  const x = new Date(y, m - 1, d);
  return x.getMonth() === m - 1 ? `${y}-${p2(m)}-${p2(d)}` : null;
}
/* Datas: 15/03/2024, 15/3/24, 15-03-2024, 15.03.2024, 2024-03-15 (fora do Brasil, 03/15/2024). Também aceita "hoje". */
function pDate(v) {
  if (v instanceof Date) return isNaN(v) ? null : isoOf(v);
  if (typeof v === 'number') {
    if (v > 20000 && v < 80000) { const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 864e5); return ymd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); }
    return null;
  }
  const s = String(v ?? '').trim(); let m;
  if (/^(hoje|today)$/i.test(s)) return todayISO();
  if ((m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))) return ymd(+m[1], +m[2], +m[3]);
  if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})$/))) return EN ? ymd(+m[3], +m[1], +m[2]) : ymd(+m[3], +m[2], +m[1]);
  return null;
}
/* Números: 1.234,56 · R$ 32,50 · 32.50 · 1,234.56 (EUA) · 100. */
function pNum(v) {
  if (typeof v === 'number') return isFinite(v) ? v : NaN;
  let s = String(v ?? '').trim();
  if (!/\d/.test(s)) return NaN;
  const neg = /^\(|^-|^(R|US)?\$\s*-/.test(s);
  s = s.replace(/[^\d.,]/g, '');
  if (EN && /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
  const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
  if (lc >= 0 && ld >= 0) s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (lc >= 0) s = s.match(/,/g).length > 1 ? s.replace(/,/g, '') : s.replace(',', '.');
  else if (ld >= 0 && !EN && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return isFinite(n) ? (neg ? -n : n) : NaN;
}
const isNum = s => /^\(?-?\s*(r\$|us\$|\$)?\s*-?[\d.,]*\d[\d.,]*\)?$/i.test(String(s).trim());

/* Código: PETR4, BOVA11, AAPL34, TAEE11 (o fracionário PETR4F vira PETR4). Ações dos EUA: AAPL, VOO, BRK.B. */
function tickerBR(s) {
  const t = String(s ?? '').trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9]{3}\d{1,2}F?$/.test(t)) return '';
  return /^[A-Z0-9]{4}\d{1,2}F$/.test(t) ? t.slice(0, -1) : t;
}
const PALAVRAS = new Set(['a', 'as', 'o', 'os', 'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'por', 'e', 'x', 'com', 'cada', 'un', 'und', 'unid', 'qtd', 'qtde', 'cotas', 'cota', 'acoes', 'acao', 'pago', 'paguei', 'preco', 'pm', 'medio', 'valor', 'dia', 'data', 'rs', 'us',
  'at', 'on', 'of', 'for', 'each', 'shares', 'share', 'stock', 'stocks', 'price', 'paid', 'and', 'the', 'in', 'my', 'usd', 'brl', 'total', 'tot', 'fii', 'fiis', 'etf', 'etfs', 'bdr', 'bdrs', 'eua', 'usa']);
function tickerUS(s) {
  const t = String(s ?? '').trim();
  if (PALAVRAS.has(norm(t))) return '';
  return /^[A-Za-z]{1,5}([.-][A-Za-z])?$/.test(t) ? t.toUpperCase().replace('-', '.') : '';
}
const OP_C = /^(c|compra|comprei|comprado|buy|bought|b)$/, OP_V = /^(v|venda|vendi|vendido|sell|sold|s)$/;
function opOf(s, curto) {
  const n = norm(s);
  if (!n) return '';
  if (n.length === 1 && !curto) return '';
  return OP_C.test(n) ? 'c' : OP_V.test(n) ? 'v' : '';
}

/* Cabeçalho de planilha: Código | Data | Quantidade | Preço | Total | Operação (em qualquer ordem, com outros nomes parecidos). */
const COLS = [
  ['tot', h => /\btotal\b|valor (da operacao|investido|liquido|bruto)|amount|valor total/.test(h)],
  ['p', h => /preco|price|\bpm\b|cotacao|valor unit|unitario|custo medio/.test(h)],
  ['v', h => /^valor\b|valor pago|\bpago\b|paid|cost|custo/.test(h)],
  ['q', h => /quant|\bqtd|\bqtde|shares|quantity|^cotas?$|^qty/.test(h)],
  ['dt', h => /data|date|^dia$/.test(h)],
  ['op', h => /operacao|^tipo|c\/v|compra\/venda|side|^type|natureza|movimentacao/.test(h)],
  ['tk', h => /codigo|ticker|ativo|^acao|papel|symbol|stock|produto|^nome/.test(h)]
];
function headerOf(cells) {
  const h = cells.map(norm), map = {};
  h.forEach((x, i) => { if (!x) return; for (const [k, f] of COLS) if (f(x) && map[k] == null) { map[k] = i; break; } });
  return map.tk != null && map.q != null && (map.p != null || map.v != null || map.tot != null) ? map : null;
}
function cellsOf(line) {
  if (line.includes('\t')) return line.split('\t');
  if (line.includes(';')) return line.split(';');
  if (!/\s/.test(line.trim()) && (line.match(/,/g) || []).length >= 2) return line.split(',');
  return line.trim().split(/\s+/);
}

/* Lê o texto todo: uma linha por lançamento. vTotal: "o valor da linha é o total pago" (senão é o preço por ação). */
function parse(text, vTotal) {
  const lines = String(text || '').split(/\r?\n/);
  let hdr = null;
  const out = [], bad = [];
  lines.forEach((raw, idx) => {
    const line = raw.replace(/ /g, ' ');
    if (!line.trim() || /^\s*(#|\/\/)/.test(line)) return;
    const cells = cellsOf(line);
    if (!hdr && !out.length && !bad.length) { const h = headerOf(cells); if (h) { hdr = h; return; } }
    const r = hdr ? fromHeader(cells, hdr, vTotal) : fromFree(cells, vTotal);
    r.ln = idx + 1; r.raw = line.trim();
    (r.err ? bad : out).push(r);
  });
  return { rows: out, bad, hdr: !!hdr };
}
function tkOf(s) {
  const parts = String(s ?? '').trim().split(/\s+-\s+|\s+/);
  for (const p of parts) { const t = tickerBR(p); if (t) return { tk: t, us: false }; }
  if (!BR || !parts.some(p => /\d/.test(p))) for (const p of parts) { const t = tickerUS(p); if (t) return { tk: t, us: true }; }
  return null;
}
function finish(r, n, vTotal, tot) {
  // n: números na ordem em que vieram (sem cabeçalho); tot: total explícito
  if (!r.tk) return { err: T('Não achei o código da ação.') };
  let q = r.q, p = r.p;
  if (q == null && n.length) q = n.shift();
  if (p == null && tot == null && n.length) {
    if (n.length >= 2 && q && Math.abs(q * n[0] - n[1]) <= Math.max(0.05, n[1] * 0.01)) { p = n[0]; }
    else if (n.length >= 2 && q && Math.abs(q * n[1] - n[0]) <= Math.max(0.05, n[0] * 0.01)) { p = n[1]; }
    else if (vTotal) tot = n.shift(); else p = n.shift();
  }
  if (q != null && q < 0) { q = -q; r.op = r.op || 'v'; }
  if (p != null && p < 0) p = -p;
  if (tot != null && tot < 0) tot = -tot;
  if (!(q > 0)) return { err: T('Falta a quantidade.') };
  if (p == null && tot != null) p = tot / q;
  if (!(p > 0)) return { err: r.hdr ? T('Falta o preço pago.') : T('Falta a quantidade ou o preço pago (escreva os dois em números).') };
  r.q = r6(q); r.p = r6(p); r.op = r.op || 'c';
  if (!r.dt) { r.dt = todayISO(); r.why = T('Sem data: entra com a data de hoje.'); }
  else if (r.dt > todayISO()) return { err: T('A data está no futuro.') };
  return r;
}
/* Texto livre, em qualquer ordem: "PETR4 100 32,50 15/03/2024", "15/03/2024 PETR4 R$ 32,50 100 ações", "32,50 PETR4 100"...
   O código, a data e "compra/venda" são achados onde estiverem. Os números ganham papel pelas palavras ao redor:
   "100 ações", "qtd 100", "100 x 32,50" (quantidade); "R$ 32,50", "a 32,50", "por 32,50", "pm 32,50" (valor); "total 3250" (total).
   Sem palavras, no Brasil a quantidade é o número inteiro; se os dois forem inteiros, vale a ordem (quantidade e depois o preço). */
const W_Q_DEPOIS = /^(acoes|acao|cotas|cota|shares|share|un|und|unid|unidades|papeis|qtd)$/;
const W_Q_ANTES = /^(qtd|qtde|quantidade|qty|quantity|comprei|vendi)$/;
const W_V_ANTES = /^(a|por|preco|pm|at|@|valor|cada|r\$|us\$|\$|pago|paguei|custou|price|paid|medio)$/;
function fromFree(cells, vTotal) {
  const r = { tk: '', us: false, dt: null, op: '' }, n = [];
  const toks = cells.flatMap(c => String(c).trim().split(/\s+/)).map(x => x.replace(/[,:;]$/, '')).filter(Boolean);
  const nz = toks.map(norm);
  for (let i = 0; i < toks.length; i++) {
    const s = toks[i];
    if (/^(r\$|us\$|\$|@)$/i.test(s)) continue;
    let d = pDate(s);
    if (!d && /^\d{1,2}\/\d{1,2}$/.test(s)) { // 15/03 sem o ano: este ano (ou o passado, se ainda não chegou)
      const [x, y] = s.split('/').map(Number), [dd, mm] = EN ? [y, x] : [x, y], ano = new Date().getFullYear();
      d = ymd(ano, mm, dd); if (d && d > todayISO()) d = ymd(ano - 1, mm, dd);
      if (!d) return { err: T('Não entendi a data.') };
    }
    if (d) { r.dt = r.dt || d; continue; }
    if (/^\d{1,4}[-/.]\d{1,2}[-/.]\d{2,4}$/.test(s)) return { err: T('Não entendi a data.') };
    if (/^(total|tot)$/.test(nz[i])) continue;
    const op = opOf(s, BR);
    if (op && !r.op) { r.op = op; continue; }
    if (isNum(s)) {
      const v = pNum(s);
      if (isNaN(v)) continue;
      const antes = nz[i - 1] || '', depois = nz[i + 1] || '';
      let tag = '';
      if (/^(total|tot)$/.test(antes)) tag = 't';
      else if (/^(r\$|us\$|\$)/i.test(s)) tag = 'v';
      else if (W_Q_DEPOIS.test(depois) || depois === 'x' || W_Q_ANTES.test(antes)) tag = 'q';
      else if (W_V_ANTES.test(antes) || antes === 'x') tag = 'v';
      n.push({ v, tag });
      continue;
    }
    if (!r.tk) { const b = tickerBR(s); if (b) { r.tk = b; r.us = false; continue; } }
  }
  if (!r.tk) for (const s of toks) { if (pDate(s) || isNum(s) || opOf(s, BR)) continue; const u = tickerUS(s); if (u) { r.tk = u; r.us = true; break; } }
  if (!BR && r.tk) r.us = true;
  if (!r.tk) return { err: T('Não achei o código da ação.') };
  // dá papel aos números
  const pega = t => { const i = n.findIndex(x => x.tag === t); return i < 0 ? null : n.splice(i, 1)[0].v; };
  let q = pega('q'), tot = pega('t'), v = pega('v'), v2 = pega('v');
  if (v2 != null && tot == null) { // dois valores com R$: o maior é o total
    if (v2 > v) tot = v2; else { tot = v; v = v2; }
  }
  const livres = n.map(x => x.v);
  let p0 = null;
  let duvida = false;
  // Três números sem palavras: o que é o produto dos outros dois é o total (ex.: 3250 32,50 100).
  if (q == null && tot == null && v == null && livres.length >= 3) {
    const L = livres;
    achou: for (let k = 0; k < L.length; k++) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      if (k === i || k === j || Math.abs(L[i] * L[j] - L[k]) > Math.max(0.05, L[k] * 0.01)) continue;
      let [a, b] = [L[i], L[j]];
      if (BR && !r.us && a % 1 && !(b % 1)) [a, b] = [b, a];
      q = a; p0 = b; tot = L[k];
      livres.length = 0;
      break achou;
    }
  }
  if (q == null && livres.length) {
    if (BR && !r.us && livres.length >= 2 && livres[0] % 1 && !(livres[1] % 1)) q = livres.splice(1, 1)[0]; // a quantidade é o inteiro
    else if (BR && !r.us && v != null && livres.length === 1) q = livres.shift();
    else { if (livres.length >= 2 && !(livres[0] % 1) && !(livres[1] % 1) && v == null && tot == null) duvida = true; q = livres.shift(); }
  }
  let p = p0;
  if (v != null) { if (vTotal && tot == null) tot = v; else p = v; }
  if (p == null && tot == null && livres.length) {
    if (livres.length >= 2 && q && Math.abs(q * livres[0] - livres[1]) <= Math.max(0.05, livres[1] * 0.01)) { p = livres[0]; duvida = false; }
    else if (livres.length >= 2 && q && Math.abs(q * livres[1] - livres[0]) <= Math.max(0.05, livres[0] * 0.01)) { p = livres[1]; duvida = false; }
    else if (vTotal) tot = livres.shift(); else p = livres.shift();
  } else if (p == null && tot != null && livres.length && !vTotal) p = livres.shift();
  r.q = q; r.p = p;
  const out = finish(r, [], vTotal, tot);
  if (!out.err && duvida) out.why = (out.why ? out.why + ' ' : '') + tl`Confira: entendi ${fin(out.q)} ${un(out.tk, out.q, out.us)} a ${(out.us && BR ? usd2 : brl2)(out.p)} cada. Se for o contrário, escreva "ações" depois da quantidade.`;
  return out;
}
function fromHeader(c, h, vTotal) {
  const at = k => h[k] != null ? c[h[k]] : undefined;
  const t = tkOf(at('tk')), r = { tk: t ? t.tk : '', us: t ? (t.us || !BR) : false, dt: at('dt') != null && String(at('dt')).trim() ? pDate(String(at('dt')).trim()) : null, op: '', hdr: true };
  if (at('dt') != null && String(at('dt')).trim() && !r.dt) return { err: T('Não entendi a data.') };
  if (at('op') != null) r.op = opOf(at('op'), true) || (/vend|sell|debito/.test(norm(at('op'))) ? 'v' : /compr|buy|credito/.test(norm(at('op'))) ? 'c' : '');
  const num = k => { const v = at(k); if (v == null || String(v).trim() === '') return null; const x = pNum(v); return isNaN(x) ? null : x; };
  r.q = num('q'); r.p = num('p');
  let tot = num('tot');
  const v = num('v');
  if (v != null) { if (r.p == null && tot == null) { if (vTotal) tot = v; else r.p = v; } else if (r.p != null && tot == null) tot = v; }
  if (r.p == null && tot == null && r.q != null) return { err: T('Falta o preço pago.') };
  if (r.q == null) return { err: T('Falta a quantidade.') };
  return finish(r, [], vTotal, tot);
}

/* ---------- tela ---------- */
const css = document.createElement('style');
css.textContent = `
.iacts{flex-basis:100%;display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.iacts #impB3{flex-basis:auto}
#loteInv .open{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:6px 14px;font-size:15px;font-weight:700;border-radius:10px}
#loteInv .open svg,.lnk-lote svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
button.lnk-lote{background:none;border:0;color:var(--pine2);text-decoration:underline;padding:0;min-height:0;font:inherit;font-weight:700;cursor:pointer}
#ltD{border:0;border-radius:18px;padding:0;width:min(880px,calc(100vw - 24px));max-height:calc(100dvh - 24px);background:var(--bg);color:var(--ink);box-shadow:0 20px 48px rgba(0,0,0,.3)}
#ltD::backdrop{background:rgba(0,0,0,.45)}
#ltD .dh{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:14px 12px 0 20px}#ltD .dh h3{margin:0;font-size:19px}
#ltD .ib{display:grid;gap:12px;padding:8px 20px 20px}
#ltD .ib>p{margin:0}
#ltD textarea{width:100%;min-height:150px;max-height:40vh;resize:vertical;font:15px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);box-sizing:border-box}
#ltD .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#ltD .row button{min-height:40px;padding:6px 12px;font-size:14px}
#ltD .modo{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-size:14px}
#ltD .modo label{display:inline-flex;align-items:center;gap:6px;font-weight:600;cursor:pointer}
#ltD .modo input{width:18px;height:18px;min-height:0;margin:0;accent-color:var(--pine2)}
#ltD .ex{margin:0;font-size:14px;color:var(--mut)}#ltD .ex code{font-size:13px;background:var(--card);border:1px solid var(--line);border-radius:6px;padding:1px 5px;white-space:nowrap}
#ltD .bad{margin:0;padding:10px 12px 10px 30px;border-radius:12px;background:var(--card);border:1px solid var(--red);font-size:14px}
#ltD .bad li{margin:3px 0}#ltD .bad b{color:var(--red)}#ltD .bad code{font-size:13px;word-break:break-all}
#ltD .sum{display:grid;gap:8px;padding:12px;border-radius:14px;border:1px solid var(--pine2);background:var(--card)}
#ltD .sum h4{margin:0;font-size:16px}
#ltD .st{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
#ltD .st th{font-size:12px;text-transform:uppercase;letter-spacing:.03em;color:var(--mut);font-weight:700;text-align:right;padding:4px 8px;border-bottom:1px solid var(--line)}
#ltD .st td{text-align:right;padding:6px 8px;border-bottom:1px solid var(--line);white-space:nowrap}
#ltD .st th:first-child,#ltD .st td:first-child{text-align:left}
#ltD .st td:first-child{font-weight:800}
#ltD .st tfoot td{font-weight:800;border-bottom:0}
#ltD .sw{overflow:auto}
#ltD .grand{margin:0;font-size:15px}
#ltD .list{display:grid;gap:6px;max-height:min(360px,40vh);overflow:auto;padding:2px}
#ltD .ir{display:grid;grid-template-columns:28px 88px 72px minmax(70px,1fr) 100px 110px 120px;gap:4px 10px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 10px;font-size:15px}
#ltD .ir.off{opacity:.55}
#ltD .ir input{width:22px;height:22px;min-height:22px;margin:0;accent-color:var(--pine2)}
#ltD .ir .d{font-size:14px;color:var(--mut);font-variant-numeric:tabular-nums}
#ltD .ir .tg{justify-self:start;margin:0;white-space:nowrap}
#ltD .ir .tg.cp{--k:var(--pine2)}#ltD .ir .tg.vd{--k:var(--red)}
#ltD .ir .tk{font-weight:700;white-space:nowrap}
#ltD .ir .n{text-align:right;font-variant-numeric:tabular-nums}
#ltD .ir .v{font-weight:700;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
#ltD .ir small{grid-column:2/-1;font-size:13px;color:var(--mut)}
#ltD .act{display:flex;flex-wrap:wrap;gap:8px;position:sticky;bottom:0;background:var(--bg);padding-top:6px}
@media (max-width:700px){
  #ltD .ir{grid-template-columns:28px 70px minmax(0,1fr) 110px}
  #ltD .ir .tg{grid-column:2;grid-row:1}#ltD .ir .tk{grid-column:3;grid-row:1}#ltD .ir .v{grid-column:4;grid-row:1}
  #ltD .ir .d{grid-column:2;grid-row:2;font-size:13px}#ltD .ir .n.q{grid-column:3;grid-row:2;text-align:left}#ltD .ir .n.p{grid-column:4;grid-row:2}
  #ltD .ir .n{white-space:nowrap}
  #ltD .st{font-size:13px}#ltD .st th{font-size:11px;padding:4px}#ltD .st td{padding:6px 4px}
  #ltD .st .hm{display:none}}
body.discreto #ltD :is(.ir .v,.ir .n.p,.st td:not(:first-child),.grand b){filter:blur(7px)}`;
document.head.appendChild(css);

const ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>';
const EXEMPLO = BR ? 'PETR4 100 32,50 15/03/2024\nITSA4 200 9,80 02/05/2024\nPETR4 50 35,10 10/06/2024\nvenda ITSA4 50 11,20 01/10/2024' : 'AAPL 10 150.25 03/15/2024\nVOO 5 420.10 05/02/2024\nAAPL 4 182.00 06/10/2024\nsell VOO 2 470.00 10/01/2024';
const ex1 = BR ? 'PETR4 100 32,50 15/03/2024' : 'AAPL 10 150.25 03/15/2024', ex2 = BR ? 'venda ITSA4 50 11,20 01/10/2024' : 'sell VOO 2 470.00 10/01/2024';

host.innerHTML = `<button type="button" class="open" id="ltOpen">${ICO}<span>Lançar várias de uma vez</span></button>`;
const dlg = document.createElement('dialog');
dlg.id = 'ltD'; dlg.setAttribute('aria-labelledby', 'ltT');
dlg.innerHTML = `<div class="dh"><h3 id="ltT">Lançar várias compras de uma vez</h3><button type="button" class="x" id="ltX" aria-label="Fechar">×</button></div>
<div class="ib">
  <p class="note" style="margin:0">Cole a sua lista ou escreva uma compra por linha: código, quantidade, preço pago e data, na ordem que quiser. Pode copiar direto da sua planilha (Excel ou Google Planilhas), com ou sem a linha de títulos.</p>
  <p class="ex"><span>Exemplo:</span> <code translate="no">${esc(ex1)}</code> · <span>para venda, comece com</span> <code translate="no">${BR ? 'venda' : 'sell'}</code></p>
  <textarea id="ltTx" spellcheck="false" autocomplete="off" aria-label="Lista de compras e vendas" placeholder="${esc(EXEMPLO)}"></textarea>
  <div class="modo" role="radiogroup" aria-label="O valor de cada linha é"><span>O valor de cada linha é:</span>
    <label><input type="radio" name="ltM" value="p" checked><span>Preço por ação</span></label>
    <label><input type="radio" name="ltM" value="t"><span>Total pago</span></label></div>
  <div class="row"><button type="button" id="ltFile">Escolher planilha (Excel ou CSV)</button><button type="button" id="ltModelo">Baixar modelo de planilha</button></div>
  <input type="file" id="ltF" accept=".xlsx,.xls,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/plain" hidden>
  <p class="note" id="ltMsg" role="status" aria-live="polite" style="margin:0"></p>
  <ul class="bad" id="ltBad" hidden></ul>
  <div class="sum" id="ltSum" hidden><h4>Resumo por ativo</h4><div class="sw"><table class="st"><thead><tr><th>${EN ? 'Holding' : 'Ativo'}</th><th>Comprou</th><th>Preço médio</th><th>Total pago</th><th class="hm">Vendeu</th></tr></thead><tbody id="ltSB"></tbody></table></div><p class="grand" id="ltG"></p></div>
  <div class="list" id="ltList" hidden></div>
  <div class="act"><button type="button" class="pri" id="ltSave" disabled>Cole ou escreva as compras acima</button><button type="button" id="ltCancel">Cancelar</button></div>
</div>`;
host.appendChild(dlg);
const $ = s => dlg.querySelector(s);

let rows = [], tm;
const vTotal = () => dlg.querySelector('input[name="ltM"]:checked').value === 't';
const money = r => r.us && BR ? usd2 : brl2;
const un = (tk, q, us) => us ? (q === 1 ? T('ação') : T('ações')) : /11$/.test(tk) ? (q === 1 ? T('cota') : T('cotas')) : (q === 1 ? T('ação') : T('ações'));

/* O que já está lançado igual (mesmo código, operação, quantidade, preço e data) aparece desmarcado. */
function marcarRepetidos() {
  const pool = (PI.S.lanc || []).filter(l => l.t === 'acao').map(l => ({ tk: (l.tk || '').toUpperCase(), d: l.d, q: +l.q || 0, p: +l.p || 0, op: l.op || 'c' }));
  for (const r of rows) {
    const i = pool.findIndex(x => x.tk === r.tk && x.op === r.op && x.d === r.dt && Math.abs(x.q - r.q) < 1e-6 && Math.abs(x.p - r.p) <= Math.max(0.01, r.p * 0.005));
    if (i >= 0) { pool.splice(i, 1); r.on = false; r.why = T('Parece já lançado (mesmo ativo, data, quantidade e preço). Marque se for outra compra.'); }
  }
}

function update(keep) {
  const prev = keep ? new Map(rows.map(r => [r.ln + '|' + r.raw, r.on])) : null;
  const res = parse($('#ltTx').value, vTotal());
  rows = res.rows.map(r => ({ ...r, on: true }));
  marcarRepetidos();
  if (prev) for (const r of rows) { const k = r.ln + '|' + r.raw; if (prev.has(k)) r.on = prev.get(k); }
  rows.sort((a, b) => a.dt.localeCompare(b.dt) || a.tk.localeCompare(b.tk) || a.ln - b.ln);
  // linhas com problema
  const bad = res.bad;
  $('#ltBad').innerHTML = bad.length ? `<li><b>${esc(bad.length === 1 ? T('1 linha não entrou. Corrija no texto acima:') : tl`${bad.length} linhas não entraram. Corrija no texto acima:`)}</b></li>` +
    bad.slice(0, 8).map(b => `<li>${esc(tl`Linha ${b.ln}`)}: <code translate="no">${esc(b.raw.slice(0, 60))}</code> · ${esc(b.err)}</li>`).join('') + (bad.length > 8 ? `<li>${esc(tl`e mais ${bad.length - 8}...`)}</li>` : '') : '';
  $('#ltBad').hidden = !bad.length;
  render();
}

function render() {
  $('#ltList').innerHTML = rows.map((r, i) => {
    const m = money(r), vd = r.op === 'v';
    return `<div class="ir${r.on ? '' : ' off'}" data-i="${i}">
    <input type="checkbox"${r.on ? ' checked' : ''} aria-label="${esc(tl`Lançar ${r.tk}`)}">
    <span class="d">${esc(fmtDate(r.dt))}</span>
    <span class="tg ${vd ? 'vd' : 'cp'}">${esc(vd ? T('Venda') : T('Compra'))}</span>
    <span class="tk" translate="no">${esc(r.tk)}${r.us && BR ? ' <small style="grid-column:auto;font-size:12px">EUA</small>' : ''}</span>
    <span class="n q">${esc(fin(r.q))} ${esc(un(r.tk, r.q, r.us))}</span>
    <span class="n p">${esc(m(r.p))}</span>
    <span class="v">${vd ? '−' : ''}${esc(m(r.q * r.p))}</span>
    ${r.why ? `<small>${esc(r.why)}</small>` : ''}</div>`;
  }).join('');
  $('#ltList').hidden = !rows.length;
  totals();
}

/* O totalizador: por ativo, quanto comprou, o preço médio dessas compras e o total pago. */
function totals() {
  const on = rows.filter(r => r.on), A = {};
  for (const r of on) {
    const k = (r.us ? 'US:' : '') + r.tk, a = A[k] || (A[k] = { tk: r.tk, us: r.us, qc: 0, vc: 0, qv: 0, vv: 0 });
    if (r.op === 'v') { a.qv += r.q; a.vv += r.q * r.p; } else { a.qc += r.q; a.vc += r.q * r.p; }
  }
  const L = Object.values(A).sort((a, b) => b.vc - a.vc || a.tk.localeCompare(b.tk));
  $('#ltSB').innerHTML = L.map(a => {
    const m = a.us && BR ? usd2 : brl2;
    return `<tr><td translate="no">${esc(a.tk)}</td><td>${a.qc ? esc(fin(r6(a.qc))) : '—'}</td><td>${a.qc ? esc(m(a.vc / a.qc)) : '—'}</td><td>${a.qc ? esc(m(a.vc)) : '—'}</td><td class="hm">${a.qv ? esc(fin(r6(a.qv))) : '—'}</td></tr>`;
  }).join('');
  const nc = on.filter(r => r.op !== 'v').length, nv = on.length - nc;
  const totBR = L.filter(a => !(a.us && BR)).reduce((s, a) => s + a.vc, 0), totUS = L.filter(a => a.us && BR).reduce((s, a) => s + a.vc, 0);
  const partes = [totBR || !totUS ? brl2(totBR) : '', totUS ? usd2(totUS) : ''].filter(Boolean).join(' + ');
  $('#ltG').innerHTML = on.length ? `${esc(T('Total pago nas compras:'))} <b>${esc(partes)}</b> · ${esc(nc === 1 ? T('1 compra') : tl`${nc} compras`)}${nv ? ' · ' + esc(nv === 1 ? T('1 venda') : tl`${nv} vendas`) : ''} · ${esc(L.length === 1 ? T('1 ativo') : tl`${L.length} ativos`)}` : '';
  $('#ltSum').hidden = !on.length;
  const b = $('#ltSave');
  b.disabled = !on.length;
  b.textContent = on.length ? (on.length === 1 ? T('Lançar 1 lançamento') : tl`Lançar ${on.length} lançamentos`) : rows.length ? T('Marque os lançamentos para salvar') : T('Cole ou escreva as compras acima');
}

function save() {
  const sel = rows.filter(r => r.on);
  if (!sel.length) return;
  PI.snapshotUndo(sel.length === 1 ? T('1 lançamento feito de uma vez.') : tl`${sel.length} lançamentos feitos de uma vez.`);
  const S = PI.S;
  S.lanc = S.lanc || [];
  const fx = fxNow();
  for (const r of sel) {
    const l = { id: PI.nid(), t: 'acao', d: r.dt, tk: r.tk, q: r6(r.q), p: r6(r.p) };
    if (r.us) { l.m = 'us'; if (BR) l.fx = fx; }
    if (r.op === 'v') l.op = 'v';
    S.lanc.push(l);
  }
  PI.touched();
  limpar();
  fechar();
  PI.renderInv();
  if (PI.refreshQuotes) PI.refreshQuotes();
}

function limpar() { $('#ltTx').value = ''; rows = []; $('#ltMsg').textContent = ''; update(); }

/* Planilha: lê a primeira aba que tenha dados e põe no campo de texto, onde a pessoa pode conferir e corrigir. */
async function lerArquivo(f) {
  if (!f) return;
  if (f.size > 10 * 1024 * 1024) { $('#ltMsg').textContent = T('Arquivo grande demais.'); return; }
  $('#ltMsg').textContent = T('Lendo a planilha...');
  try {
    let linhas;
    if (/\.(csv|txt)$/i.test(f.name) || /^text\//.test(f.type)) {
      linhas = (await f.text()).split(/\r?\n/);
    } else {
      if (!window.XLSX) await PI.load('vendor/xlsx.full.min.js');
      const wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true });
      let best = null;
      for (const nm of wb.SheetNames) {
        const a = XLSX.utils.sheet_to_json(wb.Sheets[nm], { header: 1, raw: true, defval: '' }).filter(r => r.some(c => String(c).trim() !== ''));
        if (!a.length) continue;
        const hi = a.slice(0, 20).findIndex(r => headerOf(r.map(String)));
        if (hi >= 0) { best = a.slice(hi); break; }
        if (!best) best = a;
      }
      const cel = c => c instanceof Date ? fmtDate(isoOf(new Date(c.getTime() + c.getTimezoneOffset() * 6e4 + 12 * 36e5))) : typeof c === 'number' ? (+c.toFixed(6)).toLocaleString(LOC.lang, { maximumFractionDigits: 6, useGrouping: false }) : String(c).replace(/[\t\r\n]+/g, ' ').trim();
      linhas = (best || []).map(r => r.map(cel).join('\t'));
    }
    const t = linhas.filter(l => l.trim()).join('\n');
    $('#ltTx').value = t;
    update();
    $('#ltMsg').textContent = rows.length ? tl`${f.name}: ${rows.length} lançamentos lidos. Confira abaixo.` : tl`Não encontrei compras em ${f.name}. Confira se a planilha tem as colunas código, quantidade e preço.`;
  } catch (e) {
    $('#ltMsg').textContent = tl`Não consegui ler ${f.name}. Salve como Excel (.xlsx) ou CSV e tente de novo.`;
  }
}

/* Modelo: uma planilha pronta com as colunas que o site entende e duas linhas de exemplo. */
async function modelo() {
  const H = BR ? ['Código', 'Data', 'Quantidade', 'Preço', 'Operação'] : ['Ticker', 'Date', 'Quantity', 'Price', 'Type'];
  const L = BR ? [['PETR4', '15/03/2024', 100, 32.5, 'Compra'], ['ITSA4', '02/05/2024', 200, 9.8, 'Compra'], ['ITSA4', '01/10/2024', 50, 11.2, 'Venda']]
               : [['AAPL', '03/15/2024', 10, 150.25, 'Buy'], ['VOO', '05/02/2024', 5, 420.1, 'Buy'], ['VOO', '10/01/2024', 2, 470, 'Sell']];
  try {
    if (!window.XLSX) await PI.load('vendor/xlsx.full.min.js');
    const ws = XLSX.utils.aoa_to_sheet([H, ...L]);
    ws['!cols'] = [{ wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 10 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, BR ? 'Lançamentos' : 'Trades');
    XLSX.writeFile(wb, BR ? 'modelo-lancamentos-peregrino.xlsx' : 'peregrino-trades-template.xlsx');
  } catch (e) {
    const csv = [H, ...L].map(r => r.map(c => typeof c === 'number' ? fin(c) : c).join(';')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    a.download = BR ? 'modelo-lancamentos-peregrino.csv' : 'peregrino-trades-template.csv';
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
}

const abrir = () => { dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); setTimeout(() => $('#ltTx').focus(), 30); };
const fechar = () => { dlg.close ? dlg.close() : dlg.removeAttribute('open'); };
host.querySelector('#ltOpen').onclick = abrir;
document.addEventListener('click', e => { if (e.target.closest('[data-lote]')) { e.preventDefault(); abrir(); } });
$('#ltX').onclick = fechar;
dlg.addEventListener('click', e => { if (e.target === dlg) fechar(); });
$('#ltTx').addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => update(true), 250); });
dlg.querySelectorAll('input[name="ltM"]').forEach(el => el.addEventListener('change', () => update(true)));
$('#ltFile').onclick = () => $('#ltF').click();
$('#ltF').onchange = e => { const f = e.target.files[0]; e.target.value = ''; lerArquivo(f); };
$('#ltTx').addEventListener('dragover', e => e.preventDefault());
$('#ltTx').addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) { e.preventDefault(); lerArquivo(f); } });
$('#ltModelo').onclick = modelo;
$('#ltList').addEventListener('change', e => {
  const row = e.target.closest('.ir'); if (!row) return;
  const r = rows[+row.dataset.i]; r.on = e.target.checked; row.classList.toggle('off', !r.on); totals();
});
$('#ltSave').onclick = save;
$('#ltCancel').onclick = () => { limpar(); fechar(); };

// Para testes automatizados.
window.PILote = { parse, pDate, pNum, tickerBR, tickerUS };
})();
