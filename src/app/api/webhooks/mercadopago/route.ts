import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPayment, MercadoPagoError, paymentMethodLabel, validSignature, type MpPayment } from "@/lib/mercadopago";
import { teacherAccessToken } from "@/lib/mercadopago-accounts";

type Admin = ReturnType<typeof createAdminClient>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REVERSED = new Set(["refunded", "charged_back"]);
const toCents = (v: number | null | undefined) => Math.round((v ?? 0) * 100);

/**
 * Webhook do Mercado Pago. A URL vai em cada cobrança (notification_url) com o professor dono da venda:
 * /api/webhooks/mercadopago?teacher=<id>. Nunca confiamos no corpo da notificação: buscamos o pagamento
 * na API do Mercado Pago com o token do professor e só então liberamos ou bloqueamos o curso.
 */
export async function POST(request: Request) {
  const url = new URL(request.url);
  const teacherId = url.searchParams.get("teacher") ?? "";
  let body: { type?: string; topic?: string; action?: string; data?: { id?: string | number } } = {};
  try {
    body = await request.json();
  } catch {
    /* o formato antigo (IPN) manda tudo na URL */
  }

  const type = body.type ?? url.searchParams.get("type") ?? url.searchParams.get("topic") ?? "";
  const paymentId = String(body.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "");
  if (type !== "payment" || !paymentId) return NextResponse.json({ ignored: true });
  if (!UUID.test(teacherId)) return NextResponse.json({ error: "Professor inválido." }, { status: 400 });

  const secret = process.env.MP_WEBHOOK_SECRET?.trim();
  const signature = request.headers.get("x-signature");
  if (secret && signature) {
    const dataId = url.searchParams.get("data.id") ?? paymentId;
    if (!validSignature(signature, request.headers.get("x-request-id"), dataId, secret)) {
      return NextResponse.json({ error: "Assinatura inválida." }, { status: 401 });
    }
  }

  const admin = createAdminClient();
  const seller = await teacherAccessToken(admin, teacherId, Date.now());
  if (!seller) return NextResponse.json({ ignored: "professor sem conta conectada" });

  let payment: MpPayment;
  try {
    payment = await getPayment(seller.token, paymentId);
  } catch (err) {
    // 404: o pagamento não é deste professor (ou não existe). Não adianta tentar de novo.
    if (err instanceof MercadoPagoError && (err.status === 404 || err.status === 403)) {
      return NextResponse.json({ ignored: "pagamento não encontrado" });
    }
    console.error("[mercadopago] webhook: falha ao buscar pagamento", paymentId, err);
    return NextResponse.json({ error: "Falha temporária." }, { status: 500 });
  }

  try {
    await applyPayment(admin, teacherId, payment);
  } catch (err) {
    console.error("[mercadopago] webhook: falha ao processar", paymentId, err);
    return NextResponse.json({ error: "Falha ao processar." }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}

async function applyPayment(admin: Admin, teacherId: string, payment: MpPayment) {
  const [courseId, userId] = (payment.external_reference ?? "").split(":");
  if (!UUID.test(courseId ?? "") || !UUID.test(userId ?? "")) return;

  const { data: course } = await admin
    .from("courses")
    .select("id, title, teacher_id")
    .eq("id", courseId)
    .maybeSingle();
  // A venda tem que ser do mesmo professor cuja conta recebeu o pagamento.
  if (!course || course.teacher_id !== teacherId) return;

  const paymentId = String(payment.id);
  const { data: enrollment } = await admin
    .from("enrollments")
    .select("id, status, provider")
    .eq("course_id", courseId)
    .eq("user_id", userId)
    .maybeSingle();

  if (payment.status === "approved") {
    const value = toCents(payment.transaction_amount);
    const fees = payment.fee_details ?? [];
    const platform = toCents(fees.filter((f) => f.type === "application_fee").reduce((t, f) => t + f.amount, 0));
    const mpFee = toCents(fees.filter((f) => f.type !== "application_fee").reduce((t, f) => t + f.amount, 0));

    // O Mercado Pago avisa mais de uma vez: a venda só é registrada (e o mês somado) na primeira.
    const { data: inserted, error: saleError } = await admin
      .from("sales")
      .upsert(
        {
          mp_payment_id: paymentId,
          course_id: course.id,
          teacher_id: teacherId,
          student_id: userId,
          course_title: course.title,
          payment_method: paymentMethodLabel(payment.payment_type_id, payment.payment_method_id),
          value_cents: value,
          mp_fee_cents: mpFee,
          platform_cents: platform,
          teacher_cents: value - mpFee - platform,
          paid_at: payment.date_approved ?? new Date().toISOString(),
        },
        { onConflict: "mp_payment_id", ignoreDuplicates: true },
      )
      .select("id");
    if (saleError) throw saleError;
    if (!inserted?.length) return; // já processado

    // Curso comprado = acesso vitalício.
    const changes = { status: "active", provider: "mercadopago", checkout_url: null, paid_until: null };
    const { error } = enrollment
      ? await admin.from("enrollments").update(changes).eq("id", enrollment.id)
      : await admin.from("enrollments").insert({ ...changes, course_id: courseId, user_id: userId });
    if (error) throw error;
    return;
  }

  if (REVERSED.has(payment.status)) {
    const { data: sale } = await admin
      .from("sales")
      .update({ status: "refunded" })
      .eq("mp_payment_id", paymentId)
      .eq("status", "paid")
      .select("id");
    if (sale?.length && enrollment && enrollment.provider !== "manual") {
      await admin.from("enrollments").update({ status: "canceled", paid_until: null }).eq("id", enrollment.id);
    }
  }
}
