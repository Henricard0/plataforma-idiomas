import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabasePublishableKey, supabaseUrl } from "@/lib/env";
import { sanitizeBlocks, sanitizeTheme, type SpaceBlock, type SpaceCourse, type SpaceTheme } from "@/lib/spaces";

export type PublicSpace = {
  slug: string;
  name: string;
  logoPath: string | null;
  theme: SpaceTheme;
  blocks: SpaceBlock[];
  ownerName: string;
  courses: SpaceCourse[];
};

export const spaceTag = (slug: string) => `space:${slug}`;

/**
 * Espaço publicado + cursos do dono, para a página pública (sem login).
 * Fica em cache e é renovado na hora quando o dono salva o espaço ou edita um curso.
 */
export async function getPublicSpace(slug: string): Promise<PublicSpace | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(spaceTag(slug), "catalog");

  if (!isSupabaseConfigured()) return null;
  const supabase = createClient(supabaseUrl, supabasePublishableKey, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("space_page", { p_slug: slug });
  if (error) {
    console.error("[espaço] erro ao carregar:", error.message);
    return null;
  }
  if (!data) return null;
  const d = data as Record<string, unknown>;
  return {
    slug: String(d.slug),
    name: String(d.name),
    logoPath: (d.logo_path as string | null) ?? null,
    theme: sanitizeTheme(d.theme),
    blocks: sanitizeBlocks(d.blocks),
    ownerName: String(d.owner_name ?? ""),
    courses: (d.courses as SpaceCourse[]) ?? [],
  };
}
