import Link from "next/link";

export type CourseCardData = {
  slug: string;
  title: string;
  teacherName: string | null;
  coverUrl: string;
  categoryLabel: string;
  level: string | null;
  episodeCount: number;
  newThisWeek: number;
  priceLabel: string;
  hasAccess: boolean;
  /** 0 a 1, para "Continue assistindo". */
  progress?: number;
};

/** Card de curso com capa (usado no Início). */
export function CourseCard({ course, className = "" }: { course: CourseCardData; className?: string }) {
  const c = course;
  return (
    <Link
      href={`/cursos/${c.slug}`}
      className={`group card flex h-full flex-col overflow-hidden transition-colors hover:border-accent/60 ${className}`}
    >
      <div className="relative aspect-video overflow-hidden bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element -- capa do storage ou foto padrão */}
        <img
          src={c.coverUrl}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
        <div className="absolute inset-x-3 bottom-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
            {c.categoryLabel}
            {c.level ? ` · ${c.level}` : ""}
          </span>
          {c.newThisWeek > 0 ? (
            <span className="rounded-full bg-amber-400/90 px-2.5 py-1 text-xs font-semibold text-black">
              {c.newThisWeek} {c.newThisWeek === 1 ? "nova" : "novas"}
            </span>
          ) : null}
        </div>
        {c.progress !== undefined ? (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20" aria-hidden="true">
            <div className="h-full bg-accent" style={{ width: `${Math.round(c.progress * 100)}%` }} />
          </div>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 leading-snug font-semibold">{c.title}</h3>
        {c.teacherName ? <p className="mt-1 text-sm text-muted">com {c.teacherName}</p> : null}
        <div className="mt-auto flex items-end justify-between gap-2 pt-4 text-sm">
          <span className="text-muted">
            {c.progress !== undefined
              ? `${Math.round(c.progress * 100)}% concluído`
              : `${c.episodeCount} aula${c.episodeCount === 1 ? "" : "s"}`}
          </span>
          <span className={c.hasAccess ? "font-medium text-accent-fg" : "font-semibold"}>
            {c.hasAccess ? "Assistir" : c.priceLabel}
          </span>
        </div>
      </div>
    </Link>
  );
}

/**
 * Fileira de cursos que rola para o lado, como em serviços de streaming.
 * Os cards se ajustam à largura disponível (não ao tamanho da tela): sempre cabem cards inteiros,
 * com o menu aberto ou recolhido, no celular ou no computador.
 */
export function CourseRow({ title, courses, action }: { title: string; courses: CourseCardData[]; action?: React.ReactNode }) {
  if (courses.length === 0) return null;
  return (
    <section className="@container mb-10">
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action}
      </div>
      <ul className="grid snap-x snap-mandatory auto-cols-[85%] grid-flow-col gap-4 overflow-x-auto pb-3 [scrollbar-width:thin] @lg:auto-cols-[calc((100%-1rem)/2)] @3xl:auto-cols-[calc((100%-2rem)/3)] @5xl:auto-cols-[calc((100%-3rem)/4)]">
        {courses.map((c) => (
          <li key={c.slug} className="min-w-0 snap-start">
            <CourseCard course={c} />
          </li>
        ))}
      </ul>
    </section>
  );
}
