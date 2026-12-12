// O Peregrino Investidor: recebe os avisos do Mercado Pago sobre assinaturas e atualiza a tabela "assinaturas".
// PREPARADA, MAS NÃO PUBLICADA: veja COBRANCA.md. Publique com --no-verify-jwt (quem chama é o Mercado Pago, não um usuário).
// Segurança: o aviso só diz "a assinatura X mudou". A função busca a assinatura X direto no Mercado Pago com a chave secreta,
// então um aviso falso não consegue liberar o Peregrino+ para ninguém. Se MP_WEBHOOK_SECRET existir, a assinatura do aviso também é conferida.
import { mp, sincronizar } from "../_shared/mercadopago.ts";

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
      if (pg.preapproval_id) await sincronizar(pg.preapproval_id);
    }
  } catch (e) {
    console.error(e);
    return new Response("erro", { status: 500 }); // o Mercado Pago tenta de novo depois
  }
  return new Response("ok");
});
