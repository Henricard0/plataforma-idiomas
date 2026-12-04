import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getViewer } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { exchangeCode, MercadoPagoError } from "@/lib/mercadopago";
import { saveTeacherTokens } from "@/lib/mercadopago-accounts";
import { redirectUri, STATE_COOKIE } from "../oauth";

/** O Mercado Pago devolve o professor para cá depois que ele autoriza (ou recusa). */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const back = (result: string) => {
    const response = NextResponse.redirect(new URL(`/recebimentos?mp=${result}`, request.url));
    response.cookies.set(STATE_COOKIE, "", { maxAge: 0, path: "/api/mercadopago" });
    return response;
  };

  const viewer = await getViewer();
  if (!viewer?.isTeacher) return back("erro");

  const saved = (await cookies()).get(STATE_COOKIE)?.value ?? "";
  const [state, teacherId] = saved.split(".");
  const code = url.searchParams.get("code");
  if (!code) return back("cancelado");
  if (!state || state !== url.searchParams.get("state") || teacherId !== viewer.id) return back("erro");

  try {
    const tokens = await exchangeCode(code, redirectUri(request));
    await saveTeacherTokens(createAdminClient(), viewer.id, tokens, Date.now());
  } catch (err) {
    console.error("[mercadopago] oauth:", err instanceof MercadoPagoError ? `${err.status} ${err.message}` : err);
    return back("erro");
  }
  return back("conectado");
}
