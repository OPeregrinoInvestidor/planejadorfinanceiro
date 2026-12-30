// Planejador Peregrino: o site chama esta função para assinar, cancelar ou conferir o Peregrino+ ou o Peregrino Empresas
// (com produto: "empresas") ou o Peregrino Estudioso (com produto: "estudos"), e para excluir a conta.
// Só aceita pessoas logadas (o Supabase confere o login antes).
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

// Preços do Brasil. Se mudar aqui, mude também PRECOS em index.html.
const PRECOS = { mes: 14.9, ano: 119 };
// Peregrino Estudioso: o Peregrino+ mais as aulas. Se mudar, mude também PRECOS_ESTUDOS em index.html. Não tem mês grátis.
const PRECOS_ESTUDOS = { mes: 197, ano: 1997 };
// Para um teste com dinheiro de verdade: crie o segredo PRECO_TESTE (por exemplo 2) e toda assinatura nova sai por esse valor. Apague o segredo depois.
const PRECO_TESTE = Number(Deno.env.get("PRECO_TESTE") ?? "") || 0;
// Mês grátis: igual a TESTE_DIAS e INICIO_COBRANCA em index.html. Quem assina durante o teste só paga a partir do fim dele.
const TESTE_DIAS = 30;
const INICIO_COBRANCA = "2026-12-12T00:00:00-03:00";
function fimTeste(criado: string) {
  let ini = new Date(criado);
  const c = new Date(INICIO_COBRANCA);
  if (c > ini) ini = c;
  return new Date(ini.getTime() + TESTE_DIAS * 864e5);
}
// Peregrino Empresas: módulo à parte, com preço e teste próprios. Se mudar, mude também PRECO e TESTE em empresas.js.
const PRECOS_EMPRESAS = { mes: 29.9, ano: 249 };
const TESTE_EMPRESAS = 30;
// O teste do Peregrino Empresas começa no cadastro da primeira empresa (dados.emp.inicio no planejamento da pessoa).
// Nunca passa de 30 dias a partir de hoje, mesmo que a data guardada esteja errada.
async function fimTesteEmpresas(uid: string) {
  const { data } = await db.from("planos").select("dados").eq("user_id", uid).maybeSingle();
  const ini = new Date(data?.dados?.emp?.inicio ?? "");
  if (isNaN(ini.getTime())) return null;
  const fim = new Date(Math.min(ini.getTime() + TESTE_EMPRESAS * 864e5, Date.now() + TESTE_EMPRESAS * 864e5));
  return fim > new Date() ? fim : null;
}
// As assinaturas de uma pessoa num produto: busca pela referência e confere a referência exata.
async function assinaturasDe(ref: string) {
  const busca = await mp(`/preapproval/search?external_reference=${encodeURIComponent(ref)}&sort=date_created:desc&limit=20`);
  return ((busca.results ?? []) as { id: string; status: string; external_reference?: string; date_created?: string }[]).filter((x) => x.external_reference === ref);
}

// Quem cancela a primeira assinatura até estes dias depois do primeiro pagamento recebe esse pagamento de volta, automaticamente. 0 desliga.
const DIAS_REEMBOLSO = 7;
const SITE = Deno.env.get("SITE_URL") ?? "https://planejadorperegrino.com.br/";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const resp = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, "Content-Type": "application/json" } });

// Todos os pagamentos já cobrados desta pessoa, em todas as assinaturas dela (aprovados, devolvidos ou contestados).
async function pagamentosDaPessoa(lista: { id: string }[]) {
  let n = 0;
  for (const a of lista) {
    const r = await mp(`/authorized_payments/search?preapproval_id=${encodeURIComponent(a.id)}&limit=50`).catch(() => ({ results: [] }));
    n += (r.results ?? []).filter((x: { payment?: { id?: number; status?: string } }) =>
      x.payment?.id && ["approved", "refunded", "charged_back"].includes(String(x.payment.status))).length;
  }
  return n;
}

