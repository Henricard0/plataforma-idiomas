import type { ReactNode } from "react";
import Link from "next/link";
import { categoryLabel, courseCoverUrl } from "@/lib/config";
import { logoUrl } from "@/lib/spaces";
import { LogoMark } from "@/components/brand";
import type { CourseBrand } from "@/lib/space-brand";
import { ArrowLeftIcon, CheckIcon, LockIcon, PlayIcon } from "@/components/icons";
import { spaceClass, spaceVars } from "./space-view";
import "./space.css";


/** Topo das páginas de curso: a marca do professor e a saída de volta para a plataforma. */
export function CourseTopBar({ brand, exitHref, exitLabel }: { brand: CourseBrand; exitHref: string; exitLabel: string }) {
  const logo = logoUrl(brand.logoPath);
  const mark = logo ? (
    // eslint-disable-next-line @next/next/no-img-element -- logo enviado pelo professor
    <img src={logo} alt={brand.name} />
  ) : (
    <span>{brand.name}</span>
  );
  return (
    <header className="sp-header">
      <div className="sp-wrap">
        {/* Marca dupla: quem dá o curso + Trilhar (a plataforma continua presente, discreta). */}
        <div className="sp-cobrand">
          {brand.spaceSlug ? (
            <Link href={`/${brand.spaceSlug}`} className="sp-logo" aria-label={`Espaço de ${brand.name}`}>
              {mark}
            </Link>
          ) : (
            <span className="sp-logo">{mark}</span>
          )}
          <span className="sp-plus" aria-hidden="true">
            +
          </span>
          <Link href="/" className="sp-trilhar" aria-label="Em colaboração com a Trilhar">
            <LogoMark size={22} />
            Trilhar
          </Link>
        </div>
        <Link href={exitHref} className="sp-exit" aria-label={exitLabel}>
          <ArrowLeftIcon size={15} /> <span>{exitLabel}</span>
        </Link>
      </div>
    </header>
  );
}

/** Fundo com o tema do professor + entrada suave (desfoque que some). */
export function CourseShell({ brand, children }: { brand: CourseBrand; children: ReactNode }) {
  return (
    <div className={spaceClass(brand.theme, "sp-immersive")} style={spaceVars(brand.theme)}>
      {children}
      <footer className="sp-foot">
        <div className="sp-wrap">
          <span>© {brand.name}</span>
          <span>
            Na <b>Trilhar</b>
          </span>
        </div>
      </footer>
    </div>
  );
}

export type ImmersiveEpisode = {
  key: string;
  title: string;
  meta: string;
  href: string | null;
  locked: boolean;
  done: boolean;
  badge?: string | null;
};

/**
 * Página do curso em "imersão": tudo com a identidade visual de quem dá o curso.
 * Usada para quem está logado (/cursos/x) e para visitantes dentro do espaço (/edc/x).
 */
export function CourseImmersive({
  brand,
  course,
  teacherName,
  episodes,
  heroCta,
  side,
  notices,
  exitHref,
  exitLabel,
}: {
  brand: CourseBrand;
  course: {
    title: string;
    description: string | null;
    category: string;
    level: string | null;
    coverPath: string | null;
  };
  teacherName: string | null;
  episodes: ImmersiveEpisode[];
  heroCta: ReactNode;
  side: ReactNode;
  notices?: ReactNode;
  exitHref: string;
  exitLabel: string;
}) {
  return (
    <CourseShell brand={brand}>
      <CourseTopBar brand={brand} exitHref={exitHref} exitLabel={exitLabel} />

      <section className="sp-hero sp-ci-hero">
        <div className="sp-wrap">
          <div>
            <p className="sp-eyebrow sp-eyebrow-on-primary">
              {categoryLabel(course.category)}
              {course.level ? ` · ${course.level}` : ""}
            </p>
            <h1 className="sp-h1 sp-ci-title">{course.title}</h1>
            {course.description ? <p className="sp-lead sp-ci-desc">{course.description}</p> : null}
            {teacherName ? (
              <p className="sp-ci-by">
                com{" "}
                {brand.spaceSlug ? (
                  <Link href={`/${brand.spaceSlug}`}>{teacherName}</Link>
                ) : (
                  <b>{teacherName}</b>
                )}
              </p>
            ) : null}
            <div className="sp-ci-cta">{heroCta}</div>
          </div>
          <div className="sp-ci-cover">
            {/* eslint-disable-next-line @next/next/no-img-element -- capa do storage ou foto padrão */}
            <img src={courseCoverUrl(course.coverPath, course.category)} alt="" />
          </div>
        </div>
      </section>

      {notices ? (
        <div className="sp-wrap sp-ci-notices">{notices}</div>
      ) : null}

      <section className="sp-blk sp-ci-body" id="episodios">
        <div className="sp-wrap">
          <div className="sp-cd">
            <div className="sp-cd-main">
              <h2 className="sp-cd-h3">
                {episodes.length ? `${episodes.length} episódio${episodes.length > 1 ? "s" : ""}` : "Episódios"}
              </h2>
              {episodes.length === 0 ? (
                <p className="sp-sub">O primeiro episódio sai em breve.</p>
              ) : (
                <ol className="sp-eps">
                  {episodes.map((e, i) => {
                    const row = (
                      <>
                        <span className={`sp-ep-n ${e.done ? "sp-ep-done" : ""}`}>
                          {e.done ? <CheckIcon size={14} /> : i + 1}
                        </span>
                        <span className="sp-ep-t">
                          {e.title}
                          {e.meta ? <small>{e.meta}</small> : null}
                        </span>
                        {e.badge ? <span className="sp-tag">{e.badge}</span> : null}
                        <span className="sp-ep-i">{e.locked ? <LockIcon size={15} /> : <PlayIcon size={16} />}</span>
                      </>
                    );
                    return (
                      <li key={e.key}>
                        {e.href ? (
                          <Link href={e.href} className="sp-ep-row sp-ep-link">
                            {row}
                          </Link>
                        ) : (
                          <div className="sp-ep-row">{row}</div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
            <aside className="sp-cd-buy">{side}</aside>
          </div>
        </div>
      </section>
    </CourseShell>
  );
}

export function SpNote({ children, tone }: { children: ReactNode; tone?: "error" }) {
  return (
    <p className={`sp-note ${tone === "error" ? "sp-note-error" : ""}`} role={tone === "error" ? "alert" : "status"}>
      {children}
    </p>
  );
}
