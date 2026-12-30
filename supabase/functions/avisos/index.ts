// Planejador Peregrino: envia os avisos (notificações) para o celular e o computador.
// - De hora em hora, o agendamento do Supabase (supabase/avisos-agendamento.sql) chama esta função com o cabeçalho x-avisos.
//   Ela olha quem escolheu receber naquela hora (no fuso da pessoa) e manda: lembrete de anotar os gastos,
//   Acertos que vencem hoje ou venceram ontem (e um resumo na segunda), fatura de cartão (3 dias antes e no dia) e, no dia 1, o orçamento do mês.
// - Quando alguém assina o Peregrino Estudioso, as funções de pagamento chamam esta com x-avisos e { assinou: id da pessoa }:
//   a pessoa recebe a confirmação e o professor (aulas_professores) recebe o pedido para agendar a primeira aula.
// - Pelo site, a pessoa logada pode pedir um "aviso de teste" ({ teste: true }).
// Chaves: nos segredos da função (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, AVISOS_SEGREDO) ou no Vault (veja AVISOS.md).
// Desligue "Verify JWT" nesta função: quem chama de hora em hora é o agendamento, não um usuário (o login é conferido aqui dentro).
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const CONTATO = Deno.env.get("VAPID_CONTATO") ?? "https://planejadorperegrino.com.br";

// ---------- Web Push (RFC 8291 e 8292), só com o Web Crypto: nenhum pacote a mais ----------
// INICIO-WEBPUSH
const te = new TextEncoder();
const b64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const junta = (...ps: Uint8Array[]) => { const r = new Uint8Array(ps.reduce((t, p) => t + p.length, 0)); let i = 0; for (const p of ps) { r.set(p, i); i += p.length; } return r; };
async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, k, bytes * 8));
}

let chaveVapid: CryptoKey | null = null;
async function vapidKey(pub: string, priv: string) {
  if (chaveVapid) return chaveVapid;
  const p = deB64u(pub);
  chaveVapid = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: b64u(p.slice(1, 33)), y: b64u(p.slice(33, 65)), d: priv, ext: true },
    { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  return chaveVapid;
}

// Monta o pedido para o serviço de push do navegador (Google, Apple, Mozilla, Microsoft) com a mensagem cifrada.
async function pedidoPush(ap: { endpoint: string; p256dh: string; auth: string }, dados: unknown, vapid: { pub: string; priv: string; contato: string }, ttl = 86400) {
  const uaPub = deB64u(ap.p256dh), segredo = deB64u(ap.auth);
  const efe = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]) as CryptoKeyPair;
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", efe.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, efe.privateKey, 256));
  const ikm = await hkdf(segredo, ecdh, junta(te.encode("WebPush: info\0"), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const ck = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, ck, junta(te.encode(JSON.stringify(dados)), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  const corpo = junta(salt, rs, new Uint8Array([65]), asPub, cifrado);

  const aud = new URL(ap.endpoint).origin;
  const cab = b64u(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const pl = b64u(te.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: vapid.contato })));
  const ass = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, await vapidKey(vapid.pub, vapid.priv), te.encode(cab + "." + pl)));
  return {
    url: ap.endpoint,
    init: {
      method: "POST",
      headers: {
        Authorization: `vapid t=${cab}.${pl}.${b64u(ass)}, k=${vapid.pub}`,
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: String(ttl),
        Urgency: "normal",
      },
      body: corpo,
    },
  };
}
// FIM-WEBPUSH

// As chaves vêm dos segredos da função ou, se não estiverem lá, do cofre do Supabase (Vault, função avisos_chaves).
const VAPID = { pub: Deno.env.get("VAPID_PUBLIC_KEY") ?? "", priv: Deno.env.get("VAPID_PRIVATE_KEY") ?? "", contato: CONTATO };
let SEGREDO = Deno.env.get("AVISOS_SEGREDO") ?? "";
async function carregarChaves() {
  if (VAPID.pub && VAPID.priv && SEGREDO) return;
  const { data } = await db.rpc("avisos_chaves");
  const c = Array.isArray(data) ? data[0] : data;
  if (c) { VAPID.pub ||= c.pub ?? ""; VAPID.priv ||= c.priv ?? ""; SEGREDO ||= c.seg ?? ""; }
}
type Aparelho = { endpoint: string; user_id: string; p256dh: string; auth: string };
type Msg = { tipo: string; title: string; body: string; url: string; tag: string; lang: string };

