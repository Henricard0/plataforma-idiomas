import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { APP_NAME, categoryLabel, courseCoverUrl } from "@/lib/config";
import { formatPrice } from "@/lib/format";
import {
  accentOn,
  logoUrl,
  readableOn,
  videoEmbedUrl,
  type SpaceBlock,
  type SpaceCourse,
  type SpaceTheme,
} from "@/lib/spaces";
import { FONT_STACKS, SERIF_FONTS, SPACE_FONT_VARS } from "./fonts";
import "./space.css";

export type SpaceViewData = {
  name: string;
  slug: string;
  logoPath: string | null;
  /** Prévia do logo ainda não salvo (no editor). */
  logoPreview?: string | null;
  theme: SpaceTheme;
  blocks: SpaceBlock[];
};

const ANCHORS: Partial<Record<SpaceBlock["type"], { id: string; label: string }>> = {
  courses: { id: "cursos", label: "Cursos" },
  plans: { id: "planos", label: "Planos" },
  people: { id: "professores", label: "Professores" },
  faq: { id: "duvidas", label: "Dúvidas" },
  contact: { id: "contato", label: "Contato" },
};

/** Variáveis de cor, fonte e cantos do tema, para tudo que fica dentro de .sp. */
export function spaceVars(t: SpaceTheme): CSSProperties {
  return {
    "--sp-primary": t.primary,
    "--sp-on-primary": readableOn(t.primary),
    "--sp-accent": t.accent,
    "--sp-on-accent": readableOn(t.accent),
    "--sp-accent-text": accentOn("#ffffff", t.accent),
    "--sp-accent-on-primary": accentOn(t.primary, t.accent),
    "--sp-button": t.button,
    "--sp-on-button": readableOn(t.button),
    "--sp-font": FONT_STACKS[t.font],
    "--sp-radius": `${t.radius}px`,
  } as CSSProperties;
}

export function spaceClass(t: SpaceTheme, extra = "") {
  return `sp ${SPACE_FONT_VARS} ${SERIF_FONTS.includes(t.font) ? "sp-serif" : ""} ${extra}`.trim();
}

/**
 * Espaço de um professor, dentro da Trilhar (menu e topo da plataforma ficam em volta).
 * Usado na página do espaço, na página de um curso do espaço (children) e na prévia do editor.
 */
export function SpaceView({
  space,
  courses,
  children,
}: {
  space: SpaceViewData;
  courses: SpaceCourse[];
  /** Conteúdo no lugar dos blocos (ex.: a página de um curso), mantendo o topo do espaço. */
  children?: ReactNode;
}) {
  const t = space.theme;
  const style = spaceVars(t);

  const visible = space.blocks.filter((b) => b.on);
  const nav = visible.flatMap((b) => (ANCHORS[b.type] ? [ANCHORS[b.type]!] : []));
  const logo = space.logoPreview ?? logoUrl(space.logoPath);
  const home = `/${space.slug}`;
  /** Na página do espaço as âncoras são da própria página; dentro de um curso, voltam ao espaço. */
  const anchorBase = children ? home : "";
  const firstAnchor = visible.find((b) => b.type === "courses") ? "#cursos" : nav[0] ? `#${nav[0].id}` : null;

  return (
    <div className={spaceClass(t)} style={style}>
      <header className="sp-header">
        <div className="sp-wrap">
          <Link href={home} className="sp-logo" aria-label={space.name}>
            {/* eslint-disable-next-line @next/next/no-img-element -- logo enviado pelo professor */}
            {logo ? <img src={logo} alt={space.name} /> : <span>{space.name}</span>}
          </Link>
          {nav.length ? (
            <nav>
              {nav.map((n) => (
                <Link key={n.id} href={`${anchorBase}#${n.id}`}>
                  {n.label}
                </Link>
              ))}
            </nav>
          ) : null}
          {firstAnchor ? (
            <Link className="sp-btn" href={`${anchorBase}${firstAnchor}`}>
              {firstAnchor === "#cursos" ? "Ver cursos" : "Saiba mais"}
            </Link>
          ) : null}
        </div>
      </header>

      <main id="topo">
        {children ?? null}
        {!children && visible.length === 0 ? (
          <section className="sp-blk">
            <div className="sp-wrap">
              <p className="sp-sub">Ative pelo menos um bloco para montar a página.</p>
            </div>
          </section>
        ) : null}
        {children
          ? null
          : visible.map((b, i) => <Block key={b.id} block={b} courses={courses} index={i} spaceSlug={space.slug} />)}
      </main>

      <footer className="sp-foot">
        <div className="sp-wrap">
          <span>© {space.name}</span>
          <span>
            Na <b>{APP_NAME}</b>
          </span>
        </div>
      </footer>
    </div>
  );
}

