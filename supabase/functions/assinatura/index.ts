// O Peregrino Investidor: o site chama esta função para assinar, cancelar ou conferir o Peregrino+.
// Só aceita pessoas logadas (o Supabase confere o login antes). PREPARADA, MAS NÃO PUBLICADA: veja COBRANCA.md.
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
async function sincronizar(preapprovalId: string) {
  const a = await mp(`/preapproval/${encodeURIComponent(preapprovalId)}`);
  const uid = a.external_reference;
  if (!uid || !/^[0-9a-f-]{36}$/.test(uid)) return null;
  const { data: antes } = await db.from("assinaturas").select("valido_ate,assinatura_id").eq("user_id", uid).maybeSingle();
  // Uma assinatura nova que ainda não foi paga não apaga outra que está ativa.
  if (a.status === "pending" && antes?.assinatura_id && antes.assinatura_id !== a.id) return null;
  const proximo = a.next_payment_date ? new Date(a.next_payment_date) : null;
  let validoAte: string | null = antes?.valido_ate ?? null;
  if (a.status === "authorized" && proximo) {
    // Dá 3 dias de folga para a cobrança da renovação cair.
    validoAte = new Date(proximo.getTime() + 3 * 864e5).toISOString();
  }
  const linha = {
    user_id: uid,
    plano: a.status === "authorized" || (validoAte && new Date(validoAte) > new Date()) ? "plus" : "gratis",
    status: a.status,
    periodo: a.auto_recurring?.frequency === 12 ? "ano" : "mes",
    valido_ate: validoAte,
    provedor: "mercadopago",
    cliente_id: a.payer_id ? String(a.payer_id) : null,
    assinatura_id: a.id,
    atualizado: new Date().toISOString(),
  };
  const { error } = await db.from("assinaturas").upsert(linha);
  if (error) throw error;
  return linha;
}
// ---------- fim da parte comum ----------

// Preços do Brasil. Se mudar aqui, mude também PRECOS em index.html.
const PRECOS = { mes: 14.9, ano: 119 };
// Para um teste com dinheiro de verdade: crie o segredo PRECO_TESTE (por exemplo 2) e toda assinatura nova sai por esse valor. Apague o segredo depois.
const PRECO_TESTE = Number(Deno.env.get("PRECO_TESTE") ?? "") || 0;
const SITE = Deno.env.get("SITE_URL") ?? "https://operegrinoinvestidor.github.io/planejadorfinanceiro/";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const resp = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const jwt = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  const { data: u } = await db.auth.getUser(jwt);
  const user = u?.user;
  if (!user) return resp({ erro: "Entre na sua conta." }, 401);
  const { acao, periodo, email } = await req.json().catch(() => ({}));
  try {
    if (acao === "assinar") {
      const p = periodo === "mes" ? "mes" : "ano";
      const a = await mp("/preapproval", {
        method: "POST",
        body: JSON.stringify({
          reason: p === "ano" ? "Peregrino+ anual" : "Peregrino+ mensal",
          external_reference: user.id,
          // E-mail da conta no Mercado Pago (a pessoa pode digitar outro no site); se não vier, usa o da conta do Peregrino.
          payer_email: typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email.slice(0, 200) : user.email,
          back_url: SITE + "?assinatura=ok#planos",
          status: "pending",
          auto_recurring: { frequency: p === "ano" ? 12 : 1, frequency_type: "months", transaction_amount: PRECO_TESTE > 0 ? PRECO_TESTE : PRECOS[p], currency_id: "BRL" },
        }),
      });
      return resp({ link: a.init_point });
    }
    // As duas ações abaixo procuram a assinatura mais recente desta pessoa no Mercado Pago.
    const busca = await mp(`/preapproval/search?external_reference=${user.id}&sort=date_created:desc&limit=10`);
    const lista: { id: string; status: string }[] = busca.results ?? [];
    if (acao === "cancelar") {
      const ativa = lista.find((a) => a.status === "authorized" || a.status === "paused");
      if (!ativa) return resp({ erro: "Nenhuma assinatura ativa." }, 404);
      await mp(`/preapproval/${ativa.id}`, { method: "PUT", body: JSON.stringify({ status: "cancelled" }) });
      return resp({ ok: true, assinatura: await sincronizar(ativa.id) });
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
