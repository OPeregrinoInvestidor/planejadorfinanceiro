// Planejador Peregrino: recebe os avisos do Mercado Pago sobre assinaturas e pagamentos e atualiza a tabela "assinaturas"
// (Peregrino+) ou "assinaturas_empresas" (Peregrino Empresas, external_reference começando por "emp:").
// Se um pagamento for devolvido ou contestado, a assinatura é cancelada e o Peregrino+ sai na hora.
// Publique com "Verify JWT" desligado (quem chama é o Mercado Pago, não um usuário).
// Segurança: o aviso só diz "a assinatura X mudou". A função busca a assinatura X direto no Mercado Pago com a chave secreta,
// então um aviso falso não consegue liberar o Peregrino+ para ninguém. Se MP_WEBHOOK_SECRET existir, a assinatura do aviso também é conferida.
// ---------- Mercado Pago e tabela "assinaturas" (igual nas duas funções) ----------
import { createClient } from "npm:@supabase/supabase-js@2";

const MP = "https://api.mercadopago.com";
const token = () => Deno.env.get("MP_ACCESS_TOKEN") ?? "";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

async function mp(path: string, init: RequestInit = {}) {
  const r = await fetch(MP + path, {
    ...init,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const j = await r.json().catch(() => ({}));
  // Mostra nos Logs da função a resposta inteira do Mercado Pago (motivo do erro), nunca a chave.
  if (!r.ok) throw new Error(`Mercado Pago ${r.status} em ${init.method ?? "GET"} ${path.split("?")[0]}: ${JSON.stringify(j)}`);
  return j;
}

// Lê a assinatura direto no Mercado Pago (nunca confia no que chegou no aviso) e grava o resultado.
// Status do Mercado Pago: pending (sem cartão ainda), authorized (ativa), paused, cancelled.
// Pagamento devolvido (reembolso feito no Mercado Pago) ou contestado no cartão.
const DEVOLVIDO = ["refunded", "charged_back"];

// O pagamento mais recente da assinatura, lido direto no Mercado Pago: id, status, valor e data.
async function ultimoPagamento(preapprovalId: string) {
  const r = await mp(`/authorized_payments/search?preapproval_id=${encodeURIComponent(preapprovalId)}&limit=50`).catch(() => ({ results: [] }));
  const pagos = (r.results ?? []).filter((x: { payment?: { id?: number } }) => x.payment?.id)
    .sort((x: { date_created?: string }, y: { date_created?: string }) => String(y.date_created ?? "").localeCompare(String(x.date_created ?? "")));
  if (!pagos.length) return null;
  const p = await mp(`/v1/payments/${pagos[0].payment.id}`).catch(() => null);
  if (!p) return null;
  return { id: String(p.id), status: String(p.status), valor: Number(p.transaction_amount ?? 0), data: String(p.date_approved ?? p.date_created ?? "") };
}

// Assinatura nova do Peregrino Estudioso: a função "avisos" manda uma notificação para a pessoa e outra para o professor.
// Se o aviso falhar, a assinatura continua valendo.
async function avisarAssinatura(uid: string) {
  try {
    const { data } = await db.rpc("avisos_chaves");
    const segredo = Deno.env.get("AVISOS_SEGREDO") || (Array.isArray(data) ? data[0] : data)?.seg;
    if (!segredo) return;
    const r = await fetch(Deno.env.get("SUPABASE_URL") + "/functions/v1/avisos", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-avisos": segredo },
      body: JSON.stringify({ assinou: uid }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error(`Aviso de assinatura nova: ${r.status}`);
  } catch (e) { console.error("Aviso de assinatura nova:", String(e)); }
}

async function sincronizar(preapprovalId: string) {
  const a = await mp(`/preapproval/${encodeURIComponent(preapprovalId)}`);
  // external_reference: o id da pessoa (Peregrino+), "est:" + o id (Peregrino Estudioso, que inclui o Peregrino+ e as aulas)
  // ou "emp:" + o id (Peregrino Empresas, que fica em outra tabela).
  const ref = String(a.external_reference ?? "");
  const emp = ref.startsWith("emp:");
  const est = ref.startsWith("est:");
  const uid = emp || est ? ref.slice(4) : ref;
  if (!/^[0-9a-f-]{36}$/.test(uid)) return null;
  const tabela = emp ? "assinaturas_empresas" : "assinaturas";
  const { data: antes } = await db.from(tabela).select("*").eq("user_id", uid).maybeSingle();
  // Só a assinatura atual manda na linha. Outra só a substitui quando fica ativa (por exemplo, na troca do mensal para o anual).
  if (antes?.assinatura_id && antes.assinatura_id !== a.id && a.status !== "authorized") {
    // Um Estudioso antigo devolvido ou contestado ainda tira as aulas que estavam pagas por ele.
    if (est && antes.aulas_ate && new Date(antes.aulas_ate) > new Date() && DEVOLVIDO.includes((await ultimoPagamento(a.id))?.status ?? "")) {
      await db.from(tabela).update({ aulas_ate: new Date().toISOString() }).eq("user_id", uid);
    }
    return null;
  }
  // Se o último pagamento foi devolvido ou contestado, a assinatura é cancelada e o Peregrino+ pago acaba na hora.
  const ult = await ultimoPagamento(a.id);
  const devolvido = !!ult && DEVOLVIDO.includes(ult.status);
  if (devolvido && (a.status === "authorized" || a.status === "paused")) {
    await mp(`/preapproval/${a.id}`, { method: "PUT", body: JSON.stringify({ status: "cancelled" }) });
    a.status = "cancelled";
  }
  const proximo = a.next_payment_date ? new Date(a.next_payment_date) : null;
  let validoAte: string | null = antes?.assinatura_id === a.id ? antes?.valido_ate ?? null : null;
  if (a.status === "authorized" && proximo) {
    // Dá 3 dias de folga para a cobrança da renovação cair.
    validoAte = new Date(proximo.getTime() + 3 * 864e5).toISOString();
  }
  if (devolvido && (!validoAte || new Date(validoAte) > new Date())) validoAte = new Date().toISOString();
  const resumo = a.summarized ?? {};
  const linha: Record<string, unknown> = {
    user_id: uid,
    plano: a.status === "authorized" || (validoAte && new Date(validoAte) > new Date()) ? (emp ? "empresas" : est ? "estudos" : "plus") : "gratis",
    // "refunded" quando o pagamento foi devolvido; senão, o mesmo status do Mercado Pago.
    status: devolvido ? "refunded" : a.status,
    periodo: a.auto_recurring?.frequency === 12 ? "ano" : "mes",
    valido_ate: validoAte,
    provedor: "mercadopago",
    cliente_id: a.payer_id ? String(a.payer_id) : null,
    assinatura_id: a.id,
    atualizado: new Date().toISOString(),
    // Só o Estudioso mexe nesta data. Quem troca para o Peregrino+ continua com as aulas até o fim do que já pagou.
    ...(est ? { aulas_ate: validoAte } : {}),
  };
  // Colunas novas (rode supabase/assinaturas.sql de novo para criá-las). Se ainda não existirem, grava sem elas.
  const extra = {
    valor: a.auto_recurring?.transaction_amount ?? null,
    ultimo_pagamento: ult?.data || resumo.last_charged_date || (antes?.assinatura_id === a.id ? antes?.ultimo_pagamento ?? null : null),
    proxima_cobranca: a.status === "authorized" ? a.next_payment_date ?? null : null,
  };
  let { error } = await db.from(tabela).upsert({ ...linha, ...extra });
  if (error) ({ error } = await db.from(tabela).upsert(linha));
  // Conta já excluída (a assinatura foi cancelada na exclusão): não há linha para gravar.
  if (error && error.code === "23503") return null;
  if (error) throw error;
  // Só na primeira vez que o Estudioso fica ativo: renovação e troca do mensal para o anual não avisam de novo.
  const nova = est && a.status === "authorized" && !(antes?.plano === "estudos" && ["authorized", "paused"].includes(antes.status));
  // Quando uma assinatura fica ativa, cancela as outras ativas da mesma pessoa e do mesmo produto (troca de plano).
  // O Peregrino+ e o Estudioso são o mesmo produto em dois níveis: um substitui o outro, para ninguém pagar os dois.
  // Confere a referência exata: a do Peregrino+ nunca cancela a do Peregrino Empresas, nem o contrário.
  if (a.status === "authorized") {
    for (const r of emp ? [ref] : [uid, `est:${uid}`]) {
      const busca = await mp(`/preapproval/search?external_reference=${encodeURIComponent(r)}&limit=20`).catch(() => ({ results: [] }));
      for (const o of busca.results ?? []) {
        if (o.external_reference === r && o.id !== a.id && (o.status === "authorized" || o.status === "paused")) {
          await mp(`/preapproval/${o.id}`, { method: "PUT", body: JSON.stringify({ status: "cancelled" }) }).catch(() => {});
        }
      }
    }
  }
  if (nova) await avisarAssinatura(uid);
  return linha;
}
// ---------- fim da parte comum ----------

// Pagamento devolvido ou contestado: cancela a assinatura e tira o Peregrino+ pago na hora (o sincronizar faz isso ao ver a devolução).
async function cancelarPorDevolucao(preapprovalId: string) {
  const linha = await sincronizar(preapprovalId);
  if (linha) console.log(`Assinatura ${preapprovalId} conferida depois de um pagamento devolvido: ${linha.status}.`);
}

async function assinaturaValida(req: Request, dataId: string) {
  const segredo = Deno.env.get("MP_WEBHOOK_SECRET");
  if (!segredo) return true;
  const partes = Object.fromEntries((req.headers.get("x-signature") ?? "").split(",").map((p) => p.trim().split("=")));
  const manifesto = `id:${dataId.toLowerCase()};request-id:${req.headers.get("x-request-id") ?? ""};ts:${partes.ts ?? ""};`;
  const chave = await crypto.subtle.importKey("raw", new TextEncoder().encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", chave, new TextEncoder().encode(manifesto));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex === partes.v1;
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const corpo = await req.json().catch(() => ({}));
  const tipo: string = corpo.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic") ?? "";
  const dataId: string = String(corpo.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "");
  if (!dataId) return new Response("ok");
  if (!(await assinaturaValida(req, url.searchParams.get("data.id") ?? dataId))) return new Response("assinatura inválida", { status: 401 });
  try {
    if (tipo === "subscription_preapproval") {
      await sincronizar(dataId);
    } else if (tipo === "subscription_authorized_payment") {
      // Cobrança mensal ou anual: descobre de qual assinatura é e atualiza a validade.
      const pg = await mp(`/authorized_payments/${encodeURIComponent(dataId)}`);
      if (!pg.preapproval_id) return new Response("ok");
      if (DEVOLVIDO.includes(pg.payment?.status)) await cancelarPorDevolucao(pg.preapproval_id);
      else await sincronizar(pg.preapproval_id);
    } else if (tipo === "payment") {
      // Aviso de pagamento (precisa do evento "Pagamentos" ligado no Mercado Pago). Só age em devolução ou contestação.
      const p = await mp(`/v1/payments/${encodeURIComponent(dataId)}`);
      if (DEVOLVIDO.includes(p.status)) {
        const pre = p.metadata?.preapproval_id ?? p.point_of_interaction?.transaction_data?.subscription_id;
        if (pre) await cancelarPorDevolucao(String(pre));
        else if (/^(emp:|est:)?[0-9a-f-]{36}$/.test(p.external_reference ?? "")) {
          const busca = await mp(`/preapproval/search?external_reference=${encodeURIComponent(p.external_reference)}&limit=20`).catch(() => ({ results: [] }));
          for (const o of busca.results ?? []) if (o.external_reference === p.external_reference && (o.status === "authorized" || o.status === "paused")) await cancelarPorDevolucao(o.id);
        }
      }
    }
  } catch (e) {
    console.error(e);
    return new Response("erro", { status: 500 }); // o Mercado Pago tenta de novo depois
  }
  return new Response("ok");
});
