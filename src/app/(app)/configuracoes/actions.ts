"use server";

import { revalidatePath } from "next/cache";
import { requireTeacher, requireViewer } from "@/lib/auth";
import { ALL_FEATURES } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";

export type SettingsState = { error?: string; message?: string };

/** O professor escolhe quais funcionalidades usa. */
export async function saveFeatures(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const viewer = await requireTeacher();
  const chosen = formData.getAll("features").map(String);
  const features = ALL_FEATURES.filter((f) => chosen.includes(f));

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ enabled_features: features }).eq("id", viewer.id);
  if (error) return { error: "Não foi possível salvar. Tente de novo." };

  revalidatePath("/", "layout");
  return { message: features.length ? "Funcionalidades salvas." : "Salvo. Nenhuma funcionalidade ativada." };
}

export async function saveProfile(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const viewer = await requireViewer();
  const fullName = String(formData.get("full_name") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim() || null;
  if (!fullName) return { error: "Informe seu nome." };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ full_name: fullName, bio }).eq("id", viewer.id);
  if (error) return { error: "Não foi possível salvar. Tente de novo." };

  revalidatePath("/", "layout");
  return { message: "Perfil salvo." };
}
