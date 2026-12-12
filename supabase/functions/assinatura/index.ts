// O Peregrino Investidor: o site chama esta função para assinar, cancelar ou conferir o Peregrino+.
// Só aceita pessoas logadas (o Supabase confere o login antes). PREPARADA, MAS NÃO PUBLICADA: veja COBRANCA.md.
import { db, mp, sincronizar } from "../_shared/mercadopago.ts";

// Preços do Brasil. Se mudar aqui, mude também PRECOS em index.html.
const PRECOS = { mes: 14.9, ano: 119 };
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
  const { acao, periodo } = await req.json().catch(() => ({}));
  try {
    if (acao === "assinar") {
      const p = periodo === "mes" ? "mes" : "ano";
      const a = await mp("/preapproval", {
        method: "POST",
        body: JSON.stringify({
          reason: p === "ano" ? "Peregrino+ anual" : "Peregrino+ mensal",
          external_reference: user.id,
          payer_email: user.email,
          back_url: SITE + "?assinatura=ok#planos",
          status: "pending",
          auto_recurring: { frequency: p === "ano" ? 12 : 1, frequency_type: "months", transaction_amount: PRECOS[p], currency_id: "BRL" },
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
