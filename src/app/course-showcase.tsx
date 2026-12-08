"use client";

import Link from "next/link";
import { useState } from "react";

export type ShowcaseCourse = {
  slug: string;
  title: string;
  description: string | null;
  category: string;
  categoryLabel: string;
  level: string | null;
  priceLabel: string;
  coverUrl: string;
  teacherName: string;
  episodeCount: number;
  /** Espaço do professor: o nome dele vira link para a página. */
  spaceSlug: string | null;
};

/** Grade de cursos da página inicial, com filtro por área. */
export function CourseShowcase({ courses }: { courses: ShowcaseCourse[] }) {
  const [area, setArea] = useState<string>("todos");
  const areas = Array.from(new Map(courses.map((c) => [c.category, c.categoryLabel])).entries());
  const visible = area === "todos" ? courses : courses.filter((c) => c.category === area);

  return (
    <>
      {areas.length > 1 ? (
        <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Filtrar por área">
          {[["todos", "Todos"] as const, ...areas].map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => setArea(code)}
              aria-pressed={area === code}
              className={`h-9 rounded-full border px-4 text-sm transition-colors ${
                area === code
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-surface text-muted hover:border-white/30 hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      <ul className="grid gap-5 grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))]">
        {visible.map((c) => (
          <li key={c.slug}>
            {/* O card inteiro abre o curso (link "esticado"); o nome do professor abre o espaço dele. */}
            <div className="group card relative flex h-full flex-col overflow-hidden transition-colors hover:border-accent/60">
              <div className="relative aspect-video overflow-hidden bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element -- capa do storage ou foto padrão */}
                <img
                  src={c.coverUrl}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                  {c.categoryLabel}
                  {c.level ? ` · ${c.level}` : ""}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-display text-lg leading-snug font-semibold">
                  <Link href={c.spaceSlug ? `/${c.spaceSlug}/${c.slug}` : `/cursos/${c.slug}`} className="after:absolute after:inset-0 after:content-['']">
                    {c.title}
                  </Link>
                </h3>
                <p className="mt-1 text-sm text-muted">
                  com{" "}
                  {c.spaceSlug ? (
                    <Link href={`/${c.spaceSlug}`} className="relative z-10 font-medium text-accent-fg hover:underline">
                      {c.teacherName}
                    </Link>
                  ) : (
                    c.teacherName
                  )}
                </p>
                {c.description ? <p className="mt-3 line-clamp-2 text-sm text-muted">{c.description}</p> : null}
                <div className="mt-auto flex items-end justify-between gap-2 pt-5">
                  <span className="text-sm text-muted">
                    {c.episodeCount} aula{c.episodeCount === 1 ? "" : "s"}
                  </span>
                  <span className="text-sm font-semibold text-accent-fg">{c.priceLabel}</span>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
