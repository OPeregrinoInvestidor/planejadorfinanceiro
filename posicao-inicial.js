/* Lançar a posição atual (a carteira que a pessoa já tem), com o preço médio, na página Investimentos.
   Para quem herdou a carteira, trocou de app ou começou a controlar agora e não quer lançar compra por compra:
   - Digitar: uma linha por ativo, com código, quantidade e preço médio (também dá para colar a lista da planilha);
   - Importar da B3 (só no Brasil): lê só a planilha de Posição da Área do Investidor, soma o mesmo ativo em várias corretoras
     e pede o preço médio de cada um (a B3 não informa o preço médio; se a planilha tiver uma coluna de preço médio, ele já vem preenchido).
   Cada ativo vira um lançamento comum em S.lanc, na data da posição, com pi:1 (aparece como "Posição inicial").
   Para a carteira é uma compra pelo preço médio, então as compras e vendas lançadas depois mudam a quantidade e o preço médio normalmente.
   Depende de window.PI (index.html); usa window.PIB3 (importar-b3.js) e window.PILote (lancar-lote.js) quando existem. */
(() => {
'use strict';
const PI = window.PI, host = document.getElementById('posInv');
if (!PI || !host) return;
const LOC = window.PI_LOC || { pais: 'BR', lang: 'pt-BR' }, BR = LOC.pais === 'BR', EN = !!LOC.en;
const T = window.T || (s => s);
const tl = window.t || ((s, ...a) => s.reduce((r, x, i) => r + x + (i < a.length ? a[i] : ''), ''));
const esc = PI.esc, brl2 = PI.brl2, fin = PI.fin || (v => String(v));
const usd2 = PI.usd2 || (v => (+v || 0).toLocaleString(LOC.lang, { style: 'currency', currency: 'USD' }));
const fxNow = PI.fxNow || (() => 1);
const p2 = n => String(n).padStart(2, '0');
const isoOf = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const todayISO = () => isoOf(new Date());
const r2 = v => Math.round(v * 100) / 100;
const r6 = v => Math.round(v * 1e6) / 1e6;
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const fin2 = v => (+v || 0).toLocaleString(LOC.lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* Números como a pessoa digita: 1.234,56 · R$ 32,50 · 32.50 · 100 (fora do Brasil, 1,234.56). */
function pNum(v) {
  if (window.PILote && PILote.pNum) return PILote.pNum(v);
  let s = String(v ?? '').trim();
  if (!/\d/.test(s)) return NaN;
  s = s.replace(/[^\d.,]/g, '');
  const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
  if (lc >= 0 && ld >= 0) s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (lc >= 0) s = s.replace(',', '.');
  const n = parseFloat(s);
  return isFinite(n) ? n : NaN;
}
/* Código: PETR4, BOVA11, AAPL34 (B3; PETR4F vira PETR4). Fora do Brasil, ou no Brasil sem número (AAPL, VOO), é ação dos EUA. */
function tkOf(s) {
  const t = String(s ?? '').trim().toUpperCase();
  if (!t) return null;
  const b = /^[A-Z][A-Z0-9]{3}\d{1,2}F?$/.test(t) ? (/^[A-Z0-9]{4}\d{1,2}F$/.test(t) ? t.slice(0, -1) : t) : '';
  if (b && BR) return { tk: b, us: false };
  if (/^[A-Z]{1,5}([.-][A-Z])?$/.test(t)) return { tk: t.replace('-', '.'), us: true };
  if (b) return { tk: b, us: true };
  return null;
}
const un = (tk, q, us) => !us && /11$/.test(tk) ? (q === 1 ? T('cota') : T('cotas')) : (q === 1 ? T('ação') : T('ações'));

/* ---------- tela ---------- */
const css = document.createElement('style');
css.textContent = `
#posInv .open{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:6px 14px;font-size:15px;font-weight:700;border-radius:10px}
#posInv .open svg,#piD .modos svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
button.lnk-pi{background:none;border:0;color:var(--pine2);text-decoration:underline;padding:0;min-height:0;font:inherit;font-weight:700;cursor:pointer}
#piD{border:0;border-radius:18px;padding:0;width:min(760px,calc(100vw - 24px));max-height:calc(100dvh - 24px);background:var(--bg);color:var(--ink);box-shadow:0 20px 48px rgba(0,0,0,.3)}
#piD::backdrop{background:rgba(0,0,0,.45)}
#piD .dh{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:14px 12px 0 20px}#piD .dh h3{margin:0;font-size:19px}
#piD .ib{display:grid;gap:12px;padding:8px 20px 20px}
#piD .ib p{margin:0}
#piD .modos{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#piD .modos button{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;align-items:center;text-align:left;min-height:56px;padding:10px 12px;border-radius:14px;border:2px solid var(--line);background:var(--card);color:var(--ink);font:inherit;cursor:pointer}
#piD .modos button b{font-size:15px}#piD .modos button span{grid-column:2;font-size:13px;color:var(--mut)}
#piD .modos button svg{grid-row:1/3;width:22px;height:22px;color:var(--pine2)}
#piD .modos button[aria-pressed="true"]{border-color:var(--pine2);background:var(--sky)}
#piD .dt{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px}
#piD .dt label{display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:15px}
#piD .dt input{min-height:40px;width:auto}
#piD .dt span{font-size:13px;color:var(--mut);flex:1 1 260px}
#piD .b3{display:grid;gap:8px;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--card)}
#piD .b3 ol{margin:0;padding-left:20px;font-size:14px}#piD .b3 li{margin:4px 0}#piD .b3 a{color:var(--pine2);font-weight:700}
#piD .b3 .drop{display:grid;place-items:center;gap:6px;text-align:center;border:2px dashed var(--line);border-radius:14px;padding:14px 10px;background:var(--bg);cursor:pointer}
#piD .b3 .drop.over{border-color:var(--pine2);background:var(--sky)}#piD .b3 .drop span{font-size:14px;color:var(--mut)}
#piD .b3 .how summary{cursor:pointer;font-weight:600;color:var(--pine2);min-height:32px;display:flex;align-items:center;font-size:14px}
#piD .b3.lido>p.note,#piD .b3.lido .how{display:none}#piD .b3.lido .drop{padding:8px}#piD .b3.lido .drop span{display:none}
#piD .msg{font-size:14px}#piD .msg:empty{display:none}#piD .msg.err{color:var(--red)}
#piD .tb{display:grid;gap:6px}
#piD .th,#piD .pr{display:grid;grid-template-columns:minmax(90px,1.1fr) minmax(80px,1fr) minmax(100px,1.2fr) minmax(100px,1fr) 36px;gap:6px 8px;align-items:center}
#piD .th{border:0;background:none;font-size:12px;text-transform:uppercase;letter-spacing:.03em;color:var(--mut);font-weight:700;padding:0 2px}
#piD .th span:nth-child(4){text-align:right}
#piD .pr{padding:6px;border:1px solid var(--line);border-radius:12px;background:var(--card)}
#piD .pr input{min-height:40px;padding:4px 8px;font-size:15px;width:100%;box-sizing:border-box}
#piD .pr input.tk{text-transform:uppercase;font-weight:700}
#piD .pr input.q,#piD .pr input.p{text-align:right}
#piD .pr .v{font-weight:700;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
#piD .pr .x{width:36px;height:36px;min-height:36px;padding:0}
#piD .pr small{grid-column:1/-1;font-size:13px;color:var(--mut);padding:0 2px}#piD .pr small.err{color:var(--red)}
#piD .pr label{display:grid;gap:2px;margin:0}#piD .pr label em{display:none;font-style:normal;font-size:12px;font-weight:700;color:var(--mut)}
#piD .add{justify-self:start;min-height:40px;padding:6px 14px;font-size:14px}
#piD .tot{margin:0;font-size:15px}
#piD .act{display:flex;flex-wrap:wrap;gap:8px;position:sticky;bottom:0;background:var(--bg);padding-top:6px}
@media (max-width:640px){
  #piD .modos{grid-template-columns:1fr}
  #piD .th{display:none}
  #piD .pr{grid-template-columns:1fr 1fr 36px}
  #piD .pr input.tk{grid-column:1/3}#piD .pr .x{grid-column:3;grid-row:1}
  #piD .pr .qw{grid-column:1}#piD .pr .pw{grid-column:2/4}#piD .pr label em{display:block}
  #piD .pr .v{grid-column:1/-1;text-align:left}}
body.discreto #piD :is(.pr input.p,.pr .v,.tot b){filter:blur(7px)}`;
document.head.appendChild(css);

const ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21V4M4 4h12l-2 4 2 4H4"/></svg>';
const ICO_T = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>';
const ICO_B = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
const B3URL = 'https://www.investidor.b3.com.br';

host.innerHTML = `<button type="button" class="open" id="piOpen">${ICO}<span>Lançar posição atual</span></button>`;
const dlg = document.createElement('dialog');
dlg.id = 'piD'; dlg.setAttribute('aria-labelledby', 'piT');
dlg.innerHTML = `<div class="dh"><h3 id="piT">Lançar a carteira que você já tem</h3><button type="button" class="x" id="piX" aria-label="Fechar">×</button></div>
<div class="ib">
  <p class="note">Não precisa lançar compra por compra. Lance só o que você tem hoje, com o preço médio que já tem (ele aparece no app da corretora). Depois, cada compra ou venda nova que você lançar atualiza a quantidade e o preço médio sozinha.</p>
  ${BR ? `<div class="modos" role="group" aria-label="Como lançar">
    <button type="button" data-modo="dig" aria-pressed="true">${ICO_T}<b>Digitar</b><span>Código, quantidade e preço médio de cada ativo</span></button>
    <button type="button" data-modo="b3" aria-pressed="false">${ICO_B}<b>Trazer da B3</b><span>Só a planilha de Posição, com todas as corretoras</span></button></div>` : ''}
  <div class="b3" id="piB3" hidden>
    <p class="note">A B3 manda o que você tem em cada corretora, mas não o preço médio. O site lê os ativos e as quantidades, e você só digita o preço médio de cada um.</p>
    <details class="how"><summary>Como baixar a planilha de Posição</summary><ol>
      <li>Abra a <a href="${B3URL}" target="_blank" rel="noopener">Área do Investidor da B3</a> e entre com seu CPF ou a conta <b>gov.br</b>.</li>
      <li>No menu (no celular, o ícone <b>☰</b>), toque em <b>Extratos</b> e escolha <b>Posição</b>.</li>
      <li>Deixe a data de hoje, toque em <b>Baixar</b>, escolha <b>Excel</b> e toque em <b>Baixar</b> de novo.</li></ol></details>
    <div class="drop" id="piDrop"><button type="button" class="pri" id="piPick">Escolher planilha de Posição</button><span>ou arraste para cá · o arquivo é lido só aqui no seu aparelho</span></div>
    <input type="file" id="piF" accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" hidden>
  </div>
  <p class="note msg" id="piMsg" role="status" aria-live="polite"></p>
  <div class="dt"><label>Data da posição <input type="date" id="piDt"></label><span>Normalmente hoje. As compras e vendas com data depois desta entram em cima da posição.</span></div>
  <div class="tb"><div class="th" aria-hidden="true"><span>Código</span><span>Quantidade</span><span>Preço médio</span><span>Total</span><span></span></div>
    <div id="piRows"></div>
    <button type="button" class="add" id="piAdd">+ Adicionar ativo</button>
    <p class="ex note" style="font-size:13px">Dica: dá para colar a lista inteira da sua planilha no primeiro campo (código, quantidade e preço médio em cada linha).</p></div>
  <p class="tot" id="piTot"></p>
  <div class="act"><button type="button" class="pri" id="piSave" disabled>Preencha os ativos acima</button><button type="button" id="piCancel">Cancelar</button></div>
</div>`;
host.appendChild(dlg);
const $ = s => dlg.querySelector(s);

/* Cada linha: { tk, us, q, p, cl, fech (fechamento da B3), b3 (veio da B3) } — os campos digitados ficam como texto até salvar. */
let rows = [];
const blank = () => ({ tkS: '', qS: '', pS: '' });

function info(r) {
  const t = tkOf(r.tkS), q = pNum(r.qS), p = pNum(r.pS);
  return { t, q: q > 0 ? r6(q) : 0, p: p > 0 ? r6(p) : 0 };
}
const money = us => us && BR ? usd2 : brl2;

/* O aviso de cada linha: código desconhecido, ativo que já tem lançamentos, preço médio que falta (com o fechamento da B3) ou ação dos EUA. */
function noteOf(r, lancTk) {
  const x = info(r), us = x.t && x.t.us;
  if (r.tkS.trim() && !x.t) return [T('Não reconheci este código.'), true];
  if (x.t && lancTk.has((us ? 'US:' : '') + x.t.tk)) return [tl`Você já tem lançamentos de ${x.t.tk}: esta posição soma a eles.`, false];
  if (r.fech && !x.p) return [tl`Digite o seu preço médio. Fechamento na B3: ${brl2(r.fech)}.`, false];
  if (us && BR) return [T('Ação dos EUA: preço médio em dólar.'), false];
  return ['', false];
}
const lancTks = () => new Set((PI.S.lanc || []).filter(l => l.t === 'acao').map(l => (l.m === 'us' ? 'US:' : '') + (l.tk || '').toUpperCase()));

function render(focusLast) {
  const lancTk = lancTks();
  $('#piRows').innerHTML = rows.map((r, i) => {
    const x = info(r), us = x.t && x.t.us, [note, bad] = noteOf(r, lancTk);
    return `<div class="pr" data-i="${i}">
      <input class="tk" data-k="tkS" value="${esc(r.tkS)}" placeholder="${BR ? 'PETR4' : 'AAPL'}" autocapitalize="characters" autocomplete="off" spellcheck="false" aria-label="${esc(T('Código'))}" translate="no">
      <label class="qw"><em>${esc(T('Quantidade'))}</em><input class="q val" data-k="qS" value="${esc(r.qS)}" inputmode="decimal" placeholder="${esc(T('Quantidade'))}"></label>
      <label class="pw"><em>${esc(T('Preço médio'))}${us && BR ? ' (US$)' : ''}</em><input class="p val" data-k="pS" value="${esc(r.pS)}" inputmode="decimal" placeholder="${esc(T('Preço médio'))}"></label>
      <span class="v">${x.q && x.p ? esc(money(us)(x.q * x.p)) : '—'}</span>
      <button type="button" class="x" data-del aria-label="${esc(T('Tirar este ativo'))}">×</button>
      <small${bad ? ' class="err"' : ''}${note ? '' : ' hidden'}>${esc(note)}</small></div>`;
  }).join('');
  totals();
  if (focusLast) { const el = $('#piRows').lastElementChild; if (el) el.querySelector('input.tk').focus(); }
}

/* Enquanto a pessoa digita, muda só o total e o aviso da linha, sem refazer a tabela (o cursor e o toque no próximo campo continuam onde estão). */
function refreshRow(i) {
  const el = $('#piRows').children[i], r = rows[i];
  if (!el || !r) return;
  const x = info(r), us = x.t && x.t.us, [note, bad] = noteOf(r, lancTks()), sm = el.querySelector('small');
  el.querySelector('.v').textContent = x.q && x.p ? money(us)(x.q * x.p) : '—';
  sm.textContent = note; sm.hidden = !note; sm.classList.toggle('err', bad);
  totals();
}

function totals() {
  const ok = [], falta = [];
  for (const r of rows) {
    const x = info(r);
    if (!r.tkS.trim() && !r.qS.trim() && !r.pS.trim()) continue;
    if (x.t && x.q && x.p) ok.push({ ...x.t, q: x.q, p: x.p, r }); else falta.push(r);
  }
  const totBR = ok.filter(a => !(a.us && BR)).reduce((s, a) => s + a.q * a.p, 0), totUS = ok.filter(a => a.us && BR).reduce((s, a) => s + a.q * a.p, 0);
  const partes = [totBR || !totUS ? brl2(totBR) : '', totUS ? usd2(totUS) : ''].filter(Boolean).join(' + ');
  $('#piTot').innerHTML = ok.length ? `${esc(T('Total investido (pelo preço médio):'))} <b>${esc(partes)}</b> · ${esc(ok.length === 1 ? T('1 ativo') : tl`${ok.length} ativos`)}` : '';
  const b = $('#piSave');
  b.disabled = !ok.length || !!falta.length;
  b.textContent = falta.length ? (falta.length === 1 ? T('Falta completar 1 ativo') : tl`Falta completar ${falta.length} ativos`)
    : ok.length ? (ok.length === 1 ? T('Lançar posição de 1 ativo') : tl`Lançar posição de ${ok.length} ativos`) : T('Preencha os ativos acima');
  return ok;
}

/* Colar a lista da planilha: cada linha vira um ativo (código, quantidade e preço médio, em qualquer ordem; a data é ignorada). */
function colar(texto, i) {
  const lines = String(texto).split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2 && !/\s|\t|;/.test(texto.trim())) return false;
  let lidos = [];
  if (window.PILote && PILote.parse) {
    const res = PILote.parse(texto, false);
    lidos = res.rows.filter(r => r.op !== 'v').map(r => ({ tkS: r.tk, qS: fin(r.q), pS: fin2(r.p) }));
    if (!lidos.length && lines.length < 2) return false;
    $('#piMsg').classList.toggle('err', !!res.bad.length);
    $('#piMsg').textContent = res.bad.length ? tl`${res.bad.length} linhas não entraram (falta o código, a quantidade ou o preço). Confira e complete abaixo.` : '';
  } else return false;
  if (!lidos.length) return false;
  rows.splice(i, rows[i] && !rows[i].tkS && !rows[i].qS && !rows[i].pS ? 1 : 0, ...lidos);
  render();
  return true;
}

/* ---------- B3: só a planilha de Posição ---------- */
async function lerB3(f) {
  const msg = $('#piMsg');
  msg.classList.remove('err');
  if (!f) return;
  if (f.size > 15 * 1024 * 1024) { msg.classList.add('err'); msg.textContent = T('Arquivo grande demais.'); return; }
  msg.textContent = T('Lendo a planilha...');
  try {
    if (!window.XLSX) await PI.load('vendor/xlsx.full.min.js');
    let sheets;
    if (/\.(csv|txt)$/i.test(f.name)) {
      const buf = await f.arrayBuffer();
      let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { t = new TextDecoder('windows-1252').decode(buf); }
      sheets = [['', t.replace(/^﻿/, '').split(/\r?\n/).map(l => l.split(';').map(x => x.replace(/^"|"$/g, '').trim()))]];
    } else {
      const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
      sheets = wb.SheetNames.map(sn => [sn, XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: '' })]);
    }
    const A = {}; let hist = false;
    for (const [sn, linhas] of sheets) {
      const res = window.PIB3 ? PIB3.parseRows(linhas, sn) : { kind: null, ops: [] };
      if (res.kind === 'mov' || res.kind === 'neg') hist = true;
      if (res.kind !== 'pos') continue;
      /* Preço médio: a Posição da B3 não traz, mas a planilha de algumas corretoras traz (coluna "Preço médio" ou "Custo médio"). */
      const pm = precoMedioPorAtivo(linhas);
      for (const o of res.ops) {
        const a = A[o.tk] || (A[o.tk] = { tk: o.tk, q: 0, cl: o.cl || '', fech: 0, pmv: 0, pmq: 0 });
        a.q = r6(a.q + o.q);
        if (o.p > 0 && !o.emp) a.fech = o.p;
        if (o.cl && !a.cl) a.cl = o.cl;
      }
      for (const tk in pm) if (A[tk]) { A[tk].pmv += pm[tk].v; A[tk].pmq += pm[tk].q; }
    }
    const L = Object.values(A).sort((a, b) => a.tk.localeCompare(b.tk));
    if (!L.length) {
      msg.classList.add('err');
      msg.textContent = hist ? tl`${f.name} é a planilha de Movimentação. Aqui vai só a de Posição (Extratos > Posição). Para trazer todo o histórico de compras, use Importar planilha da B3.`
        : tl`Não reconheci ${f.name} como planilha de Posição da B3. Confira o passo a passo e baixe em Excel.`;
      return;
    }
    const vazias = rows.filter(r => !r.tkS.trim() && !r.qS.trim() && !r.pS.trim());
    rows = rows.filter(r => !vazias.includes(r) && !r.b3);
    for (const a of L) {
      const pm = a.pmq > 0 ? a.pmv / a.pmq : 0;
      rows.push({ tkS: a.tk, qS: fin(a.q), pS: pm ? fin2(r2(pm)) : '', cl: a.cl, fech: a.fech, b3: 1 });
    }
    $('#piB3').classList.add('lido');
    render();
    const semPM = L.filter(a => !(a.pmq > 0)).length;
    msg.textContent = (L.length === 1 ? T('1 ativo lido da Posição.') : tl`${L.length} ativos lidos da Posição.`) + ' ' +
      (semPM ? (semPM === 1 ? T('Falta digitar o preço médio de 1 deles.') : tl`Falta digitar o preço médio de ${semPM} deles.`) : T('O preço médio veio da planilha. Confira abaixo.'));
    const pr = [...$('#piRows').querySelectorAll('input.p')].find(el => !el.value);
    if (pr) pr.focus();
  } catch (e) {
    msg.classList.add('err');
    msg.textContent = tl`Não consegui ler ${f.name}. Salve como Excel (.xlsx) ou CSV e tente de novo.`;
  }
}
function precoMedioPorAtivo(linhas) {
  const out = {};
  for (let i = 0; i < Math.min(linhas.length, 30); i++) {
    const h = (linhas[i] || []).map(norm);
    const cK = h.findIndex(x => x.includes('codigo de negociacao') || x === 'ativo' || x === 'codigo');
    const cQ = h.findIndex(x => x.startsWith('quantidade'));
    const cP = h.findIndex(x => /preco medio|custo medio|^pm$/.test(x));
    if (cK < 0 || cQ < 0 || cP < 0) continue;
    for (const r of linhas.slice(i + 1)) {
      const t = window.PIB3 ? PIB3.ticker(r[cK]) : String(r[cK] || '').trim().toUpperCase();
      const q = pNum(r[cQ]), p = pNum(r[cP]);
      if (!t || !(q > 0) || !(p > 0)) continue;
      const o = out[t] || (out[t] = { v: 0, q: 0 });
      o.v += q * p; o.q += q;
    }
    break;
  }
  return out;
}

