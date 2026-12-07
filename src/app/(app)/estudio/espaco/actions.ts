"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { spaceTag } from "@/lib/space-data";
import { sanitizeBlocks, sanitizeTheme, slugError } from "@/lib/spaces";

export type SaveSpaceInput = {
  slug: string;
  name: string;
  logoPath: string | null;
  theme: unknown;
  blocks: unknown;
  published: boolean;
};

/** Cria ou atualiza o espaço do professor logado. */
export async function saveSpace(input: SaveSpaceInput): Promise<{ error?: string; slug?: string }> {
  const viewer = await requireTeacher();
  const slug = String(input.slug ?? "").trim().toLowerCase();
  const name = String(input.name ?? "").trim().slice(0, 80);
  if (!name) return { error: "Dê um nome ao espaço." };
  const bad = slugError(slug);
  if (bad) return { error: bad };
  const logoPath = input.logoPath || null;
  if (logoPath && !logoPath.startsWith(`${viewer.id}/espaco/`)) return { error: "Logo inválido." };

  const supabase = await createClient();
  const { data: taken } = await supabase.from("spaces").select("owner_id").eq("slug", slug).maybeSingle();
  if (taken && taken.owner_id !== viewer.id) return { error: "Esse endereço já está em uso. Escolha outro." };

  const { data: current } = await supabase.from("spaces").select("slug, logo_path").eq("owner_id", viewer.id).maybeSingle();

  const row = {
    owner_id: viewer.id,
    slug,
    name,
    logo_path: logoPath,
    theme: sanitizeTheme(input.theme),
    blocks: sanitizeBlocks(input.blocks),
    published: Boolean(input.published),
  };
  const { error } = current
    ? await supabase.from("spaces").update(row).eq("owner_id", viewer.id)
    : await supabase.from("spaces").insert(row);
  if (error) {
    // Corrida rara: outra pessoa pegou o mesmo endereço entre a checagem e o salvamento.
    if (error.code === "23505") return { error: "Esse endereço já está em uso. Escolha outro." };
    console.error("[espaço] erro ao salvar:", error.message);
    return { error: "Não foi possível salvar o espaço. Tente de novo." };
  }

  if (current?.logo_path && current.logo_path !== logoPath) {
    await supabase.storage.from("public-assets").remove([current.logo_path]);
  }
  updateTag(spaceTag(slug));
  if (current?.slug && current.slug !== slug) updateTag(spaceTag(current.slug));
  revalidatePath("/estudio/espaco");
  return { slug };
}