function Paragraphs({ text, className }: { text: string; className?: string }) {
  if (!text.trim()) return null;
  return (
    <>
      {text
        .split(/\n{2,}/)
        .filter((p) => p.trim())
        .map((p, i) => (
          <p key={i} className={className}>
            {p}
          </p>
        ))}
    </>
  );
}

/** Título com a parte em destaque pintada na cor de destaque. */
function Highlighted({ title, highlight }: { title: string; highlight: string }) {
  const h = highlight.trim();
  const idx = h ? title.toLowerCase().indexOf(h.toLowerCase()) : -1;
  if (idx < 0) return <>{title}</>;
  return (
    <>
      {title.slice(0, idx)}
      <span className="sp-hl">{title.slice(idx, idx + h.length)}</span>
      {title.slice(idx + h.length)}
    </>
  );
}

function Shapes() {
  return (
    <div className="sp-geo" aria-hidden>
      <div className="g1" />
      <div className="g2" />
      <div className="g3" />
      <div className="g4" />
      <div className="g5" />
    </div>
  );
}

function Block({
  block: b,
  courses,
  index,
  spaceSlug,
}: {
  block: SpaceBlock;
  courses: SpaceCourse[];
  index: number;
  spaceSlug: string;
}) {
  const anchor = ANCHORS[b.type]?.id;
  // Fundo alternado (branco / cinza claro) para separar as seções; planos e vídeo já têm caixa própria.
  const soft = index % 2 === 1 && b.type !== "plans" && b.type !== "video";
  const wrap = (children: ReactNode) => (
    <section id={anchor} className={`sp-blk ${soft ? "sp-soft" : ""}`} data-block={b.id}>
      <div className="sp-wrap">{children}</div>
    </section>
  );

  switch (b.type) {
    case "hero":
      return (
        <section className="sp-hero" data-block={b.id}>
          <div className="sp-wrap">
            <div>
              {b.eyebrow ? <p className="sp-eyebrow">{b.eyebrow}</p> : null}
              {b.title ? (
                <h1 className="sp-h1">
                  <Highlighted title={b.title} highlight={b.highlight} />
                </h1>
              ) : null}
              <Paragraphs text={b.text} className="sp-lead" />
              {b.button ? (
                <div className="sp-cta">
                  <a className="sp-btn sp-btn-lg" href={courses.length ? "#cursos" : "#contato"}>
                    {b.button}
                  </a>
                </div>
              ) : null}
            </div>
            <Shapes />
          </div>
        </section>
      );

    case "about":
      return wrap(
        <div className="sp-about">
          <div>
            {b.eyebrow ? <p className="sp-eyebrow sp-eyebrow-accent">{b.eyebrow}</p> : null}
            <Paragraphs text={b.text} className="sp-big" />
          </div>
          {b.items.length ? (
            <div className="sp-nums">
              {b.items.map((it, i) => (
                <div key={i} className="sp-num">
                  <b>{it.a}</b>
                  <span>{it.b}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>,
      );

    case "courses":
      return wrap(
        <>
          <div className="sp-head">
            {b.title ? <h2 className="sp-h2">{b.title}</h2> : null}
            <Paragraphs text={b.text} className="sp-sub" />
          </div>
          {courses.length === 0 ? (
            <p className="sp-sub">Os cursos publicados aparecem aqui automaticamente.</p>
          ) : (
            <div className="sp-courses">
              {courses.map((c, i) => (
                <Link key={c.slug} className="sp-course" href={`/${spaceSlug}/${c.slug}`}>
                  {c.cover_path ? (
                    <div className="sp-cover">
                      {/* eslint-disable-next-line @next/next/no-img-element -- capa do storage */}
                      <img src={courseCoverUrl(c.cover_path, c.category)} alt="" />
                    </div>
                  ) : (
                    <div className={`sp-cover sp-k${i % 3}`}>
                      <i />
                      <span>{c.title}</span>
                    </div>
                  )}
                  <div className="sp-course-info">
                    <h3>{c.title}</h3>
                    <p className="sp-meta">
                      {categoryLabel(c.category)}
                      {c.level ? ` · ${c.level}` : ""}
                      {c.episode_count ? ` · ${c.episode_count} episódio${c.episode_count > 1 ? "s" : ""}` : ""}
                    </p>
                    <div className="sp-price">
                      <b>{c.price_cents === 0 ? "Grátis" : formatPrice(c.price_cents, c.currency)}</b>
                      <span className="sp-tag">Ver curso</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>,
      );

    case "plans":
      return wrap(
        <div className="sp-plans">
          <div>
            {b.eyebrow ? <p className="sp-eyebrow sp-eyebrow-on-primary">{b.eyebrow}</p> : null}
            {b.title ? <h2 className="sp-h2">{b.title}</h2> : null}
            <Paragraphs text={b.text} className="sp-sub" />
            {b.button && b.link ? (
              <div className="sp-cta">
                <a className="sp-btn" href={b.link}>
                  {b.button}
                </a>
              </div>
            ) : null}
          </div>
          {b.items.length ? (
            <div className="sp-tiers">
              {b.items.map((it, i) => (
                <div key={i} className="sp-tier">
                  <span>
                    {it.a}
                    {it.c ? <em>{it.c}</em> : null}
                  </span>
                  <b>{it.b}</b>
                </div>
              ))}
            </div>
          ) : null}
        </div>,
      );

    case "video": {
      const src = videoEmbedUrl(b.link);
      return wrap(
        <>
          {b.title ? <h2 className="sp-h2 sp-mb">{b.title}</h2> : null}
          <div className="sp-video">
            {src ? (
              <iframe src={src} title={b.title || "Vídeo"} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" />
            ) : (
              <div className="sp-video-empty">
                <i />
                <span>Cole o link do YouTube ou do Vimeo no editor.</span>
              </div>
            )}
          </div>
        </>,
      );
    }

    case "people":
      return wrap(
        <>
          <div className="sp-head">
            {b.title ? <h2 className="sp-h2">{b.title}</h2> : null}
            <Paragraphs text={b.text} className="sp-sub" />
          </div>
          <div className="sp-people">
            {b.items.map((it, i) => (
              <div key={i} className="sp-person">
                <div className={`sp-av sp-k${i % 3}`}>{initials(it.a)}</div>
                <b>{it.a}</b>
                <span>{it.b}</span>
              </div>
            ))}
          </div>
        </>,
      );

    case "testimonials":
      return wrap(
        <>
          {b.title ? <h2 className="sp-h2 sp-mb">{b.title}</h2> : null}
          <div className="sp-deps">
            {b.items.map((it, i) => (
              <figure key={i} className={`sp-dep sp-d${i % 3}`}>
                <blockquote>“{it.a}”</blockquote>
                <figcaption>
                  <b>{it.b}</b>
                  {it.c ? <span>{it.c}</span> : null}
                </figcaption>
              </figure>
            ))}
          </div>
        </>,
      );

    case "faq":
      return wrap(
        <>
          {b.title ? <h2 className="sp-h2 sp-mb">{b.title}</h2> : null}
          <div className="sp-faq">
            {b.items.map((it, i) => (
              <details key={i} open={i === 0}>
                <summary>{it.a}</summary>
                <Paragraphs text={it.b} />
              </details>
            ))}
          </div>
        </>,
      );

    case "text":
      return wrap(
        <div className="sp-text">
          {b.title ? <h2 className="sp-h2 sp-mb">{b.title}</h2> : null}
          <Paragraphs text={b.text} />
        </div>,
      );

    case "contact":
      return (
        <section id="contato" className="sp-blk sp-contact" data-block={b.id}>
          <div className="sp-wrap">
            {b.title ? <h2 className="sp-h2">{b.title}</h2> : null}
            {b.button && b.link ? (
              <a className="sp-btn sp-btn-lg sp-btn-inverse" href={b.link} target={b.link.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">
                {b.button}
              </a>
            ) : null}
          </div>
        </section>
      );
  }
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "•";
}
