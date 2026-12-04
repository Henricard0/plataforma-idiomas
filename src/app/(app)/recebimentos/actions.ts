"use server";

import { revalidatePath } from "next/cache";
import { requireTeacher } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

/** Desconecta a conta Mercado Pago do professor (os cursos pagos dele param de vender). */
export async function disconnectMercadoPago() {
  const viewer = await requireTeacher();
  await createAdminClient().from("mercadopago_accounts").delete().eq("teacher_id", viewer.id);
  revalidatePath("/recebimentos");
}