/* ---------- salvar ---------- */
function save() {
  const ok = totals();
  if (!ok.length || $('#piSave').disabled) return;
  const d = $('#piDt').value || todayISO();
  PI.snapshotUndo(ok.length === 1 ? T('Posição de 1 ativo lançada.') : tl`Posição de ${ok.length} ativos lançada.`);
  const S = PI.S;
  S.lanc = S.lanc || [];
  const fx = fxNow();
  for (const a of ok) {
    const l = { id: PI.nid(), t: 'acao', d, tk: a.tk, q: a.q, p: a.p, pi: 1 };
    if (a.us) { l.m = 'us'; if (BR) l.fx = fx; }
    if (a.r.cl) l.cl = a.r.cl;
    if (a.r.b3) l.imp = `b3|pi|${d}|${a.tk}|${a.q}`;
    S.lanc.push(l);
  }
  PI.touched();
  limpar();
  fechar();
  PI.renderInv();
  if (PI.refreshQuotes) PI.refreshQuotes();
}

function limpar() { $('#piB3').classList.remove('lido'); rows = [blank(), blank(), blank()]; $('#piMsg').textContent = ''; $('#piMsg').classList.remove('err'); $('#piDt').value = todayISO(); render(); }
function modo(m) {
  dlg.querySelectorAll('[data-modo]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.modo === m)));
  $('#piB3').hidden = m !== 'b3';
}

const abrir = m => {
  if (!rows.length) limpar();
  if (!$('#piDt').value) $('#piDt').value = todayISO();
  modo(BR && m === 'b3' ? 'b3' : 'dig');
  dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', '');
  if (m !== 'b3') setTimeout(() => { const el = $('#piRows input.tk'); if (el) el.focus(); }, 30);
};
const fechar = () => { dlg.close ? dlg.close() : dlg.removeAttribute('open'); };
host.querySelector('#piOpen').onclick = () => abrir();
document.addEventListener('click', e => { const el = e.target.closest('[data-posini]'); if (el) { e.preventDefault(); const d = el.closest('dialog'); if (d && d !== dlg && d.close) d.close(); abrir(el.dataset.posini); } });
$('#piX').onclick = fechar;
dlg.addEventListener('click', e => { if (e.target === dlg) fechar(); });
dlg.querySelectorAll('[data-modo]').forEach(b => b.onclick = () => modo(b.dataset.modo));
$('#piAdd').onclick = () => { rows.push(blank()); render(true); };
$('#piRows').addEventListener('input', e => {
  const el = e.target, row = el.closest('.pr'); if (!row || !el.dataset.k) return;
  const i = +row.dataset.i; rows[i][el.dataset.k] = el.value; refreshRow(i);
});
$('#piRows').addEventListener('paste', e => {
  const el = e.target, row = el.closest('.pr'); if (!row) return;
  const tx = (e.clipboardData || window.clipboardData).getData('text');
  if (!tx || !/\n/.test(tx.trim()) && !(el.dataset.k === 'tkS' && /\s|\t|;/.test(tx.trim()))) return;
  if (colar(tx, +row.dataset.i)) e.preventDefault();
});
$('#piRows').addEventListener('click', e => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  rows.splice(+b.closest('.pr').dataset.i, 1);
  if (!rows.length) rows.push(blank());
  render();
});
$('#piPick').onclick = () => $('#piF').click();
$('#piF').onchange = e => { const f = e.target.files[0]; e.target.value = ''; lerB3(f); };
const drop = $('#piDrop');
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); lerB3(e.dataTransfer.files[0]); });
$('#piSave').onclick = save;
$('#piCancel').onclick = () => { limpar(); fechar(); };

// Para testes automatizados.
window.PIPos = { tkOf, precoMedioPorAtivo, abrir };
})();
