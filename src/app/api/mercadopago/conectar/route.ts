import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getViewer } from "@/lib/auth";
import { authorizationUrl, isMercadoPagoConfigured } from "@/lib/mercadopago";
import { redirectUri, STATE_COOKIE } from "../oauth";

/** Leva o professor ao Mercado Pago para autorizar a plataforma a vender em nome dele. */
export async function GET(request: Request) {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.redirect(new URL("/entrar?next=/recebimentos", request.url));
  if (!viewer.isTeacher) return NextResponse.redirect(new URL("/inicio", request.url));
  if (!isMercadoPagoConfigured()) return NextResponse.redirect(new URL("/recebimentos?mp=indisponivel", request.url));

  const state = randomBytes(24).toString("base64url");
  const response = NextResponse.redirect(authorizationUrl(state, redirectUri(request)));
  response.cookies.set(STATE_COOKIE, `${state}.${viewer.id}`, {
    httpOnly: true,
    secure: request.url.startsWith("https://"),
    sameSite: "lax",
    maxAge: 600,
    path: "/api/mercadopago",
  });
  return response;
}
