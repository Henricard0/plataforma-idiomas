import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { getPublicSpace } from "@/lib/space-data";
import { RESERVED_SLUGS, SLUG_PATTERN } from "@/lib/spaces";
import { formatPrice } from "@/lib/format";
import { CourseImmersive } from "@/components/space/course-immersive";

/**
 * Curso dentro do espaço do professor: trilhar.social.br/{espaço}/{curso}.
 * Visitante vê a mesma página de curso em imersão (identidade do professor); quem já entrou
 * vai para /cursos/{curso}, que é igual, mas com compra e episódios liberados.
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
  const free = course.price_cents === 0;
  const price = free ? "Grátis" : formatPrice(course.price_cents, course.currency);
  const episodes = course.episodes ?? [];

  return (
    <CourseImmersive
      brand={{ theme: space.theme, name: space.name, logoPath: space.logoPath, spaceSlug: space.slug }}
      course={{
        title: course.title,
        description: course.description,
        category: course.category,
        level: course.level,
        coverPath: course.cover_path,
      }}
      teacherName={space.ownerName || null}
      exitHref={`/${space.slug}#cursos`}
      exitLabel="Todos os cursos"
      heroCta={
        <>
          <span className="sp-ci-price">{price}</span>
          <Link href={signup} className="sp-btn sp-btn-lg">
            {free ? "Começar agora" : "Comprar o curso"}
          </Link>
        </>
      }
      side={
        <>
          <p className="sp-cd-price">{price}</p>
          <p className="sp-cd-note">
            {free
              ? "Crie sua conta gratuita e comece a assistir agora."
              : "Pagamento único, com acesso a todos os episódios, inclusive os que ainda vão sair."}
          </p>
          <Link href={signup} className="sp-btn sp-btn-lg sp-btn-block">
            {free ? "Começar agora" : "Comprar o curso"}
          </Link>
          <p className="sp-cd-small">
            Já tem conta? <Link href={login}>Entrar</Link>
          </p>
          {!free ? <p className="sp-cd-small">Pix, cartão ou boleto pelo Mercado Pago.</p> : null}
        </>
      }
      episodes={episodes.map((e, i) => ({
        key: String(i),
        title: e.title,
        meta: e.duration_sec ? `${Math.max(1, Math.round(e.duration_sec / 60))} min` : "",
        href: null,
        locked: true,
        done: false,
        badge: e.is_free_preview ? "Grátis" : null,
      }))}
    />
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
