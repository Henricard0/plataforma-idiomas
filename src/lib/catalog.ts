import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabasePublishableKey, supabaseUrl } from "@/lib/env";

export type CatalogCourse = {
  slug: string;
  title: string;
  description: string | null;
  category: string;
  level: string | null;
  price_cents: number;
  currency: string;
  billing: "one_time" | "monthly";
  cover_path: string | null;
  teacher_name: string;
  episode_count: number;
  /** Endereço do espaço publicado do professor, se ele tiver um. */
  space_slug: string | null;
};

/**
 * Cursos publicados para a vitrine da página inicial (visitantes sem login).
 * Fica em cache por alguns minutos e é renovado na hora quando um professor publica ou edita um curso.
 */
export async function getPublicCatalog(): Promise<CatalogCourse[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");

  if (!isSupabaseConfigured()) return [];
  const supabase = createClient(supabaseUrl, supabasePublishableKey, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("catalog_courses", { p_limit: 60 });
  if (error) {
    console.error("[vitrine] erro ao carregar cursos:", error.message);
    return [];
  }
  return (data ?? []) as CatalogCourse[];
}
