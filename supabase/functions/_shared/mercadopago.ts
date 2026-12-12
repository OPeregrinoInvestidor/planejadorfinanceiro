// O Peregrino Investidor: conversa com o Mercado Pago e grava na tabela "assinaturas".
// Usado pelas funções "assinatura" e "pagamento-webhook". A chave secreta (MP_ACCESS_TOKEN) fica só nos segredos do Supabase.
import { createClient } from "npm:@supabase/supabase-js@2";

export const MP = "https://api.mercadopago.com";
export const token = () => Deno.env.get("MP_ACCESS_TOKEN") ?? "";
export const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

export async function mp(path: string, init: RequestInit = {}) {
  const r = await fetch(MP + path, {
    ...init,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Mercado Pago ${r.status}: ${j.message ?? ""}`);
  return j;
}

// Lê a assinatura direto no Mercado Pago (nunca confia no que chegou no aviso) e grava o resultado.
// Status do Mercado Pago: pending (sem cartão ainda), authorized (ativa), paused, cancelled.
export async function sincronizar(preapprovalId: string) {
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
