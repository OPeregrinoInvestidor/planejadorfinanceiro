/* Importar extrato do banco (OFX, CSV ou Excel).
   O arquivo é lido só aqui no navegador: nada é enviado para servidor nenhum.
   A pessoa revisa os gastos encontrados e só os que ela confirmar entram no registro de gastos (S.log),
   como se tivessem sido anotados à mão, então a "Sobra do mês" continua certa.
   Depende de window.PI, exposto no fim do script principal de index.html. */
(() => {
'use strict';
/* Só no Brasil: os formatos de extrato são dos bancos daqui. */
if (window.PI_LOC && window.PI_LOC.pais !== 'BR') return;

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

/* Datas: 05/11/2026, 05/11/26, 05-11-2026, 05.11.2026, 2026-11-05, 20261105, 05/11 e datas do Excel. */
function pDate(v, excelSerial) {
  if (v instanceof Date) return isNaN(v) ? null : isoOf(v);
  if (typeof v === 'number') {
    if (excelSerial && v > 20000 && v < 80000 && window.XLSX) { const o = XLSX.SSF.parse_date_code(v); return o ? ymd(o.y, o.m, o.d) : null; }
    return null;
  }
  const s = String(v ?? '').trim(); let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|[T\s])/))) return ymd(+m[1], +m[2], +m[3]);
  if ((m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})(?:$|\s)/))) { let y = +m[3]; if (y < 100) y += 2000; return ymd(y, +m[2], +m[1]); }
  if ((m = s.match(/^(\d{4})(\d{2})(\d{2})(?:\d{6})?(?:$|[\[.])/))) return ymd(+m[1], +m[2], +m[3]);
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})$/))) {
    const t = new Date(); let r = ymd(t.getFullYear(), +m[2], +m[1]);
    if (r && r > todayISO()) r = ymd(t.getFullYear() - 1, +m[2], +m[1]);
    return r;
  }
  return null;
}

/* Valores: -1.234,56 · 1234.56 · R$ 50,00 · (50,00) · 50,00 D · 50,00- */
function pNum(v) {
  if (typeof v === 'number') return isFinite(v) ? v : NaN;
  let s = String(v ?? '').trim();
  if (!/\d/.test(s)) return NaN;
  let neg = /^\(.*\)$/.test(s) || /^-|^R\$\s*-|-\s*$/.test(s) || /\sD$/i.test(s);
  s = s.replace(/[^\d.,]/g, '');
  const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
  if (lc >= 0 && ld >= 0) s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (lc >= 0) s = (s.match(/,/g).length > 1 ? s.replace(/,/g, '') : s.replace(',', '.'));
  else if (ld >= 0 && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s);
  return isFinite(n) ? (neg ? -n : n) : NaN;
}

