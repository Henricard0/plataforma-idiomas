import type { CSSProperties } from "react";
import { contrast, darkenForWhiteText, sanitizeTheme, type SpaceTheme } from "@/lib/spaces";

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

const SURFACE = "#17181f"; // fundo dos cartões no tema escuro da plataforma
const PAPER = "#0e0f13";

function mix(a: string, b: string, t: number) {
  const ch = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  return "#" + [1, 3, 5].map((i) => Math.round(ch(a, i) * (1 - t) + ch(b, i) * t).toString(16).padStart(2, "0")).join("");
}

/** Clareia a cor até ficar legível como texto sobre o fundo escuro da plataforma. */
function readableOnDark(color: string) {
  let c = color;
  for (let i = 0; i < 20 && contrast(c, SURFACE) < 4.5; i++) c = mix(c, "#ffffff", 0.15);
  return c;
}

/**
 * Troca as cores de destaque da plataforma (botões, links, selos) pelas do espaço,
 * mantendo o fundo escuro e o contraste legível. Vale para tudo dentro do elemento.
 */
export function brandStyle(theme: SpaceTheme): CSSProperties {
  const button = darkenForWhiteText(theme.button); // botões têm texto branco
  const fg = contrast(theme.accent, SURFACE) >= 4.5 ? theme.accent : readableOnDark(contrast(theme.button, SURFACE) > contrast(theme.accent, SURFACE) ? theme.button : theme.accent);
  return {
    "--color-accent": button,
    "--color-accent-hover": mix(button, "#000000", 0.14),
    "--color-accent-fg": fg,
    "--color-accent-soft": mix(PAPER, button, 0.2),
  } as CSSProperties;
}
