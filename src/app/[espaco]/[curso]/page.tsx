import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { getPublicSpace } from "@/lib/space-data";
import { RESERVED_SLUGS, SLUG_PATTERN } from "@/lib/spaces";
import { categoryLabel, courseCoverUrl } from "@/lib/config";
import { formatPrice } from "@/lib/format";
import { SpaceView } from "@/components/space/space-view";
import { LockIcon, PlayIcon } from "@/components/icons";

/**
 * Curso dentro do espaço do professor: trilhar.com.br/{espaço}/{curso}.
 * Quem não tem conta vê o curso sem sair do espaço; quem já entrou vai para a página
 * completa do curso (com a mesma identidade visual), onde compra e assiste.
 */
export default function SpaceCoursePage(props: PageProps<"/[espaco]/[curso]">) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <SpaceCourseContent {...props} />
    </Suspense>
  );
}

async function load(params: PageProps<"/[espaco]/[curso]">["params"]) {
  const { espaco, curso } = await params;
  const slug = decodeURIComponent(espaco).toLowerCase();
  if (!SLUG_PATTERN.test(slug) || RESERVED_SLUGS.has(slug)) return null;
  const space = await getPublicSpace(slug);
  const course = space?.courses.find((c) => c.slug === decodeURIComponent(curso));
  return space && course ? { space, course } : null;
}

async function SpaceCourseContent({ params }: PageProps<"/[espaco]/[curso]">) {
  const { curso } = await params;
  if (await getViewer()) redirect(`/cursos/${curso}`);

  const data = await load(params);
  if (!data) notFound();
  const { space, course } = data;

  const coursePath = `/cursos/${course.slug}?comprar=1`;
  const signup = `/cadastro?next=${encodeURIComponent(coursePath)}`;
  const login = `/entrar?next=${encodeURIComponent(coursePath)}`;
  const episodes = course.episodes ?? [];
  const free = course.price_cents === 0;

  return (
    <SpaceView space={space} courses={space.courses}>
      <section className="sp-blk sp-blk-course">
        <div className="sp-wrap">
          <Link href={`/${space.slug}#cursos`} className="sp-back">
            ← Todos os cursos de {space.name}
          </Link>
          <p className="sp-eyebrow sp-eyebrow-accent">
            {categoryLabel(course.category)}
            {course.level ? ` · ${course.level}` : ""}
          </p>
          <h1 className="sp-h2">{course.title}</h1>
          {course.description ? <p className="sp-cd-desc">{course.description}</p> : null}
          <div className="sp-cd">
            <div className="sp-cd-main">
              <div className="sp-cd-cover">
                {/* eslint-disable-next-line @next/next/no-img-element -- capa do storage ou foto padrão */}
                <img src={courseCoverUrl(course.cover_path, course.category)} alt="" />
              </div>

              <h2 className="sp-cd-h3">
                {episodes.length ? `${episodes.length} episódio${episodes.length > 1 ? "s" : ""}` : "Episódios"}
              </h2>
              {episodes.length === 0 ? (
                <p className="sp-sub">O primeiro episódio sai em breve.</p>
              ) : (
                <ol className="sp-eps">
                  {episodes.map((e, i) => (
                    <li key={i}>
                      <span className="sp-ep-n">{i + 1}</span>
                      <span className="sp-ep-t">{e.title}</span>
                      {e.is_free_preview ? <span className="sp-tag">Grátis</span> : null}
                      {e.duration_sec ? <span className="sp-ep-d">{Math.max(1, Math.round(e.duration_sec / 60))} min</span> : null}
                      {e.is_free_preview ? <PlayIcon size={16} /> : <LockIcon size={15} />}
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <aside className="sp-cd-buy">
              <p className="sp-cd-price">{free ? "Grátis" : formatPrice(course.price_cents, course.currency)}</p>
              <p className="sp-cd-note">
                {free
                  ? "Crie sua conta gratuita e comece a assistir agora."
                  : "Pagamento único, com acesso a todos os episódios, inclusive os que ainda vão sair."}
              </p>
              <Link href={signup} className="sp-btn sp-btn-lg sp-cd-cta">
                {free ? "Começar agora" : "Comprar o curso"}
              </Link>
              <p className="sp-cd-small">
                Já tem conta? <Link href={login}>Entrar</Link>
              </p>
              {!free ? <p className="sp-cd-small">Pix, cartão ou boleto pelo Mercado Pago.</p> : null}
            </aside>
          </div>
        </div>
      </section>
    </SpaceView>
  );
}

export async function generateMetadata({ params }: PageProps<"/[espaco]/[curso]">): Promise<Metadata> {
  const data = await load(params);
  if (!data) return { title: "Página não encontrada" };
  return {
    title: `${data.course.title} · ${data.space.name}`,
    description: data.course.description?.slice(0, 160) || `Curso de ${data.space.name}.`,
  };
}
