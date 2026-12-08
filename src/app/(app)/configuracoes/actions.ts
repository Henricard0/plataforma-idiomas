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

/** Troca de senha de quem está logado (contas sem e-mail não têm "esqueci a senha"). */
export async function changePassword(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  await requireViewer();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { error: "A senha precisa ter pelo menos 8 caracteres." };
  if (password !== confirm) return { error: "As duas senhas não são iguais." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return { error: "A nova senha precisa ser diferente da atual." };
    if (error.code === "weak_password") return { error: "Senha fraca. Use letras e números, com pelo menos 8 caracteres." };
    return { error: "Não foi possível trocar a senha agora. Tente de novo." };
  }
  return { message: "Senha alterada." };
}
