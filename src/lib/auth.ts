import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ALL_FEATURES, FEATURES, type FeatureKey } from "@/lib/config";

export type Role = "student" | "teacher" | "admin";

export type Viewer = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  isTeacher: boolean;
  /** Funcionalidades que o professor ativou (vazio para alunos). */
  enabledFeatures: FeatureKey[];
};

function toFeatures(value: unknown): FeatureKey[] {
  return Array.isArray(value) ? ALL_FEATURES.filter((f) => value.includes(f)) : [];
}

/** Usuário logado + perfil. Memorizado por requisição. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  // Login validado localmente pela assinatura do token (sem ida ao servidor de autenticação).
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, enabled_features")
    .eq("id", claims.sub)
    .maybeSingle();

  const email = typeof claims.email === "string" ? claims.email : "";
  const role = (profile?.role ?? "student") as Role;
  const isTeacher = role === "teacher" || role === "admin";
  return {
    id: claims.sub,
    email,
    fullName: profile?.full_name || email,
    role,
    isTeacher,
    enabledFeatures: isTeacher ? toFeatures(profile?.enabled_features) : [],
  };
});

/**
 * Funcionalidades que aparecem no menu.
 * Professor: as que ele ativou. Aluno: as que pelo menos um professor da plataforma usa.
 */
export const getNavFeatures = cache(async (): Promise<FeatureKey[]> => {
  const viewer = await getViewer();
  if (!viewer) return [];
  if (viewer.isTeacher) return viewer.enabledFeatures;

  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("enabled_features").in("role", ["teacher", "admin"]);
  const used = new Set((data ?? []).flatMap((p) => toFeatures(p.enabled_features)));
  return ALL_FEATURES.filter((f) => used.has(f));
});

export async function requireViewer() {
  const viewer = await getViewer();
  if (!viewer) redirect("/entrar");
  return viewer;
}

export async function requireTeacher() {
  const viewer = await requireViewer();
  if (!viewer.isTeacher) redirect("/painel");
  return viewer;
}

/** Para ações do professor: só deixa usar a funcionalidade se ela estiver ativada nas Configurações. */
export async function requireFeature(feature: FeatureKey) {
  const viewer = await requireTeacher();
  if (!viewer.enabledFeatures.includes(feature)) {
    const label = FEATURES.find((f) => f.key === feature)?.label ?? feature;
    throw new Error(`Ative "${label}" em Configurações para usar esta função.`);
  }
  return viewer;
}