// Manda para todos os aparelhos da pessoa. Aparelho que não existe mais (404/410) é apagado.
async function enviar(aps: Aparelho[], m: Msg) {
  let ok = 0;
  for (const ap of aps) {
    try {
      const p = await pedidoPush(ap, { title: m.title, body: m.body, url: m.url, tag: m.tag, lang: m.lang }, VAPID);
      const r = await fetch(p.url, p.init);
      if (r.status === 404 || r.status === 410) await db.from("avisos_aparelhos").delete().eq("endpoint", ap.endpoint);
      else if (r.ok) ok++;
      else console.error(`push ${r.status} em ${new URL(ap.endpoint).host}: ${(await r.text()).slice(0, 300)}`);
    } catch (e) { console.error("push falhou:", String(e)); }
  }
  return ok;
}

// ---------- Datas no fuso da pessoa ----------
function agoraNoFuso(fuso: string) {
  let f = fuso;
  try { new Intl.DateTimeFormat("en-US", { timeZone: f }); } catch { f = "America/Sao_Paulo"; }
  const ps = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: f, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23", weekday: "short" })
    .formatToParts(new Date()).map((p) => [p.type, p.value]));
  const hoje = `${ps.year}-${ps.month}-${ps.day}`;
  const d = new Date(hoje + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - 1);
  return { hoje, ontem: d.toISOString().slice(0, 10), hora: Number(ps.hour) % 24, segunda: ps.weekday === "Mon", dia: Number(ps.day) };
}

// ---------- Acertos: o mesmo cálculo do site (recCalc no index.html) ----------
const p2 = (n: number) => String(n).padStart(2, "0");
const addMD = (d: string, i: number) => {
  if (!d) return "";
  const [y, m, dd] = d.split("-").map(Number), t = new Date(Date.UTC(y, m - 1 + i, 1)), fim = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  return `${t.getUTCFullYear()}-${p2(t.getUTCMonth() + 1)}-${p2(Math.min(dd, fim))}`;
};
const diaEm = (y: number, m0: number, d: number) => {
  const t = new Date(Date.UTC(y, m0, 1)), fim = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  return `${t.getUTCFullYear()}-${p2(t.getUTCMonth() + 1)}-${p2(Math.min(Math.max(1, d | 0), fim))}`;
};
const partes = (tot: number, n: number) => { const c = Math.round((+tot || 0) * 100), N = Math.max(1, n | 0), q = Math.floor(c / N), r = c % N; return (i: number) => (q + (i < r ? 1 : 0)) / 100; };
// deno-lint-ignore no-explicit-any
type Rec = any;
function recRows(c: Rec, en: boolean) {
  const div = c.t === "div", soma = (xs: Rec[]) => xs.reduce((t: number, x: Rec) => t + (+x.v || 0), 0);
  const tot = Math.round((div ? soma(c.itens || []) : +c.v || 0) * 100) / 100, N = div ? Math.max(1, +c.partes || 1) : Math.max(1, +c.parc || 1);
  const fix = div ? (c.pes || []).filter((p: Rec) => +p.v > 0) : [], livre = Math.max(1, N - fix.length);
  const f = partes(Math.max(0, tot - fix.reduce((t: number, p: Rec) => t + +p.v, 0)), livre);
  let j = 0;
  const evento = String(c.n || "").trim();
  return (c.pes || []).map((p: Rec, i: number) => div
    ? { quem: String(p.n || "").trim() || (en ? `Person ${i + 1}` : `Pessoa ${i + 1}`), oq: evento, v: +p.v > 0 ? +p.v : f(j++), pg: p.pg || "", venc: c.ate || "" }
    : { quem: String(c.quem || "").trim(), oq: [evento, N > 1 ? (en ? `installment ${i + 1} of ${N}` : `parcela ${i + 1} de ${N}`) : ""].filter(Boolean).join(", "), v: f(i), pg: p.pg || "", venc: addMD(c.dt, i) });
}