// Cancela uma assinatura. Direito de desistência (CDC art. 49, veja termos.html): se for o PRIMEIRO pagamento da pessoa
// e ela cancelar em até 7 dias, esse pagamento volta inteiro. Renovações e quem já assinou antes não têm devolução automática,
// para ninguém assinar, cancelar e receber de volta várias vezes.
async function cancelar(id: string, lista: { id: string }[]) {
  await mp(`/preapproval/${id}`, { method: "PUT", body: JSON.stringify({ status: "cancelled" }) });
  const ult = await ultimoPagamento(id);
  if (!ult || ult.status !== "approved" || Date.now() - new Date(ult.data).getTime() > DIAS_REEMBOLSO * 864e5) return null;
  if ((await pagamentosDaPessoa(lista)) !== 1) {
    console.log(`Pagamento ${ult.id} não devolvido: não é o primeiro pagamento da pessoa.`);
    return null;
  }
  await mp(`/v1/payments/${ult.id}/refunds`, { method: "POST", body: "{}", headers: { "X-Idempotency-Key": `reembolso-${ult.id}` } });
  console.log(`Pagamento ${ult.id} devolvido porque a primeira assinatura foi cancelada em até ${DIAS_REEMBOLSO} dias.`);
  return { valor: ult.valor, data: ult.data };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const jwt = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  const { data: u } = await db.auth.getUser(jwt);
  const user = u?.user;
  if (!user) return resp({ erro: "Entre na sua conta." }, 401);
  const { acao, periodo, email, produto } = await req.json().catch(() => ({}));
  // produto "empresas": Peregrino Empresas (outra referência, outra tabela, outro preço). Sem produto: Peregrino+.
  const emp = produto === "empresas";
  // produto "estudos": Peregrino Estudioso (outra referência e outro preço, na mesma tabela do Peregrino+).
  const est = produto === "estudos";
  const ref = emp ? `emp:${user.id}` : est ? `est:${user.id}` : user.id;
  const tabela = emp ? "assinaturas_empresas" : "assinaturas";
  try {
    if (acao === "assinar") {
      const p = periodo === "mes" ? "mes" : "ano";
      // Quem já assina: não deixa assinar o mesmo período de novo. Na troca do mensal para o anual,
      // o anual só começa a cobrar no dia da próxima cobrança do mensal, e o mensal é cancelado quando o anual fica ativo.
      const atuais = await assinaturasDe(ref).catch(() => []);
      const ativa = atuais.find((x: { status: string }) => x.status === "authorized") as { auto_recurring?: { frequency?: number }; next_payment_date?: string } | undefined;
      if (ativa && (ativa.auto_recurring?.frequency === 12 ? "ano" : "mes") === p) return resp({ erro: "Você já assina este plano." }, 409);
      // O Estudioso já inclui o Peregrino+: não deixa assinar o mais barato por cima sem cancelar antes.
      if (!emp && !est && (await assinaturasDe(`est:${user.id}`).catch(() => [])).some((x) => x.status === "authorized")) {
        return resp({ erro: "O seu Peregrino Estudioso já inclui o Peregrino+." }, 409);
      }
      let comeco: string | null = ativa?.next_payment_date && new Date(ativa.next_payment_date) > new Date() ? ativa.next_payment_date : null;
      // Ainda no mês grátis e sem assinatura ativa: a primeira cobrança fica para o fim do teste.
      // No Estudioso não há teste: as aulas abrem e a cobrança acontece na hora.
      const fim = emp ? await fimTesteEmpresas(user.id) : est ? null : fimTeste(user.created_at);
      if (!comeco && fim && fim > new Date()) comeco = fim.toISOString();
      // Quem cancelou mas ainda tem período pago: a nova assinatura só cobra quando esse período acaba.
      const { data: linhaAtual } = await db.from(tabela).select("*").eq("user_id", user.id).maybeSingle();
      // No Estudioso, só conta o período pago das aulas: sobra do Peregrino+ não adia a cobrança.
      const pagoAte = est ? linhaAtual?.aulas_ate : linhaAtual?.valido_ate;
      if (linhaAtual?.status === "cancelled" && pagoAte) {
        const fimPago = new Date(new Date(pagoAte).getTime() - 3 * 864e5);
        if (fimPago > new Date() && (!comeco || fimPago > new Date(comeco))) comeco = fimPago.toISOString();
      }
      const a = await mp("/preapproval", {
        method: "POST",
        body: JSON.stringify({
          reason: (emp ? "Peregrino Empresas " : est ? "Peregrino Estudioso " : "Peregrino+ ") + (p === "ano" ? "anual" : "mensal"),
          external_reference: ref,
          // E-mail da conta no Mercado Pago (a pessoa pode digitar outro no site); se não vier, usa o da conta do Peregrino.
          payer_email: typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email.slice(0, 200) : user.email,
          back_url: SITE + (emp ? "?assinatura=ok#empresas/empresa" : "?assinatura=ok#planos"),
          status: "pending",
          auto_recurring: { frequency: p === "ano" ? 12 : 1, frequency_type: "months", transaction_amount: PRECO_TESTE > 0 ? PRECO_TESTE : (emp ? PRECOS_EMPRESAS : est ? PRECOS_ESTUDOS : PRECOS)[p], currency_id: "BRL", ...(comeco ? { start_date: comeco } : {}) },
        }),
      });
      return resp({ link: a.init_point });
    }
    // As ações abaixo procuram as assinaturas desta pessoa no Mercado Pago.
    // Cancelar e conferir valem para o plano que a pessoa tiver, Peregrino+ ou Estudioso: usa a assinatura ativa ou, sem ativa, a mais nova.
    let lista = await assinaturasDe(ref);
    if (!emp) {
      const outra = await assinaturasDe(est ? user.id : `est:${user.id}`);
      const ativa = (l: { status: string }[]) => l.some((a) => a.status === "authorized" || a.status === "paused");
      const nova = (l: { status: string; date_created?: string }[]) => l.find((a) => a.status !== "pending")?.date_created ?? "";
      if (ativa(outra) ? !ativa(lista) : !ativa(lista) && nova(outra) > nova(lista)) lista = outra;
    }
    if (acao === "cancelar") {
      const ativa = lista.find((a) => a.status === "authorized" || a.status === "paused");
      if (!ativa) return resp({ erro: "Nenhuma assinatura ativa." }, 404);
      const devolvido = await cancelar(ativa.id, lista);
      return resp({ ok: true, devolvido, assinatura: await sincronizar(ativa.id) });
    }
    if (acao === "excluir") {
      // Excluir a conta: primeiro cancela no Mercado Pago tudo que ainda cobra (senão a pessoa seguiria sendo cobrada sem conta),
      // depois apaga a conta. Os dados (planos, assinaturas, avisos) saem junto, pela ligação com a conta.
      // Cancela as de todos os produtos: Peregrino+, Peregrino Estudioso e Peregrino Empresas.
      let devolvido: { valor: number; data: string } | null = null;
      for (const l of [await assinaturasDe(user.id), await assinaturasDe(`est:${user.id}`), await assinaturasDe(`emp:${user.id}`).catch(() => [])]) {
        for (const a of l) {
          if (a.status === "authorized" || a.status === "paused" || a.status === "pending") devolvido = (await cancelar(a.id, l)) ?? devolvido;
        }
      }
      const { error } = await db.auth.admin.deleteUser(user.id);
      if (error) throw error;
      console.log(`Conta ${user.id} excluída pela própria pessoa.`);
      return resp({ ok: true, devolvido });
    }
    if (acao === "conferir") {
      const a = lista.find((x) => x.status === "authorized") ?? lista[0];
      return resp({ ok: true, assinatura: a ? await sincronizar(a.id) : null });
    }
    return resp({ erro: "Ação desconhecida." }, 400);
  } catch (e) {
    console.error(e);
    return resp({ erro: "Falha ao falar com o Mercado Pago." }, 502);
  }
});
