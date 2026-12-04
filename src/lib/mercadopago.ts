import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Integração com o Mercado Pago (Checkout Pro + Split de Pagamentos 1:1).
 * Variáveis:
 *   MP_CLIENT_ID / MP_CLIENT_SECRET  da aplicação da plataforma (Suas integrações → Credenciais de produção)
 *   MP_WEBHOOK_SECRET                assinatura secreta dos webhooks (opcional, recomendado)
 *   MP_PLATFORM_USER_ID              user_id da conta da plataforma (opcional; venda dela mesma não tem comissão)
 *   MP_TEST_TOKENS=1                 conecta contas de teste (sandbox)
 *   MP_API_URL / MP_AUTH_URL         (opcional) sobrescrevem as URLs, usado nos testes
 */

export class MercadoPagoError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const apiUrl = () => (process.env.MP_API_URL ?? "https://api.mercadopago.com").replace(/\/$/, "");
const clean = (v: string | undefined) => (v ?? "").trim().replace(/^["']|["']$/g, "");

export function isMercadoPagoConfigured() {
  return Boolean(clean(process.env.MP_CLIENT_ID) && clean(process.env.MP_CLIENT_SECRET));
}

async function call<T>(method: string, path: string, token: string | null, body?: unknown, extraHeaders?: Record<string, string>): Promise<T> {
  const res = await fetch(`${apiUrl()}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...extraHeaders,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    /* resposta sem JSON */
  }
  if (!res.ok) {
    const cause = Array.isArray(data.cause) ? (data.cause[0] as { description?: string } | undefined)?.description : undefined;
    throw new MercadoPagoError(cause ?? (data.message as string) ?? `Erro ${res.status} no Mercado Pago.`, res.status);
  }
  return data as T;
}

export type OAuthTokens = {
  access_token: string;
  refresh_token?: string;
  public_key?: string;
  user_id: number | string;
  expires_in: number;
  live_mode?: boolean;
};

/** Página do Mercado Pago onde o professor autoriza a plataforma a vender em nome dele. */
export function authorizationUrl(state: string, redirectUri: string) {
  const base = (process.env.MP_AUTH_URL ?? "https://auth.mercadopago.com/authorization").replace(/\/$/, "");
  const params = new URLSearchParams({
    client_id: clean(process.env.MP_CLIENT_ID),
    response_type: "code",
    platform_id: "mp",
    state,
    redirect_uri: redirectUri,
  });
  return `${base}?${params}`;
}

export function exchangeCode(code: string, redirectUri: string) {
  return call<OAuthTokens>("POST", "/oauth/token", null, {
    client_id: clean(process.env.MP_CLIENT_ID),
    client_secret: clean(process.env.MP_CLIENT_SECRET),
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    ...(process.env.MP_TEST_TOKENS === "1" ? { test_token: "true" } : {}),
  });
}

export function refreshTokens(refreshToken: string) {
  return call<OAuthTokens>("POST", "/oauth/token", null, {
    client_id: clean(process.env.MP_CLIENT_ID),
    client_secret: clean(process.env.MP_CLIENT_SECRET),
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });
}

export type Preference = { id: string; init_point: string; sandbox_init_point?: string };

export function createPreference(sellerToken: string, input: Record<string, unknown>, idempotencyKey: string) {
  return call<Preference>("POST", "/checkout/preferences", sellerToken, input, { "X-Idempotency-Key": idempotencyKey });
}

export type MpPayment = {
  id: number | string;
  status: string;
  status_detail?: string;
  transaction_amount: number;
  external_reference?: string | null;
  payment_method_id?: string;
  payment_type_id?: string;
  date_approved?: string | null;
  fee_details?: { type: string; amount: number }[];
  transaction_details?: { net_received_amount?: number };
};

export function getPayment(sellerToken: string, id: string) {
  return call<MpPayment>("GET", `/v1/payments/${encodeURIComponent(id)}`, sellerToken);
}

/**
 * Confere a assinatura do webhook (header x-signature: "ts=...,v1=...").
 * Manifesto: id:<data.id>;request-id:<x-request-id>;ts:<ts>;
 */
export function validSignature(xSignature: string, xRequestId: string | null, dataId: string, secret: string) {
  const parts = Object.fromEntries(
    xSignature.split(",").map((p) => {
      const [k, ...v] = p.trim().split("=");
      return [k, v.join("=")];
    }),
  );
  if (!parts.ts || !parts.v1) return false;
  let manifest = `id:${/^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId};`;
  if (xRequestId) manifest += `request-id:${xRequestId};`;
  manifest += `ts:${parts.ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(String(parts.v1));
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Nome amigável da forma de pagamento. */
export function paymentMethodLabel(typeId?: string | null, methodId?: string | null) {
  if (methodId === "pix") return "Pix";
  switch (typeId) {
    case "credit_card":
      return "Cartão de crédito";
    case "debit_card":
      return "Cartão de débito";
    case "ticket":
      return "Boleto";
    case "account_money":
      return "Saldo Mercado Pago";
    case "bank_transfer":
      return "Pix";
    default:
      return typeId ?? "—";
  }
}