// ---------- O que mandar para cada pessoa ----------
// deno-lint-ignore no-explicit-any
function mensagens(dados: any, pref: any, t: ReturnType<typeof agoraNoFuso>, forcar = false): Msg[] {
  const en = dados?.perfil?.pais === "US", lang = en ? "en-US" : "pt-BR";
  const moeda = (v: number) => new Intl.NumberFormat(lang, { style: "currency", currency: en ? "USD" : "BRL" }).format(v);
  const out: Msg[] = [];
  const m = (tipo: string, title: string, body: string, url: string) => out.push({ tipo, title, body, url, tag: tipo, lang });

  if (pref.mes && (t.dia === 1 || forcar)) {
    const ym = t.hoje.slice(0, 7), mm = dados?.months?.[ym];
    const feito = mm && ((mm.inc || []).length || (mm.exp || []).length);
    const nome = new Intl.DateTimeFormat(lang, { month: "long", timeZone: "UTC" }).format(new Date(ym + "-15T12:00:00Z"));
    if (!feito) m("mes", en ? `${nome[0].toUpperCase() + nome.slice(1)} is here!` : `Começou ${nome}!`,
      en ? "Set up this month’s budget: it takes a few minutes and shows how much is left over." : "Monte o orçamento do mês: leva poucos minutos e mostra quanto vai sobrar.", "./#orcamento");
  }

  if (pref.acertos) {
    const rows = (dados?.rec || []).flatMap((c: Rec) => recRows(c, en)).filter((r: Rec) => !r.pg && r.v > 0 && r.venc);
    const lista = (rs: Rec[]) => {
      const txt = rs.slice(0, 3).map((r: Rec) => `${r.quem || (en ? "Someone" : "Alguém")}: ${moeda(r.v)}${r.oq ? ` (${r.oq})` : ""}`).join("; ");
      return rs.length > 3 ? txt + (en ? ` and ${rs.length - 3} more` : ` e mais ${rs.length - 3}`) : txt;
    };
    const hoje = rows.filter((r: Rec) => r.venc === t.hoje), ontem = rows.filter((r: Rec) => r.venc === t.ontem), atr = rows.filter((r: Rec) => r.venc < t.hoje);
    if (hoje.length) m("acertos", en ? "Payment due today" : "Hoje é dia de receber", lista(hoje) + ".", "./#receber");
    else if (ontem.length) m("acertos", en ? "Payment is late" : "Ficou para trás", (en ? "Not paid yesterday: " : "Não pagou ontem: ") + lista(ontem) + (en ? ". Send a reminder on WhatsApp?" : ". Que tal mandar um lembrete no WhatsApp?"), "./#receber");
    else if (atr.length && (t.segunda || forcar)) {
      const tot = atr.reduce((s: number, r: Rec) => s + r.v, 0);
      m("acertos", en ? `${moeda(tot)} still to collect` : `Faltam receber ${moeda(tot)}`,
        en ? (atr.length === 1 ? "1 payment is late. " : `${atr.length} payments are late. `) + lista(atr) + "."
          : (atr.length === 1 ? "1 pagamento atrasado. " : `${atr.length} pagamentos atrasados. `) + lista(atr) + ".", "./#receber");
    }
  }

  // Cartões (opcional): 3 dias antes e no dia do vencimento de cada cartão com "avisar" marcado. Cálculo da fatura igual ao ctFatura do site.
  {
    const cs = (dados?.cartoes || []).filter((c: Rec) => c.av !== false && +c.venc >= 1);
    const hojeD = new Date(t.hoje + "T12:00:00Z"), y = hojeD.getUTCFullYear(), m0 = hojeD.getUTCMonth();
    const vence: string[] = [], logo: string[] = [];
    for (const c of cs) {
      const V = +c.venc, F = +c.fech || (V > 7 ? V - 7 : V + 21), nome = String(c.n || "").trim() || (en ? "card" : "cartão");
      for (const k of [0, 1]) {
        const dia = diaEm(y, m0 + k, V), fm = F < V ? m0 + k : m0 + k - 1, fim = diaEm(y, fm, F), ini = diaEm(y, fm - 1, F);
        const tot = (dados?.log || []).filter((x: Rec) => x.ct === c.id && x.dt > ini && x.dt <= fim).reduce((s: number, x: Rec) => s + (+x.v || 0), 0);
        const txt = tot > 0 ? `${nome} (${moeda(tot)})` : nome;
        const em3 = new Date(dia + "T12:00:00Z"); em3.setUTCDate(em3.getUTCDate() - 3);
        if (dia === t.hoje) vence.push(txt); else if (em3.toISOString().slice(0, 10) === t.hoje || (forcar && k === 0 && dia > t.hoje)) logo.push(txt);
      }
    }
    const jun = (xs: string[]) => xs.length > 1 ? xs.slice(0, -1).join(", ") + (en ? " and " : " e ") + xs[xs.length - 1] : xs[0];
    if (vence.length) m("cartao", en ? "Card bill due today" : "Hoje vence a fatura",
      (en ? (vence.length > 1 ? "Bills due today: " : "Bill due today: ") : (vence.length > 1 ? "Vencem hoje as faturas: " : "Vence hoje a fatura do ")) + jun(vence) + ".", "./#gastos");
    else if (logo.length) m("cartao", en ? "Card bill due soon" : "Fatura vence em 3 dias",
      (en ? "Coming up: " : "Prepare o pagamento: ") + jun(logo) + ".", "./#gastos");
  }

  // Contas fixas: na véspera e no dia do vencimento de cada conta ainda não paga com "avisar" marcado. Mesmas regras de fxMes no site.
  {
    const amanhaD = new Date(t.hoje + "T12:00:00Z"); amanhaD.setUTCDate(amanhaD.getUTCDate() + 1);
    const amanha = amanhaD.toISOString().slice(0, 10), nomes: Record<string, string[]> = { [t.hoje]: [], [amanha]: [] };
    for (const dia of [t.hoje, amanha]) {
      const ym = dia.slice(0, 7), [y, mm] = ym.split("-").map(Number);
      for (const f of dados?.fixas || []) {
        if (f.av === false || !f.ini || f.ini > ym || (f.fim && ym > f.fim) || f.pul?.[ym] || diaEm(y, mm - 1, +f.dia || 1) !== dia) continue;
        if ((dados?.log || []).some((x: Rec) => x.fx === f.id && x.fxm === ym)) continue;
        const v = +(f.vs?.[ym] ?? f.v) || 0, nome = String(f.d || "").trim() || (en ? "Bill" : "Conta");
        nomes[dia].push(v > 0 ? `${nome} (${moeda(v)})` : nome);
      }
    }
    const lista = (xs: string[]) => xs.length > 4 ? xs.slice(0, 4).join(", ") + (en ? ` and ${xs.length - 4} more` : ` e mais ${xs.length - 4}`) : xs.length > 1 ? xs.slice(0, -1).join(", ") + (en ? " and " : " e ") + xs[xs.length - 1] : xs[0];
    const h = nomes[t.hoje], a = nomes[amanha];
    if (h.length || a.length) m("fixas", h.length ? (en ? (h.length > 1 ? "Bills due today" : "Bill due today") : (h.length > 1 ? "Contas vencem hoje" : "Conta vence hoje")) : (en ? (a.length > 1 ? "Bills due tomorrow" : "Bill due tomorrow") : (a.length > 1 ? "Contas vencem amanhã" : "Conta vence amanhã")),
      [h.length ? (en ? "Today: " : "Hoje: ") + lista(h) + "." : "", a.length ? (en ? "Tomorrow: " : "Amanhã: ") + lista(a) + "." : "", en ? "Already paid? Tap Paid in the app." : "Já pagou? Toque em Paguei no app."].filter(Boolean).join(" "), "./#gastos");
  }

  if (pref.gastos) {
    const anotou = (dados?.log || []).some((x: Rec) => x.dt === t.hoje);
    if (!anotou) m("gastos", en ? "Logged today’s spending?" : "Já anotou seus gastos hoje?",
      en ? "It takes 10 seconds and keeps your month on track. Nothing spent? Great!" : "Leva 10 segundos e mantém o mês no rumo. Não gastou nada? Melhor ainda!", "./#gastos");
  }
  return out;
}

