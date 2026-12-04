export const STATE_COOKIE = "mp_oauth_state";

/** URL de retorno do OAuth. Precisa ser exatamente a cadastrada na aplicação do Mercado Pago. */
export function redirectUri(request: Request) {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? new URL(request.url).origin;
  return `${site}/api/mercadopago/retorno`;
}
