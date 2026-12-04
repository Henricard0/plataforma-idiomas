"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requestNow } from "@/lib/time";
import { PLATFORM_FEE_PERCENT } from "@/lib/config";
import { createPreference, isMercadoPagoConfigured, MercadoPagoError } from "@/lib/mercadopago";
import { teacherAccessToken } from "@/lib/mercadopago-accounts";

export type CheckoutState = { error?: string };

async function siteUrl() {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  const h = await headers();
  return h.get("origin") ?? `https://${h.get("host")}`;
}

/**
 * Compra de um curso pelo Checkout Pro do Mercado Pago (Pix, cartão ou boleto).
 * A cobrança é criada em nome do professor; a comissão da plataforma vai no marketplace_fee.
 * O curso é comprado uma vez só e o acesso é vitalício.
 */
export async function startCheckout(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const viewer = await requireViewer();
  const courseId = String(formData.get("course_id") ?? "");
  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select("id, slug, title, price_cents, published, teacher_id")
    .eq("id", courseId)
    .maybeSingle();
  if (!course || !course.published) return { error: "Este curso não está disponível para compra." };
  if (course.teacher_id === viewer.id) return { error: "Você é o professor deste curso." };

  const { data: hasAccess } = await supabase.rpc("has_course_access", { p_course: course.id });
  // Quem já tem acesso não paga de novo.
  if (hasAccess || course.price_cents <= 0) redirect(`/cursos/${course.slug}`);
  if (!isMercadoPagoConfigured()) return { error: "Os pagamentos ainda não foram ativados na plataforma." };

  const admin = createAdminClient();
  const now = await requestNow();
  const seller = await teacherAccessToken(admin, course.teacher_id, now);
  if (!seller) return { error: "O professor deste curso ainda não conectou o Mercado Pago. Tente novamente mais tarde." };

  const { data: enrollment } = await admin
    .from("enrollments")
    .select("id, status, provider")
    .eq("course_id", course.id)
    .eq("user_id", viewer.id)
    .maybeSingle();

  const price = course.price_cents / 100;
  const ownSale = seller.mpUserId === process.env.MP_PLATFORM_USER_ID?.trim();
  // Comissão em reais, com 2 casas (ex.: 35% de R$ 99,00 = R$ 34,65).
  const fee = ownSale ? 0 : Math.round((course.price_cents * PLATFORM_FEE_PERCENT) / 100) / 100;
  const origin = await siteUrl();
  const back = (result: string) => `${origin}/cursos/${course.slug}?compra=${result}`;

  let checkoutUrl: string;
  try {
    const preference = await createPreference(
      seller.token,
      {
        items: [
          {
            id: course.id,
            title: course.title,
            quantity: 1,
            unit_price: price,
            currency_id: "BRL",
          },
        ],
        payer: { email: viewer.email, name: viewer.fullName },
        external_reference: `${course.id}:${viewer.id}`,
        notification_url: `${origin}/api/webhooks/mercadopago?teacher=${course.teacher_id}`,
        back_urls: { success: back("sucesso"), pending: back("pendente"), failure: back("falhou") },
        ...(origin.startsWith("https://") ? { auto_return: "approved" } : {}),
        ...(fee > 0 ? { marketplace_fee: fee } : {}),
        statement_descriptor: "TRILHAR",
      },
      `${course.id}:${viewer.id}:${now}`,
    );
    checkoutUrl = preference.init_point;
  } catch (err) {
    if (err instanceof MercadoPagoError) {
      console.error("[mercadopago] preferência:", err.status, err.message);
      return { error: "Não foi possível abrir o pagamento agora. Tente de novo em instantes." };
    }
    throw err;
  }

  // Guarda o link do pagamento em aberto (a matrícula só vira "ativa" quando o webhook confirmar).
  const row = { provider: "mercadopago", checkout_url: checkoutUrl };
  const { error } = enrollment
    ? await admin
        .from("enrollments")
        .update({ ...row, status: "pending" })
        .eq("id", enrollment.id)
    : await admin.from("enrollments").insert({ ...row, course_id: course.id, user_id: viewer.id, status: "pending" });
  if (error) console.error("[mercadopago] matrícula:", error.message);

  revalidatePath(`/cursos/${course.slug}`);
  redirect(checkoutUrl);
}

export async function toggleEpisodeWatched(formData: FormData) {
  const viewer = await requireViewer();
  const episodeId = String(formData.get("episode_id") ?? "");
  const watched = formData.get("watched") === "1";
  const path = String(formData.get("path") ?? "");
  const supabase = await createClient();

  if (watched) {
    await supabase.from("episode_progress").delete().eq("user_id", viewer.id).eq("episode_id", episodeId);
  } else {
    await supabase.from("episode_progress").upsert({ user_id: viewer.id, episode_id: episodeId });
  }
  if (path.startsWith("/cursos/")) revalidatePath(path);
}