// ---------- A rodada de hora em hora ----------
async function rodada(simular: boolean) {
  const { data: aps, error } = await db.from("avisos_aparelhos").select("endpoint,user_id,p256dh,auth");
  if (error) throw error;
  const porPessoa = new Map<string, Aparelho[]>();
  for (const a of aps ?? []) porPessoa.set(a.user_id, [...(porPessoa.get(a.user_id) ?? []), a]);
  const ids = [...porPessoa.keys()];
  const res = { pessoas: ids.length, enviados: 0, simulado: [] as unknown[] };
  for (let i = 0; i < ids.length; i += 100) {
    const lote = ids.slice(i, i + 100);
    const { data: prefs } = await db.from("avisos").select("*").in("user_id", lote);
    const agora = (prefs ?? []).map((p) => ({ p, t: agoraNoFuso(p.fuso) })).filter((x) => simular || x.t.hora === x.p.hora);
    if (!agora.length) continue;
    const { data: planos } = await db.from("planos").select("user_id,dados").in("user_id", agora.map((x) => x.p.user_id));
    const dadosDe = new Map((planos ?? []).map((r) => [r.user_id, r.dados]));
    for (const { p, t } of agora) {
      const env = { ...(p.enviados ?? {}) };
      const ms = mensagens(dadosDe.get(p.user_id) ?? {}, p, t, simular).filter((m) => simular || env[m.tipo] !== t.hoje);
      if (simular) { res.simulado.push({ user_id: p.user_id, hora: p.hora, agora: t, mensagens: ms }); continue; }
      for (const m of ms) { if (await enviar(porPessoa.get(p.user_id) ?? [], m)) { env[m.tipo] = t.hoje; res.enviados++; } }
      if (ms.length) await db.from("avisos").update({ enviados: env }).eq("user_id", p.user_id);
    }
  }
  return res;
}

