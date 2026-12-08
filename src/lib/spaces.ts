// Espaços personalizados: tipos, valores padrão e validação (usado no navegador e no servidor).

export type SpaceTheme = {
  /** Cor principal: fundo da capa e de blocos de destaque. */
  primary: string;
  /** Cor de destaque: palavras em evidência, etiquetas, detalhes. */
  accent: string;
  /** Cor dos botões. */
  button: string;
  font: FontKey;
  /** Arredondamento dos cantos, em px. */
  radius: number;
};

export type BlockItem = { a: string; b: string; c: string };

export type BlockType =
  | "hero"
  | "about"
  | "courses"
  | "plans"
  | "video"
  | "people"
  | "testimonials"
  | "faq"
  | "text"
  | "contact";

export type SpaceBlock = {
  id: string;
  type: BlockType;
  on: boolean;
  eyebrow: string;
  title: string;
  highlight: string;
  text: string;
  button: string;
  link: string;
  items: BlockItem[];
};

export type SpaceData = {
  slug: string;
  name: string;
  logoPath: string | null;
  theme: SpaceTheme;
  blocks: SpaceBlock[];
  published: boolean;
};

export type SpaceCourse = {
  slug: string;
  title: string;
  description: string | null;
  category: string;
  level: string | null;
  price_cents: number;
  currency: string;
  cover_path: string | null;
  episode_count: number;
  /** Episódios já lançados (só na página aberta do curso dentro do espaço). */
  episodes?: { title: string; duration_sec: number | null; is_free_preview: boolean }[];
};

// ---------------------------------------------------------------- fontes

export const FONTS = [
  { key: "outfit", label: "Outfit (geométrica)" },
  { key: "poppins", label: "Poppins (redonda)" },
  { key: "montserrat", label: "Montserrat (moderna)" },
  { key: "nunito", label: "Nunito (suave)" },
  { key: "inter", label: "Inter (neutra)" },
  { key: "fraunces", label: "Fraunces (serifada)" },
  { key: "lora", label: "Lora (clássica)" },
] as const;
export type FontKey = (typeof FONTS)[number]["key"];

// ---------------------------------------------------------------- paletas prontas

export const PALETTES: { label: string; primary: string; accent: string; button: string }[] = [
  { label: "Trilhar", primary: "#17181f", accent: "#ee6a8a", button: "#c8375b" },
  { label: "Oceano", primary: "#0b3d5c", accent: "#5cc8d7", button: "#e4572e" },
  { label: "Terra", primary: "#1f4d3a", accent: "#e9c46a", button: "#c4512d" },
  { label: "Noite", primary: "#2b1b4f", accent: "#7fd1c7", button: "#7b3fe4" },
  { label: "Sol", primary: "#00345b", accent: "#ffa101", button: "#d40002" },
];

export const DEFAULT_THEME: SpaceTheme = { primary: "#17181f", accent: "#ee6a8a", button: "#c8375b", font: "outfit", radius: 16 };

// ---------------------------------------------------------------- blocos

type Field = "eyebrow" | "title" | "highlight" | "text" | "button" | "link";

export type BlockSpec = {
  label: string;
  description: string;
  fields: { key: Field; label: string; multiline?: boolean; hint?: string }[];
  items?: { label: string; max: number; fields: { key: keyof BlockItem; label: string; multiline?: boolean }[] };
};

