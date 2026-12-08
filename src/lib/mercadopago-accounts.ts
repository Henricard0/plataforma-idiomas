import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { refreshTokens, type OAuthTokens } from "@/lib/mercadopago";

type Admin = ReturnType<typeof createAdminClient>;

/** Salva (ou atualiza) os tokens do Mercado Pago de um professor. */
export async function saveTeacherTokens(admin: Admin, teacherId: string, tokens: OAuthTokens, now: number) {
  const { error } = await admin.from("mercadopago_accounts").upsert({
    teacher_id: teacherId,
    mp_user_id: String(tokens.user_id),
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token ?? null,
    public_key: tokens.public_key ?? null,
    live_mode: tokens.live_mode ?? true,
    expires_at: new Date(now + tokens.expires_in * 1000).toISOString(),
  });
  if (error) throw new Error(`Não foi possível salvar a conta Mercado Pago (${error.message}).`);
}

/**
 * Token válido para vender em nome do professor. Renova sozinho quando falta menos de 7 dias
 * (o token do Mercado Pago dura 180 dias). Devolve null se o professor não conectou a conta.
 */
export async function teacherAccessToken(admin: Admin, teacherId: string, now: number) {
  const { data } = await admin
    .from("mercadopago_accounts")
    .select("mp_user_id, access_token, refresh_token, expires_at")
    .eq("teacher_id", teacherId)
    .maybeSingle();
  if (!data) return null;

  const expiresAt = new Date(data.expires_at).getTime();
  if (expiresAt - now < 7 * 86_400_000 && data.refresh_token) {
    try {
      const fresh = await refreshTokens(data.refresh_token);
      await saveTeacherTokens(admin, teacherId, fresh, now);
      return { token: fresh.access_token, mpUserId: String(fresh.user_id) };
    } catch (err) {
      console.error("[mercadopago] falha ao renovar token do professor", teacherId, err);
      if (expiresAt <= now) return null;
    }
  }
  return { token: data.access_token, mpUserId: data.mp_user_id };
}

/**
 * Conta Mercado Pago conectada do professor (só o status, nunca os tokens), para exibir nas páginas.
 * Sem a chave secreta do Supabase no servidor, devolve null em vez de derrubar a página.
 */
export async function getPayoutStatus(teacherId: string) {
  if (!process.env.SUPABASE_SECRET_KEY) {
    console.error("[recebimentos] SUPABASE_SECRET_KEY não configurada: não dá para ler a conta Mercado Pago.");
    return null;
  }
  const { data, error } = await createAdminClient()
    .from("mercadopago_accounts")
    .select("mp_user_id, connected_at, live_mode")
    .eq("teacher_id", teacherId)
    .maybeSingle();
  if (error) console.error("[recebimentos] erro ao ler a conta Mercado Pago:", error.message);
  return data ?? null;
}
