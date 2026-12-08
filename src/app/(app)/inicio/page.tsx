import Link from "next/link";
import { actsAsOwner, effectiveCourseAccess, requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { requestNow } from "@/lib/time";
import { one } from "@/lib/queries";
import { CATEGORIES, categoryLabel, courseCoverUrl } from "@/lib/config";
import { formatPrice } from "@/lib/format";
import { CourseCard, CourseRow, type CourseCardData } from "@/components/course-card";
import { EmptyState } from "@/components/ui";
import { PlayIcon } from "@/components/icons";
import { AllCourses } from "./all-courses";

export const metadata = { title: "Início" };

const WEEK = 7 * 86_400_000;

type Row = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  category: string;
  level: string | null;
  price_cents: number;
  currency: string;
  billing: "one_time" | "monthly";
  cover_path: string | null;
  teacher_id: string;
  teacher: { full_name: string } | null;
  released: { count: number }[];
  recent: { count: number }[];
};

export default async function HomePage({ searchParams }: PageProps<"/inicio">) {
  const params = await searchParams;
  const query = (typeof params.q === "string" ? params.q : "").trim().slice(0, 80);
  const viewer = await requireViewer();
  const supabase = await createClient();
  const now = await requestNow();
  const nowIso = new Date(now).toISOString();

  const [{ data: rows }, { data: enrollments }, { data: progress }] = await Promise.all([
    supabase
      .from("courses")
      .select(
        "id, slug, title, description, category, level, price_cents, currency, billing, cover_path, teacher_id, teacher:profiles!teacher_id(full_name), released:episodes(count), recent:episodes(count)",
      )
      .eq("published", true)
      .lte("released.release_at", nowIso)
      .gte("recent.release_at", new Date(now - WEEK).toISOString())
      .lte("recent.release_at", nowIso)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("enrollments").select("course_id").eq("user_id", viewer.id).eq("status", "active"),
    supabase.from("episode_progress").select("episode:episodes(course_id)").eq("user_id", viewer.id),
  ]);

  const enrolled = new Set((enrollments ?? []).map((e) => e.course_id as string));
  const watchedByCourse = new Map<string, number>();
  for (const p of progress ?? []) {
    const courseId = one(p.episode as unknown as { course_id: string } | null)?.course_id;
    if (courseId) watchedByCourse.set(courseId, (watchedByCourse.get(courseId) ?? 0) + 1);
  }

  const courses = ((rows ?? []) as unknown as Row[]).map((c) => {
    const episodeCount = c.released[0]?.count ?? 0;
    const card: CourseCardData = {
      slug: c.slug,
      title: c.title,
      teacherName: one(c.teacher)?.full_name ?? null,
      coverUrl: courseCoverUrl(c.cover_path, c.category),
      categoryLabel: categoryLabel(c.category),
      level: c.level,
      episodeCount,
      newThisWeek: c.recent[0]?.count ?? 0,
      priceLabel:
        c.price_cents === 0 ? "Grátis" : `${formatPrice(c.price_cents, c.currency)}`,
      hasAccess: effectiveCourseAccess(viewer, c.teacher_id, c.teacher_id === viewer.id) || c.price_cents === 0 || enrolled.has(c.id),
    };
    return { ...c, card, watched: watchedByCourse.get(c.id) ?? 0, episodeCount };
  });

  const firstName = viewer.fullName.split(" ")[0];
  const searchBox = (
    <form action="/inicio" role="search" className="flex w-full max-w-md gap-2">
      <label htmlFor="busca-curso" className="sr-only">
        Buscar curso
      </label>
      <input id="busca-curso" name="q" defaultValue={query} placeholder="O que você quer aprender?" className="input" />
      <button type="submit" className="btn btn-secondary">
        Buscar
      </button>
    </form>
  );

  // Busca: mostra só a grade de resultados.
  if (query) {
    const needle = query.toLocaleLowerCase("pt-BR");
    const found = courses.filter(
      (c) =>
        c.title.toLocaleLowerCase("pt-BR").includes(needle) ||
        (c.description ?? "").toLocaleLowerCase("pt-BR").includes(needle) ||
        c.card.categoryLabel.toLocaleLowerCase("pt-BR").includes(needle),
    );
    return (
      <>
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="font-display text-3xl font-semibold">Resultados para “{query}”</h1>
          {searchBox}
        </div>
        {found.length === 0 ? (
          <EmptyState
            title="Nenhum curso encontrado"
            description="Tente outra palavra ou navegue pelas áreas."
            action={
              <Link href="/inicio" className="btn btn-secondary btn-sm">
                Ver todos os cursos
              </Link>
            }
          />
        ) : (
          <ul className="grid gap-5 grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))]">
            {found.map((c) => (
              <li key={c.slug}>
                <CourseCard course={c.card} />
              </li>
            ))}
          </ul>
        )}
      </>
    );
  }

  const featured = courses.find((c) => c.card.newThisWeek > 0) ?? courses[0];
  const continueWatching = courses
    .filter((c) => c.card.hasAccess && !actsAsOwner(viewer, c.teacher_id) && c.episodeCount > 0)
    .filter((c) => c.watched > 0 || enrolled.has(c.id) || (viewer.studentPreview === "com-acesso" && c.teacher_id === viewer.id))
    .filter((c) => c.watched < c.episodeCount)
    .map((c) => ({ ...c.card, progress: Math.min(1, c.watched / c.episodeCount) }));
  const fresh = courses.filter((c) => c.card.newThisWeek > 0).map((c) => c.card);
  const byArea = CATEGORIES.map((cat) => ({
    label: cat.label,
    courses: courses.filter((c) => c.category === cat.code).map((c) => c.card),
  })).filter((g) => g.courses.length >= 2); // áreas com 1 curso ficam só em "Todos os cursos"

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted">Olá, {firstName}</p>
          <h1 className="font-display text-3xl font-semibold">O que vamos aprender hoje?</h1>
        </div>
        {searchBox}
      </div>

      {featured ? (
        <Link
          href={`/cursos/${featured.slug}`}
          className="group relative mb-10 block overflow-hidden rounded-2xl border border-line bg-black"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- capa do storage ou foto padrão */}
          <img
            src={featured.card.coverUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-70 transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-transparent" />
          <div className="relative flex min-h-[300px] max-w-xl flex-col justify-end p-6 sm:min-h-[360px] sm:p-10">
            <p className="mb-3 text-xs font-semibold tracking-[0.15em] text-white/70 uppercase">
              {featured.card.newThisWeek > 0 ? "Aula nova esta semana" : "Em destaque"} · {featured.card.categoryLabel}
            </p>
            <h2 className="font-display text-3xl leading-tight font-semibold text-white sm:text-4xl">{featured.title}</h2>
            {featured.description ? <p className="mt-3 line-clamp-2 text-white/75">{featured.description}</p> : null}
            <span className="btn btn-primary mt-6 w-fit">
              <PlayIcon size={16} /> {featured.card.hasAccess ? "Assistir agora" : "Conhecer o curso"}
            </span>
          </div>
        </Link>
      ) : null}

      {courses.length === 0 ? (
        <EmptyState
          title="Os primeiros cursos estão chegando"
          description={
            viewer.isTeacher
              ? "Crie e publique um curso no Estúdio: ele aparece aqui para todos."
              : "Assim que os professores publicarem cursos, eles aparecem aqui."
          }
          action={
            viewer.isTeacher ? (
              <Link href="/estudio" className="btn btn-primary btn-sm">
                Ir para o Estúdio
              </Link>
            ) : null
          }
        />
      ) : null}

      <CourseRow title="Continue assistindo" courses={continueWatching} />
      <CourseRow title="Novidades da semana" courses={fresh} />
      {byArea.map((g) => (
        <CourseRow key={g.label} title={g.label} courses={g.courses} />
      ))}
      {courses.length > 0 ? <AllCourses courses={courses.map((c) => ({ ...c.card, category: c.category }))} /> : null}
    </>
  );
}