export const BLOCK_SPECS: Record<BlockType, BlockSpec> = {
  hero: {
    label: "Capa",
    description: "A primeira coisa que o visitante vê.",
    fields: [
      { key: "eyebrow", label: "Linha de cima" },
      { key: "title", label: "Título" },
      { key: "highlight", label: "Parte do título em destaque", hint: "Precisa estar escrita igual ao título." },
      { key: "text", label: "Texto", multiline: true },
      { key: "button", label: "Texto do botão" },
    ],
  },
  about: {
    label: "Sobre",
    description: "Quem vocês são, com alguns números.",
    fields: [
      { key: "eyebrow", label: "Linha de cima" },
      { key: "text", label: "Texto", multiline: true },
    ],
    items: { label: "Números", max: 4, fields: [{ key: "a", label: "Número" }, { key: "b", label: "Legenda" }] },
  },
  courses: {
    label: "Cursos",
    description: "Seus cursos publicados aparecem aqui sozinhos.",
    fields: [
      { key: "title", label: "Título" },
      { key: "text", label: "Texto", multiline: true },
    ],
  },
  plans: {
    label: "Planos e preços",
    description: "Planos para empresas, pacotes ou turmas.",
    fields: [
      { key: "eyebrow", label: "Linha de cima" },
      { key: "title", label: "Título" },
      { key: "text", label: "Texto", multiline: true },
      { key: "button", label: "Texto do botão" },
      { key: "link", label: "Link do botão", hint: "Ex.: https://wa.me/55..., mailto:contato@... ou #contato" },
    ],
    items: { label: "Planos", max: 6, fields: [{ key: "a", label: "Nome" }, { key: "b", label: "Preço" }, { key: "c", label: "Etiqueta" }] },
  },
  video: {
    label: "Vídeo",
    description: "Um vídeo do YouTube ou Vimeo.",
    fields: [
      { key: "title", label: "Título" },
      { key: "link", label: "Link do vídeo", hint: "Cole o link do YouTube ou do Vimeo." },
    ],
  },
  people: {
    label: "Professores",
    description: "Quem ensina.",
    fields: [
      { key: "title", label: "Título" },
      { key: "text", label: "Texto", multiline: true },
    ],
    items: { label: "Pessoas", max: 8, fields: [{ key: "a", label: "Nome" }, { key: "b", label: "Função" }] },
  },
  testimonials: {
    label: "Depoimentos",
    description: "O que dizem os alunos.",
    fields: [{ key: "title", label: "Título" }],
    items: {
      label: "Depoimentos",
      max: 6,
      fields: [{ key: "a", label: "Depoimento", multiline: true }, { key: "b", label: "Nome" }, { key: "c", label: "Quem é" }],
    },
  },
  faq: {
    label: "Dúvidas frequentes",
    description: "Perguntas e respostas.",
    fields: [{ key: "title", label: "Título" }],
    items: { label: "Perguntas", max: 10, fields: [{ key: "a", label: "Pergunta" }, { key: "b", label: "Resposta", multiline: true }] },
  },
  text: {
    label: "Texto livre",
    description: "Um título e um texto.",
    fields: [
      { key: "title", label: "Título" },
      { key: "text", label: "Texto", multiline: true },
    ],
  },
  contact: {
    label: "Contato",
    description: "Chamada final com botão.",
    fields: [
      { key: "title", label: "Título" },
      { key: "button", label: "Texto do botão" },
      { key: "link", label: "Link do botão", hint: "Ex.: https://wa.me/55..., mailto:contato@..." },
    ],
  },
};

export const BLOCK_TYPES = Object.keys(BLOCK_SPECS) as BlockType[];

