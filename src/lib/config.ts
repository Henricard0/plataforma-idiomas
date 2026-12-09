// Ajuste aqui o nome da escola, as áreas oferecidas e o fuso horário.
export const APP_NAME = "Trilhar";
/** Domínio oficial, mostrado nos endereços dos espaços (trilhar.social.br/edc). */
export const APP_DOMAIN = "trilhar.social.br";
export const APP_TAGLINE = "Cursos de várias áreas num lugar só: aulas ao vivo, cursos gravados, lives e comunidade.";
export const APP_TIMEZONE = "America/Sao_Paulo";

/**
 * Áreas dos cursos, aulas, lives e comunidades. Os idiomas continuam aqui (com os mesmos
 * códigos de antes, então nada do que já foi cadastrado muda) ao lado de outras áreas.
 */
type Category = { code: string; label: string };

export const CATEGORY_GROUPS: readonly { label: string; items: readonly Category[] }[] = [
  {
    label: "Idiomas",
    items: [
      { code: "en", label: "Inglês" },
      { code: "es", label: "Espanhol" },
      { code: "fr", label: "Francês" },
      { code: "it", label: "Italiano" },
      { code: "de", label: "Alemão" },
      { code: "pt", label: "Português" },
    ],
  },
  {
    label: "Outras áreas",
    items: [
      { code: "programacao", label: "Programação" },
      { code: "musica", label: "Música" },
      { code: "matematica", label: "Matemática" },
      { code: "ciencias", label: "Ciências" },
      { code: "negocios", label: "Negócios e carreira" },
      { code: "design", label: "Design e artes" },
      { code: "saude", label: "Saúde e bem-estar" },
      { code: "vestibular", label: "Vestibular e concursos" },
      { code: "outros", label: "Outros" },
    ],
  },
];

export const CATEGORIES: Category[] = CATEGORY_GROUPS.flatMap((g) => g.items);
export const DEFAULT_CATEGORY = "en";

export function categoryLabel(code: string | null | undefined) {
  return CATEGORIES.find((c) => c.code === code)?.label ?? code ?? "";
}

export function isLanguageCategory(code: string | null | undefined) {
  return CATEGORY_GROUPS[0].items.some((c) => c.code === code);
}

/** Foto padrão (em /public/img) para cursos sem capa, por área. */
const CATEGORY_IMAGES: Record<string, string> = {
  en: "livros", es: "leitura", fr: "caderno", it: "livros", de: "quadro", pt: "leitura",
  programacao: "programacao", musica: "musica", matematica: "quadro", ciencias: "fotografia",
  negocios: "mesa", design: "desenho", saude: "leitura", vestibular: "caderno", outros: "audio",
};

export function categoryImage(code: string | null | undefined) {
  return `/img/${CATEGORY_IMAGES[code ?? ""] ?? "livros"}.jpg`;
}

/** URL pública da capa enviada pelo professor (ou a foto padrão da área). */
export function courseCoverUrl(coverPath: string | null | undefined, category: string | null | undefined) {
  if (!coverPath) return categoryImage(category);
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/public-assets/${coverPath}`;
}

export const LEVELS = ["Iniciante", "Básico", "Intermediário", "Avançado", "Conversação"] as const;

/** Funcionalidades que cada professor liga ou desliga em Configurações. */
export const FEATURES = [
  { key: "live_classes", label: "Aulas ao vivo", description: "Agendar aulas com seus alunos e dar aula por vídeo." },
  { key: "materials", label: "Materiais", description: "Enviar apostilas, áudios e exercícios para os alunos." },
  { key: "recorded_courses", label: "Cursos gravados", description: "Criar cursos com episódios e vender com pagamento único e acesso vitalício." },
  { key: "lives", label: "Lives", description: "Transmitir aulões para muitos alunos, com chat." },
  { key: "messages", label: "Mensagens", description: "Conversar com seus alunos e criar grupos." },
  { key: "communities", label: "Comunidades", description: "Criar espaços por área para os alunos publicarem e conversarem." },
] as const;

export type FeatureKey = (typeof FEATURES)[number]["key"];
export const ALL_FEATURES: FeatureKey[] = FEATURES.map((f) => f.key);

/**
 * Comissão da plataforma sobre o preço de cada venda de curso, em %. O Mercado Pago separa
 * essa parte automaticamente (split); o resto, menos a taxa do Mercado Pago, cai na conta do professor.
 */
export const PLATFORM_FEE_PERCENT = 35;