/* Deixa a descrição legível: tira espaços repetidos e troca TUDO MAIÚSCULO por Iniciais Maiúsculas. */
function tidy(s) {
  s = String(s ?? '').replace(/\s+/g, ' ').trim();
  if (s && !/[a-zà-ú]/.test(s)) s = s.toLowerCase().replace(/(^|[\s\-/*])([a-zà-ú])/g, (_, a, b) => a + b.toUpperCase());
  return s.slice(0, 80);
}

/* ---------- leitura dos arquivos ---------- */
async function readText(file) {
  const buf = await file.arrayBuffer();
  let t;
  try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
  catch (e) { t = new TextDecoder('windows-1252').decode(buf); } // bancos brasileiros costumam gravar OFX/CSV em Latin-1
  return t.replace(/^﻿/, '');
}

const ent = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'");

/* OFX 1 (SGML) e OFX 2 (XML). Em OFX gasto é sempre valor negativo, tanto em conta quanto em cartão. */
function parseOFX(t) {
  const card = /<CCSTMTRS>|<CREDITCARDMSGSRSV1>/i.test(t);
  const acct = ((t.match(/<ACCTID>\s*([^<\r\n]+)/i) || [])[1] || '').trim();
  const out = [];
  for (let b of t.split(/<STMTTRN>/i).slice(1)) {
    b = b.split(/<\/STMTTRN>|<\/BANKTRANLIST>/i)[0];
    const tag = n => { const m = b.match(new RegExp('<' + n + '>([^<\\r\\n]*)', 'i')); return m ? ent(m[1]).trim() : ''; };
    const dt = pDate(tag('DTPOSTED').slice(0, 8)) || pDate(tag('DTUSER').slice(0, 8));
    const v = pNum(tag('TRNAMT'));
    if (!dt || !isFinite(v) || !v) continue;
    const name = tag('NAME'), memo = tag('MEMO');
    const d = name && memo && !norm(memo).includes(norm(name)) && !norm(name).includes(norm(memo)) ? name + ' - ' + memo : (memo.length >= name.length ? memo : name);
    const fit = tag('FITID');
    out.push({ dt, v, d: tidy(d), raw: d, key: fit ? `ofx|${acct}|${fit}|${dt}|${v}` : null });
  }
  return { tx: out, card, kind: 'OFX' };
}

/* CSV com ; , tab ou | e campos entre aspas. */
function detectDelim(t) {
  const lines = t.split(/\r?\n/).filter(l => l.trim()).slice(0, 50);
  let best = ';', score = -1;
  for (const d of [';', ',', '\t', '|']) {
    const counts = lines.map(l => splitLine(l, d).length).filter(n => n >= 3);
    const sc = counts.length * 10 + (counts.length ? Math.min(...counts) : 0);
    if (sc > score) { score = sc; best = d; }
  }
  return best;
}
function splitLine(l, d) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < l.length; i++) {
    const c = l[i];
    if (q) { if (c === '"') { if (l[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === d) { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out.map(x => x.trim());
}
function csvRows(t) {
  const d = detectDelim(t), rows = [];
  // junta linhas quebradas dentro de aspas
  let buf = '';
  for (const line of t.split(/\r?\n/)) {
    buf = buf ? buf + '\n' + line : line;
    if ((buf.match(/"/g) || []).length % 2) continue;
    rows.push(splitLine(buf, d)); buf = '';
  }
  if (buf) rows.push(splitLine(buf, d));
  return rows;
}

/* Planilha (CSV ou Excel) já em linhas: acha o cabeçalho e as colunas de data, descrição e valor. */
const H = {
  date: h => /^(data|date|dt)\b|data_mov|^dia$/.test(h) && !/balancete|vencimento|saldo/.test(h),
  val: h => /^(valor|amount|value|montante|quantia)\b/.test(h) && !/saldo|us\$|usd|dolar|\(us/.test(h),
  deb: h => /debito|saida/.test(h) && !/saldo|tipo|cartao de debito/.test(h),
  cred: h => /credito|entrada/.test(h) && !/saldo|tipo|cartao de credito/.test(h),
  type: h => /^tipo\b|deb_cred|^d\/c$|^c\/d$|natureza|^d\s*\/\s*c$|^dc$/.test(h),
  hint: h => /^(categoria|category)$/.test(h),
  desc: h => /hist|descri|lancamento|title|titulo|estabelecimento|detalhe|memo|favorecido|beneficiario|destinatario|origem|nome|loja|transacao/.test(h) && !/data|identificador|docto|documento|nr_doc|saldo|tipo|agencia|dependencia|conta/.test(h)
};

function parseSheet(rows, excel) {
  rows = rows.map(r => r.map(c => (typeof c === 'string' ? c.trim() : c)));
  const nh = r => r.map(c => norm(c));
  let hi = -1, hdr = null;
  for (let i = 0; i < Math.min(rows.length, 60); i++) {
    const h = nh(rows[i]);
    if (h.some(H.date) && (h.some(H.val) || h.some(H.deb) || h.some(H.cred))) { hi = i; hdr = h; break; }
  }
  let col;
  if (hdr) {
    const idx = f => hdr.findIndex(f);
    col = { date: idx(H.date), val: idx(H.val), deb: -1, cred: -1, type: idx(H.type), hint: idx(H.hint), desc: [] };
    if (col.val < 0) { col.deb = idx(H.deb); col.cred = idx(H.cred); }
    const used = new Set([col.date, col.val, col.deb, col.cred, col.type, col.hint]);
    hdr.forEach((h, i) => { if (!used.has(i) && H.desc(h)) col.desc.push(i); });
    col.card = hdr.includes('title') && hdr.includes('amount'); // fatura do cartão Nubank: compra vem positiva
  } else {
    col = guessCols(rows, excel);
    if (!col) return { tx: [], card: false, kind: 'planilha' };
  }
  const out = []; let last = null;
  for (let i = hi + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || !r.some(c => String(c ?? '').trim())) continue;
    if (hdr && nh(r).join('|') === hdr.join('|')) continue; // cabeçalho repetido (outra seção do extrato)
    const dt = pDate(r[col.date], excel);
    const desc = col.desc.map(j => String(r[j] ?? '').trim()).filter(Boolean).filter((x, k, a) => a.indexOf(x) === k).join(' - ');
    let v = NaN;
    if (col.val >= 0) v = pNum(r[col.val]);
    else {
      const db = pNum(r[col.deb]), cr = pNum(r[col.cred]);
      if (isFinite(db) && db) v = -Math.abs(db); else if (isFinite(cr) && cr) v = Math.abs(cr);
    }
    if (!dt) {
      // descrição que continua na linha de baixo (comum no Bradesco)
      const n = norm(desc);
      if (last && desc && !isFinite(v) && desc.length < 60 && !/saldo|total|lancamentos|extrato|periodo/.test(n)) { last.d = tidy(last.raw + ' ' + desc); last.raw += ' ' + desc; }
      continue;
    }
    if (!isFinite(v) || !v) continue;
    if (col.type >= 0) {
      const t = norm(r[col.type]);
      if (/^(d|deb|debito|saida|-)$|^saida|^debito/.test(t)) v = -Math.abs(v);
      else if (/^(c|cred|credito|entrada|\+)$|^entrada|^credito/.test(t)) v = Math.abs(v);
    }
    const n = norm(desc);
    if (/^(saldo|s a l d o|sdo)\b|saldo (anterior|do dia|final|inicial|em conta|disponivel|bloqueado)|^total\b/.test(n)) { last = null; continue; }
    const hint = col.hint >= 0 ? String(r[col.hint] ?? '') : '';
    last = { dt, v, d: tidy(desc) || '(sem descrição)', raw: desc, hint, key: null };
    out.push(last);
  }
  return { tx: out, card: !!col.card, kind: 'planilha' };
}

/* Sem cabeçalho (ex.: Itaú "data;lançamento;valor"): descobre as colunas pelo conteúdo. */
function guessCols(rows, excel) {
  const sample = rows.filter(r => r && r.length >= 2).slice(0, 80);
  if (!sample.length) return null;
  const n = Math.max(...sample.map(r => r.length));
  const st = [];
  for (let j = 0; j < n; j++) {
    let dates = 0, nums = 0, txt = 0, len = 0;
    for (const r of sample) {
      const c = r[j]; if (c == null || c === '') continue;
      if (pDate(c, false)) dates++;
      else if (typeof c === 'number' || /^[\s(R$+-]*[\d.,]+\s*[)DC-]?$/i.test(String(c))) nums++;
      else if (/[a-zà-ú]/i.test(String(c))) { txt++; len += String(c).length; }
    }
    st.push({ j, dates, nums, txt, len });
  }
  const dc = st.slice().sort((a, b) => b.dates - a.dates)[0];
  if (!dc || dc.dates < Math.max(1, sample.length * 0.3)) return null;
  const numCols = st.filter(s => s.j !== dc.j && s.nums >= dc.dates * 0.6);
  if (!numCols.length) return null;
  const tc = st.filter(s => s.j !== dc.j && !numCols.includes(s)).sort((a, b) => b.len - a.len)[0];
  return { date: dc.j, val: numCols[0].j, deb: -1, cred: -1, type: -1, hint: -1, desc: tc ? [tc.j] : [], card: false };
}

async function loadXLSX() {
  if (window.XLSX) return;
  await PI.load('vendor/xlsx.full.min.js');
}

async function parseFile(f) {
  const name = (f.name || '').toLowerCase();
  if (/\.(xlsx|xls|xlsm|ods)$/.test(name)) {
    await loadXLSX();
    const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
    let best = { tx: [], card: false, kind: 'Excel' };
    for (const sn of wb.SheetNames) {
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: '' });
      const r = parseSheet(rows, true);
      if (r.tx.length > best.tx.length) best = { ...r, kind: 'Excel' };
    }
    return best;
  }
  const t = await readText(f);
  if (/<OFX>|OFXHEADER|<STMTTRN>/i.test(t)) return parseOFX(t);
  const r = parseSheet(csvRows(t), false);
  r.kind = 'CSV';
  return r;
}

/* ---------- categorias ---------- */
/* Nomes comuns em extratos brasileiros. A ordem importa: o mais específico vem antes. */
const KWB = [
  ['amazon prime|prime video|netflix|spotify|deezer|disney|hbo|globoplay|paramount|youtube premium|apple\\.com|apple com|google one|google storage|icloud|crunchyroll|max\\.com', 'Conforto'],
  ['kindle|udemy|alura|hotmart|coursera|domestika|duolingo|livraria|saraiva|leitura|curso|faculdade|universidade|escola de idiomas|wizard|fisk|ccaa|cultura inglesa', 'Conhecimento'],
  ['bradesco saude|sulamerica|unimed|amil|hapvida|notredame|plano de saude|odonto', 'Custos fixos'],
  ['mercado ?livre|mercadolivre|mercadopago\\*meli|shopee|shein|aliexpress|magalu|magazine luiza|americanas|casas bahia|amazon|renner|riachuelo|c&a|zara|centauro|netshoes|decathlon|leroy|tok ?stok', 'Conforto'],
  ['aplicacao|aplic\\b|rdb|cdb|lci|lca|tesouro|corretora|xp invest|nuinvest|rico invest|clear corretora|previdencia|brasilprev|invest|poupanca|caixinha|dinheiro guardado|binance|bitcoin|cripto', 'Liberdade financeira'],
  ['latam|gol linhas|azul linhas|voeazul|airbnb|booking|decolar|hoteis|hotel|pousada|cvc|123milhas|maxmilhas', 'Metas'],
  ['ifood|rappi|ze delivery|aiqfome|restaurante|lanchonete|pizzaria|pizza|burger|mcdonald|mc donald|bk brasil|habib|outback|starbucks|cafeteria|sorveteria|choperia|cervejaria|\\bbar\\b|cinema|cinemark|ingresso|sympla|eventim|steam|playstation|psn|xbox|nintendo', 'Prazeres'],
  ['uber|99 ?app|99 ?pop|99 ?taxi|cabify|taxi|smart ?fit|bluefit|totalpass|wellhub|gympass|academia|salao|barbearia|barbeiro|manicure|lavanderia|estetica', 'Conforto'],
  ['supermerc|mercado|atacad|assai|carrefour|pao de acucar|sams club|hortifruti|sacolao|padaria|panificadora|acougue|feira|drogaria|drogasil|droga raia|raia|pague menos|panvel|farmac|posto|shell|ipiranga|petrobras|combust|auto posto|enel|cemig|light s|copel|celesc|coelba|neoenergia|cpfl|equatorial|energisa|eletropaulo|sabesp|cedae|copasa|sanepar|embasa|compesa|comgas|naturgy|claro|vivo|\\btim\\b|\\boi\\b|net servicos|sky|aluguel|condominio|iptu|ipva|licenciamento|detran|seguro|porto seguro|escola|colegio|creche|tarifa|cesta de servicos|pacote de servicos|iof|juros|encargos|anuidade|multa|pedagio|sem parar|conectcar|veloe|estacionamento|onibus|metro|bilhete unico|recarga|das simples|darf|inss|gps', 'Custos fixos']
].map(([p, c]) => [new RegExp('(^|[^a-z0-9])(' + p + ')', 'i'), c]);

const NOISE = /\b(compra|cartao|cart|debito|deb|credito|cred|elo|visa|mastercard|mc|maestro|pix|enviado|enviada|recebido|recebida|transf\w*|ted|doc|pagamento|pagto|pgto|pag|boleto|no|na|de|do|da|em|com|para|qrcode|qr|nacional|int|internet|banking|app)\b/g;
const learnKey = d => norm(d).replace(/[^a-z ]/g, ' ').replace(NOISE, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 3).join(' ');

function suggest(desc, hint) {
  const S = PI.S, k = learnKey(desc);
  if (k && S.impCat && S.impCat[k] && PI.CAT[S.impCat[k]]) return S.impCat[k];
  const n = norm(desc + ' ' + (hint || ''));
  for (const [re, c] of KWB) if (re.test(n)) return c;
  return PI.guessCat(desc + ' ' + (hint || ''));
}

const FATURA = /pagamento (de |da )?fatura|pgto fatura|pag fatura|pagto cartao|pagamento cartao|pagamento de cartao|fatura (do )?cartao|pag\w* cart\w* cred/;

/* ---------- interface ---------- */
const PI = window.PI;
const host = document.getElementById('imp');
if (!PI || !host) return;
const $ = s => host.querySelector(s);
const esc = PI.esc, brl2 = PI.brl2;
const br = d => d.split('-').reverse().join('/');

const css = document.createElement('style');
css.textContent = `
#imp .open{display:inline-flex;align-items:center;gap:6px;margin-top:12px;min-height:36px;padding:4px 10px;border:0;background:none;color:var(--pine2);font-size:14px;font-weight:600;border-radius:8px}
#imp .open:hover{text-decoration:underline}#imp .open svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#imp dialog{border:0;border-radius:18px;padding:0;width:min(760px,calc(100vw - 24px));max-height:calc(100dvh - 24px);background:var(--bg);color:var(--ink);box-shadow:0 20px 48px rgba(0,0,0,.3)}
#imp dialog::backdrop{background:rgba(0,0,0,.45)}
#imp .dh{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:14px 12px 0 20px}#imp .dh h3{margin:0;font-size:19px}
#imp .ib{display:grid;gap:12px;padding:8px 20px 20px}
#imp .ib>p{margin:0}
#imp .ib.rv>.intro,#imp .ib.rv>.how{display:none}#imp .ib.rv .drop{padding:10px}#imp .ib.rv .drop span{display:none}
#imp .drop{display:grid;place-items:center;gap:6px;text-align:center;border:2px dashed var(--line);border-radius:14px;padding:22px 14px;background:var(--card);cursor:pointer}
#imp .drop.over{border-color:var(--pine2);background:var(--sky)}
#imp .drop span{font-size:14px;color:var(--mut)}
#imp .how{font-size:14px;color:var(--mut)}#imp .how summary{cursor:pointer;font-weight:600;color:var(--pine2);min-height:36px;display:flex;align-items:center}
#imp .how ul{margin:4px 0 0;padding-left:20px}#imp .how li{margin:4px 0}
#imp .rev{display:grid;gap:10px}
#imp .rh{display:grid;gap:2px}#imp .rh b{font-size:18px}#imp .rh span{font-size:14px;color:var(--mut)}
#imp .tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#imp .tools button{min-height:40px;padding:6px 12px;font-size:14px}
#imp .tools .chk{font-size:14px;margin-left:4px}
#imp .list{display:grid;gap:6px;max-height:min(460px,52vh);overflow:auto;padding:2px;border-radius:12px}
#imp .ir{display:grid;grid-template-columns:28px 48px minmax(0,1fr) auto;gap:4px 10px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 10px}
#imp .ir.off{opacity:.55}
#imp .ir>input{width:22px;height:22px;min-height:22px;margin:0;accent-color:var(--pine2)}
#imp .ir .d{font-size:14px;color:var(--mut);font-variant-numeric:tabular-nums}
#imp .ir .m{display:grid;grid-template-columns:minmax(0,1fr) 190px;gap:6px}
#imp .ir .m input,#imp .ir .m select{min-height:38px;padding:5px 8px;font-size:15px}
#imp .ir .v{min-width:100px;font-weight:700;font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap}
#imp .ir small{grid-column:3/5;grid-row:2;font-size:13px;color:var(--mut)}
#imp .act{display:flex;flex-wrap:wrap;gap:8px}
@media (max-width:640px){#imp .ir{grid-template-columns:28px minmax(0,1fr) auto}#imp .ir .d{grid-column:2;grid-row:1}#imp .ir .v{grid-column:3;grid-row:1}#imp .ir .m{grid-column:1/4;grid-row:2;grid-template-columns:1fr}#imp .ir small{grid-column:1/4;grid-row:3}}
body.discreto #imp :is(.ir .v,.rh b){filter:blur(7px)}`;
document.head.appendChild(css);

host.innerHTML = `<button type="button" class="open" id="impOpen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>Importar extrato do banco</button>
<dialog id="impD" aria-labelledby="impT"><div class="dh"><h3 id="impT">Importar extrato do banco</h3><button type="button" class="x" id="impX" aria-label="Fechar">×</button></div>
<div class="ib">
  <p class="note intro">Traga os gastos direto do extrato da conta ou da fatura do cartão, sem digitar um por um. O arquivo é lido aqui no seu aparelho e não é enviado para lugar nenhum. Antes de salvar, você confere cada gasto e a categoria.</p>
  <div class="drop" id="impDrop"><button type="button" class="pri" id="impPick">Escolher arquivo do extrato</button><span>ou arraste o arquivo para cá · OFX, CSV, TXT, XLS ou XLSX</span></div>
  <input type="file" id="impF" accept=".ofx,.csv,.txt,.xls,.xlsx,.ods,application/x-ofx,text/csv" multiple hidden>
  <details class="how"><summary>Como baixar o extrato no meu banco</summary><ul>
    <li>No app ou no site do banco, abra o <b>extrato da conta</b> ou a <b>fatura do cartão</b> e procure <b>Exportar</b>, <b>Baixar</b> ou <b>Compartilhar</b>.</li>
    <li>Escolha <b>OFX</b> quando aparecer: é o formato mais completo. CSV, TXT e Excel também funcionam.</li>
    <li>Funciona com Nubank, Inter, Itaú, Banco do Brasil, Bradesco, Caixa, BTG e a maioria dos bancos. Dá para escolher vários arquivos de uma vez.</li>
    <li>Pode importar o mesmo período de novo sem medo: o que já foi importado aparece desmarcado.</li></ul></details>
  <p class="note" id="impMsg" role="status" aria-live="polite" style="margin:0"></p>
  <div class="rev" id="impRev" hidden>
    <div class="rh"><b id="impSum"></b><span id="impInfo"></span></div>
    <div class="tools"><button type="button" id="impAll">Marcar todos</button><button type="button" id="impNone">Desmarcar todos</button>
      <label class="chk"><input type="checkbox" id="impInv"> Entradas e saídas vieram trocadas</label></div>
    <div class="list" id="impList"></div>
    <div class="act"><button type="button" class="pri" id="impSave"></button><button type="button" id="impCancel">Cancelar</button></div>
  </div>
</div></dialog>`;

let parsed = [], rows = [];

const catOpts = sel => PI.CATS.map(([c]) => `<option${c === sel ? ' selected' : ''}>${esc(c)}</option>`).join('');

/* Monta a lista para revisão a partir das transações lidas. */
function build() {
  const S = PI.S, inv = $('#impInv').checked, keys = new Set(S.log.map(x => x.imp).filter(Boolean));
  const manual = S.log.filter(x => !x.imp).map(x => ({ dt: x.dt, v: Math.round(x.v * 100) }));
  const seen = {}, hoje = todayISO();
  let entradas = 0;
  rows = [];
  for (const f of parsed) {
    for (const t of f.tx) {
      let v = t.v;
      if (f.card) v = -v; // fatura em CSV que lista compra como valor positivo
      if (inv) v = -v;
      if (v >= 0) { entradas++; continue; }
      v = Math.round(-v * 100) / 100;
      const base = t.key || `h|${t.dt}|${v}|${norm(t.raw)}`;
      seen[base] = (seen[base] || 0) + 1;
      const key = base + '|' + seen[base] + (inv ? '|i' : '');
      const c = suggest(t.raw, t.hint);
      const r = { dt: t.dt, d: t.d, c, c0: c, v, key, on: true, why: '' };
      if (keys.has(key)) { r.on = false; r.why = 'Já importado antes.'; }
      else if (FATURA.test(norm(t.raw))) { r.on = false; r.why = 'Pagamento da fatura do cartão: se você importar a fatura, as compras já entram por lá. Marque se preferir contar assim.'; }
      else if (t.dt > hoje) { r.on = false; r.why = 'Data futura: parece um lançamento agendado.'; }
      else {
        const i = manual.findIndex(m => m.dt === t.dt && m.v === Math.round(v * 100));
        if (i >= 0) { manual.splice(i, 1); r.on = false; r.why = 'Parece já anotado à mão (mesmo dia e valor).'; }
      }
      rows.push(r);
    }
  }
  rows.sort((a, b) => b.dt.localeCompare(a.dt));
  rows.entradas = entradas;
  render();
}

function render() {
  const card = parsed.some(f => f.card), kinds = [...new Set(parsed.map(f => f.kind))].join(' e ');
  $('#impList').innerHTML = rows.map((r, i) => `<div class="ir${r.on ? '' : ' off'}" data-i="${i}">
    <input type="checkbox" data-k="on"${r.on ? ' checked' : ''} aria-label="Importar ${esc(r.d)}">
    <span class="d">${esc(br(r.dt).slice(0, 5))}</span>
    <div class="m"><input data-k="d" value="${esc(r.d)}" aria-label="Descrição" maxlength="80"><select data-k="c" aria-label="Categoria">${catOpts(r.c)}</select></div>
    <span class="v">${esc(brl2(r.v))}</span>
    ${r.why ? `<small>${esc(r.why)}</small>` : ''}</div>`).join('') || '<p class="note">Nenhum gasto encontrado neste arquivo.</p>';
  const dts = rows.map(r => r.dt).sort();
  const info = [];
  if (dts.length) info.push(`De ${br(dts[0])} a ${br(dts[dts.length - 1])}, lido do arquivo ${kinds}.`);
  if (card) info.push('Fatura de cartão: compras entram como gastos e pagamentos ficam de fora.');
  if (rows.entradas) info.push(`${rows.entradas} ${rows.entradas === 1 ? 'entrada (dinheiro que entrou) ficou' : 'entradas (dinheiro que entrou) ficaram'} de fora, porque não são gastos.`);
  $('#impInfo').textContent = info.join(' ');
  totals();
  $('#impRev').hidden = false;
  host.querySelector('.ib').classList.add('rv');
}

function totals() {
  const on = rows.filter(r => r.on), tot = on.reduce((t, r) => t + r.v, 0);
  $('#impSum').textContent = `${rows.length} ${rows.length === 1 ? 'gasto encontrado' : 'gastos encontrados'} · ${on.length} ${on.length === 1 ? 'marcado' : 'marcados'} somando ${brl2(tot)}`;
  const b = $('#impSave');
  b.textContent = on.length ? `Salvar ${on.length} ${on.length === 1 ? 'gasto' : 'gastos'}` : 'Marque os gastos para salvar';
  b.disabled = !on.length;
}

async function handleFiles(files) {
  files = [...files].filter(Boolean);
  if (!files.length) return;
  $('#impMsg').textContent = 'Lendo o extrato...';
  $('#impRev').hidden = true;
  parsed = [];
  const bad = [];
  for (const f of files) {
    if (f.size > 15 * 1024 * 1024) { bad.push(f.name + ' (arquivo grande demais)'); continue; }
    try {
      const r = await parseFile(f);
      if (r.tx.length) parsed.push(r); else bad.push(f.name);
    } catch (e) { bad.push(f.name); }
  }
  $('#impInv').checked = false;
  if (!parsed.length) {
    $('#impMsg').textContent = `Não encontrei lançamentos em ${bad.join(', ')}. Confira se é o extrato em OFX, CSV ou Excel exportado pelo banco. Se for PDF, peça ao banco a versão em OFX ou CSV.`;
    return;
  }
  $('#impMsg').textContent = bad.length ? `Não consegui ler: ${bad.join(', ')}. Os outros arquivos estão abaixo.` : '';
  build();
  $('#impRev').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function save() {
  const sel = rows.filter(r => r.on);
  if (!sel.length) return;
  PI.snapshotUndo(`${sel.length} ${sel.length === 1 ? 'gasto importado' : 'gastos importados'}.`);
  const S = PI.S;
  S.impCat = S.impCat || {};
  for (const r of sel) {
    S.log.push({ id: PI.nid(), dt: r.dt, d: r.d.trim(), c: r.c, v: r.v, imp: r.key });
    PI.fxLiga(S.log[S.log.length - 1], true);
    const k = learnKey(r.d);
    if (k && (r.c !== r.c0 || S.impCat[k])) { delete S.impCat[k]; S.impCat[k] = r.c; } // aprende a categoria que a pessoa escolheu
  }
  const ks = Object.keys(S.impCat);
  if (ks.length > 400) for (const k of ks.slice(0, ks.length - 400)) delete S.impCat[k];
  const months = [...new Set(sel.map(r => r.dt.slice(0, 7)))].sort();
  PI.touched();
  rows = []; parsed = [];
  $('#impRev').hidden = true;
  $('#impMsg').textContent = '';
  if (!months.includes(S.ref)) PI.setRef(months[months.length - 1]); else PI.renderAll();
  fechar();
}

const dlg = $('#impD');
$('#impOpen').onclick = () => { host.querySelector('.ib').classList.toggle('rv', !$('#impRev').hidden); dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); };
const fechar = () => { dlg.close ? dlg.close() : dlg.removeAttribute('open'); };
$('#impX').onclick = fechar;
dlg.addEventListener('click', e => { if (e.target === dlg) fechar(); });
$('#impPick').onclick = () => $('#impF').click();
dlg.addEventListener('close', () => host.querySelector('.ib').classList.remove('rv'));
$('#impF').onchange = e => { const f = [...e.target.files]; e.target.value = ''; handleFiles(f); };
const drop = $('#impDrop');
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
drop.addEventListener('dragleave', () => drop.classList.remove('over'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); handleFiles(e.dataTransfer.files); });
$('#impList').addEventListener('change', e => {
  const el = e.target, row = el.closest('.ir'); if (!row) return;
  const r = rows[+row.dataset.i], k = el.dataset.k;
  if (k === 'on') { r.on = el.checked; row.classList.toggle('off', !r.on); totals(); }
  else if (k === 'c') r.c = el.value;
  else if (k === 'd') r.d = el.value.slice(0, 80);
});
$('#impList').addEventListener('input', e => { const el = e.target, row = el.closest('.ir'); if (row && el.dataset.k === 'd') rows[+row.dataset.i].d = el.value.slice(0, 80); });
$('#impAll').onclick = () => { rows.forEach(r => r.on = true); render(); };
$('#impNone').onclick = () => { rows.forEach(r => r.on = false); render(); };
$('#impInv').onchange = build;
$('#impSave').onclick = save;
$('#impCancel').onclick = () => { rows = []; parsed = []; $('#impRev').hidden = true; $('#impMsg').textContent = ''; fechar(); };

// Para testes automatizados.
window.PIImport = { pDate, pNum, parseOFX, parseSheet, csvRows, suggest, learnKey };
})();
