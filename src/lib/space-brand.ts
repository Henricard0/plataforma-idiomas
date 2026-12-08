import { DEFAULT_THEME, sanitizeTheme, type SpaceTheme } from "@/lib/spaces";

/** Identidade do espaço do professor, aplicada dentro dos cursos dele. */
export type SpaceBrand = {
  slug: string;
  name: string;
  logoPath: string | null;
  theme: SpaceTheme;
};

export function toSpaceBrand(row: { slug: string; name: string; logo_path: string | null; theme: unknown } | null): SpaceBrand | null {
  if (!row) return null;
  return { slug: row.slug, name: row.name, logoPath: row.logo_path, theme: sanitizeTheme(row.theme) };
}

/** Quem "assina" a página do curso: o espaço do professor (logo, cores, fonte) ou, sem espaço, o próprio professor. */
export type CourseBrand = {
  theme: SpaceTheme;
  name: string;
  logoPath: string | null;
  /** Endereço do espaço (/edc), quando o professor tem um publicado. */
  spaceSlug: string | null;
};

export function toCourseBrand(space: SpaceBrand | null, teacherName: string | null): CourseBrand {
  if (space) return { theme: space.theme, name: space.name, logoPath: space.logoPath, spaceSlug: space.slug };
  return { theme: DEFAULT_THEME, name: teacherName || "Trilhar", logoPath: null, spaceSlug: null };
}