// ---------- Assinatura nova do Peregrino Estudioso ----------
async function assinou(uid: string) {
  const { data: profs, error } = await db.from("aulas_professores").select("user_id");
  if (error) throw error;
  const ids = (profs ?? []).map((p) => p.user_id);
  const { data: aps, error: e2 } = await db.from("avisos_aparelhos").select("endpoint,user_id,p256dh,auth").in("user_id", [uid, ...ids]);
  if (e2) throw e2;
  const { data: u } = await db.auth.admin.getUserById(uid);
  const m = { tipo: "estudioso", lang: "pt-BR" };
  const aluno = await enviar((aps ?? []).filter((a) => a.user_id === uid), {
    ...m, tag: "estudioso", url: "./#aulas/painel", title: "Assinatura confirmada!",
    body: "Sua primeira aula ao vivo será agendada em até 7 dias. Enquanto isso, comece pela trilha.",
  });
  const professor = await enviar((aps ?? []).filter((a) => ids.includes(a.user_id)), {
    ...m, tag: "estudioso-" + uid, url: "./#aulas/alunos", title: "Novo assinante do Peregrino Estudioso",
    body: `${u?.user?.email ?? "Uma pessoa"} assinou. Agende a primeira aula em até 7 dias.`,
  });
  return { aluno, professor };
}

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-avisos",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const resp = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  await carregarChaves().catch((e) => console.error("chaves:", String(e)));
  if (!VAPID.pub || !VAPID.priv) return resp({ erro: "Faltam as chaves VAPID (veja AVISOS.md)." }, 500);
  const corpo = await req.json().catch(() => ({}));
  try {
    if (corpo.assinou !== undefined) {
      if (!SEGREDO || req.headers.get("x-avisos") !== SEGREDO) return resp({ erro: "Não autorizado." }, 401);
      if (!/^[0-9a-f-]{36}$/.test(String(corpo.assinou))) return resp({ erro: "Pedido inválido." }, 400);
      return resp(await assinou(String(corpo.assinou)));
    }
    // Agendamento (ou o dono, para conferir sem enviar: { "simular": true }).
    if (SEGREDO && req.headers.get("x-avisos") === SEGREDO) return resp(await rodada(!!corpo.simular));

    // Pessoa logada: aviso de teste nos aparelhos dela.
    const jwt = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const { data: u } = await db.auth.getUser(jwt);
    if (!u?.user) return resp({ erro: "Entre na sua conta." }, 401);
    if (!corpo.teste) return resp({ erro: "Pedido inválido." }, 400);
    const { data: aps } = await db.from("avisos_aparelhos").select("endpoint,user_id,p256dh,auth").eq("user_id", u.user.id);
    const en = corpo.lang === "en";
    const n = await enviar(aps ?? [], {
      tipo: "teste", tag: "teste", lang: en ? "en-US" : "pt-BR", url: "./#perfil",
      title: en ? "All set!" : "Tudo certo!",
      body: en ? "Notifications are on. We’ll only remind you of what you chose." : "Os avisos estão ligados. Vamos lembrar só do que você escolheu.",
    });
    return resp({ enviados: n, aparelhos: (aps ?? []).length });
  } catch (e) {
    console.error(e);
    return resp({ erro: "Não foi possível enviar agora." }, 500);
  }
});