let idCounter = 0;
export function newBlockId() {
  idCounter += 1;
  return `b${Date.now().toString(36)}${idCounter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function emptyBlock(type: BlockType): SpaceBlock {
  const base: SpaceBlock = { id: newBlockId(), type, on: true, eyebrow: "", title: "", highlight: "", text: "", button: "", link: "", items: [] };
  switch (type) {
    case "hero":
      return { ...base, title: "Aprenda com quem faz", highlight: "quem faz", text: "Cursos em vídeo, aulas ao vivo e uma comunidade para trocar experiências.", button: "Ver cursos" };
    case "about":
      return { ...base, eyebrow: "Sobre", text: "Conte em poucas linhas quem vocês são e por que fazem o que fazem." };
    case "courses":
      return { ...base, title: "Nossos cursos", text: "Episódios em vídeo, materiais e encontros ao vivo." };
    case "plans":
      return { ...base, eyebrow: "Para empresas", title: "Capacite toda a sua equipe", button: "Pedir proposta", link: "#contato", items: [{ a: "Plano básico", b: "R$ 50", c: "" }] };
    case "video":
      return { ...base, title: "Conheça o nosso trabalho" };
    case "people":
      return { ...base, title: "Quem ensina" };
    case "testimonials":
      return { ...base, title: "O que dizem os alunos" };
    case "faq":
      return { ...base, title: "Dúvidas frequentes", items: [{ a: "Por quanto tempo tenho acesso?", b: "Escreva aqui a resposta.", c: "" }] };
    case "text":
      return { ...base, title: "Um título", text: "Escreva aqui o texto." };
    case "contact":
      return { ...base, title: "Vamos conversar?", button: "Fale com a gente" };
  }
}

export function defaultBlocks(): SpaceBlock[] {
  return (["hero", "about", "courses", "people", "faq", "contact"] as BlockType[]).map(emptyBlock);
}

// ---------------------------------------------------------------- endereço

/** Endereços que já são páginas da plataforma (ou podem vir a ser). */
export const RESERVED_SLUGS = new Set([
  "inicio", "painel", "aulas", "materiais", "cursos", "lives", "mensagens", "comunidades", "alunos", "estudio",
  "recebimentos", "configuracoes", "sala", "entrar", "cadastro", "auth", "api", "admin", "ajuda", "suporte",
  "sobre", "termos", "privacidade", "precos", "planos", "blog", "trilhar", "espaco", "espacos", "img", "public",
  "static", "app", "www", "conta", "login", "logout", "sair", "checkout", "pagamento", "pagamentos", "empresas",
]);

export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

export function slugError(slug: string): string | null {
  if (!SLUG_PATTERN.test(slug)) return "Use de 3 a 40 letras minúsculas, números ou hífens (sem acento e sem espaço).";
  if (RESERVED_SLUGS.has(slug)) return "Esse endereço é reservado pela plataforma. Escolha outro.";
  return null;
}

export function toSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

// ---------------------------------------------------------------- validação

const HEX = /^#[0-9a-f]{6}$/i;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

/** Só links seguros: https, e-mail, telefone ou âncora da própria página. */
export function safeLink(value: string): string {
  const v = value.trim();
  if (!v) return "";
  if (/^#[a-z0-9-]*$/i.test(v)) return v;
  if (/^(mailto|tel):[^\s<>"]+$/i.test(v)) return v;
  try {
    const url = new URL(v);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : "";
  } catch {
    return "";
  }
}

export function sanitizeTheme(input: unknown): SpaceTheme {
  const t = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const color = (v: unknown, fallback: string) => (typeof v === "string" && HEX.test(v) ? v.toLowerCase() : fallback);
  const font = FONTS.some((f) => f.key === t.font) ? (t.font as FontKey) : DEFAULT_THEME.font;
  const radius = typeof t.radius === "number" && Number.isFinite(t.radius) ? Math.round(Math.min(32, Math.max(0, t.radius))) : DEFAULT_THEME.radius;
  return {
    primary: color(t.primary, DEFAULT_THEME.primary),
    accent: color(t.accent, DEFAULT_THEME.accent),
    button: color(t.button, DEFAULT_THEME.button),
    font,
    radius,
  };
}

export function sanitizeBlocks(input: unknown): SpaceBlock[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: SpaceBlock[] = [];
  for (const raw of input.slice(0, 30)) {
    if (!raw || typeof raw !== "object") continue;
    const b = raw as Record<string, unknown>;
    const type = b.type as BlockType;
    const spec = BLOCK_SPECS[type];
    if (!spec) continue;
    let id = str(b.id, 40).replace(/[^a-z0-9]/gi, "");
    if (!id || seen.has(id)) id = newBlockId();
    seen.add(id);
    const items = Array.isArray(b.items) && spec.items
      ? b.items.slice(0, spec.items.max).map((it) => {
          const i = (it && typeof it === "object" ? it : {}) as Record<string, unknown>;
          return { a: str(i.a, 600), b: str(i.b, 600), c: str(i.c, 120) };
        })
      : [];
    out.push({
      id,
      type,
      on: b.on !== false,
      eyebrow: str(b.eyebrow, 80),
      title: str(b.title, 160),
      highlight: str(b.highlight, 80),
      text: str(b.text, 2000),
      button: str(b.button, 40),
      link: safeLink(str(b.link, 500)),
      items,
    });
  }
  return out;
}

// ---------------------------------------------------------------- contraste

function luminance(hex: string) {
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const LIGHT = "#ffffff";
const DARK = "#111318";

/** Cor de texto mais legível (branco ou quase preto) sobre o fundo dado. */
export function readableOn(bg: string) {
  return contrast(bg, LIGHT) >= contrast(bg, DARK) ? LIGHT : DARK;
}

/** Escurece a cor até o texto branco ficar legível (contraste 4,5:1). */
export function darkenForWhiteText(hex: string) {
  let c = hex;
  for (let i = 0; i < 30 && contrast(c, LIGHT) < 4.5; i++) {
    c = "#" + [1, 3, 5].map((k) => Math.round(parseInt(c.slice(k, k + 2), 16) * 0.92).toString(16).padStart(2, "0")).join("");
  }
  return c;
}

/** Cor de destaque ajustada para ficar legível como texto sobre o fundo dado. */
export function accentOn(bg: string, accent: string) {
  if (contrast(bg, accent) >= 3) return accent;
  return readableOn(bg);
}

// ---------------------------------------------------------------- vídeo

/** Converte link do YouTube/Vimeo no endereço do player. */
export function videoEmbedUrl(link: string): string | null {
  try {
    const u = new URL(link);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1).split("/")[0]}`;
    if (host === "youtube.com") {
      const id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null;
    }
    if (host === "vimeo.com") {
      const id = u.pathname.match(/^\/(\d+)/)?.[1];
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
    if (host === "player.vimeo.com") return u.toString();
  } catch {}
  return null;
}

export function logoUrl(path: string | null | undefined) {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/public-assets/${path}`;
}
