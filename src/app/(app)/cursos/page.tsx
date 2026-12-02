import Link from "next/link";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { requestNow } from "@/lib/time";
import { one } from "@/lib/queries";
import { categoryLabel, courseCoverUrl } from "@/lib/config";
import { formatPrice } from "@/lib/format";
import { Badge, EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Cursos gravados" };

const WEEK = 7 * 86_400_000;

type CourseRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  category: string;
  cover_path: string | null;
  level: string | null;
  price_cents: number;
  currency: string;
  billing: "one_time" | "monthly";
  teacher_id: string;
  teacher: { full_name: string } | null;
  released: { count: number }[];
  recent: { count: number }[];
};

export default async function CoursesPage() {
  const viewer = await requireViewer();
  const supabase = await createClient();
  const now = await requestNow();
  const nowIso = new Date(now).toISOString();
  const weekAgoIso = new Date(now - WEEK).toISOString();

  // O banco só devolve as contagens de episódios (lançados e da última semana), não a lista inteira.
  const [{ data: courseRows }, { data: enrollments }] = await Promise.all([
    supabase
      .from("courses")
      .select(
        "id, slug, title, description, category, cover_path, level, price_cents, currency, billing, teacher_id, teacher:profiles!teacher_id(full_name), released:episodes(count), recent:episodes(count)",
      )
      .eq("published", true)
      .lte("released.release_at", nowIso)
      .gte("recent.release_at", weekAgoIso)
      .lte("recent.release_at", nowIso)
      .order("created_at", { ascending: false }),
    supabase.from("enrollments").select("course_id, status").eq("user_id", viewer.id),
  ]);

  const statusByCourse = new Map((enrollments ?? []).map((e) => [e.course_id as string, e.status as string]));
  const courses = ((courseRows ?? []) as unknown as CourseRow[]).map((c) => {
    return {
      ...c,
      teacher: one(c.teacher),
      episodeCount: c.released[0]?.count ?? 0,
      newThisWeek: c.recent[0]?.count ?? 0,
      hasAccess:
        c.teacher_id === viewer.id || c.price_cents === 0 || statusByCourse.get(c.id) === "active",
    };
  });

  const mine = courses.filter((c) => c.hasAccess && c.teacher_id !== viewer.id);
  const others = courses.filter((c) => !c.hasAccess || c.teacher_id === viewer.id);

  return (
    <>
      <PageHeader
        title="Cursos gravados"
        description="Aulas gravadas pelos professores, com episódios novos toda semana. Assista no seu ritmo, além das aulas ao vivo."
        actions={
          viewer.isTeacher ? (
            <Link href="/estudio" className="btn btn-secondary">
              Gerenciar meus cursos
            </Link>
          ) : null
        }
      />

      {courses.length === 0 ? (
        <EmptyState
          title="Nenhum curso publicado ainda"
          description={
            viewer.isTeacher
              ? "Crie um curso no Estúdio, envie os primeiros episódios e publique."
              : "Os professores estão preparando os primeiros cursos. Volte em breve!"
          }
        />
      ) : (
        <>
          {mine.length > 0 ? (
            <section className="mb-10">
              <h2 className="mb-3 text-base font-semibold">Seus cursos</h2>
              <CourseGrid courses={mine} />
            </section>
          ) : null}
          {others.length > 0 ? (
            <section>
              {mine.length > 0 ? <h2 className="mb-3 text-base font-semibold">Catálogo</h2> : null}
              <CourseGrid courses={others} />
            </section>
          ) : null}
        </>
      )}
    </>
  );
}

function CourseGrid({
  courses,
}: {
  courses: (Omit<CourseRow, "teacher"> & {
    teacher: { full_name: string } | null;
    episodeCount: number;
    newThisWeek: number;
    hasAccess: boolean;
  })[];
}) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {courses.map((c) => (
        <li key={c.id}>
          <Link
            href={`/cursos/${c.slug}`}
            className="group card flex h-full flex-col overflow-hidden transition-colors hover:border-accent/50"
          >
            <div className="relative aspect-video overflow-hidden bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element -- capa do storage ou foto padrão */}
              <img
                src={courseCoverUrl(c.cover_path, c.category)}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover opacity-90 transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-2">
                <Badge tone="accent">{categoryLabel(c.category)}</Badge>
                {c.level ? <Badge>{c.level}</Badge> : null}
                {c.newThisWeek > 0 ? (
                  <Badge tone="warning">
                    {c.newThisWeek} {c.newThisWeek === 1 ? "novo" : "novos"} esta semana
                  </Badge>
                ) : null}
              </div>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <h3 className="font-display text-lg leading-snug font-semibold">{c.title}</h3>
              {c.teacher ? <p className="mt-1 text-sm text-muted">com {c.teacher.full_name}</p> : null}
              {c.description ? <p className="mt-3 line-clamp-2 text-sm text-muted">{c.description}</p> : null}
              <div className="mt-auto flex items-end justify-between gap-2 pt-5">
                <span className="text-sm text-muted">
                  {c.episodeCount} episódio{c.episodeCount === 1 ? "" : "s"}
                </span>
                {c.hasAccess ? (
                  <span className="text-sm font-medium text-accent-fg">Assistir</span>
                ) : (
                  <span className="text-sm font-semibold">
                    {c.price_cents === 0 ? "Grátis" : formatPrice(c.price_cents, c.currency)}
                    {c.billing === "monthly" && c.price_cents > 0 ? (
                      <span className="font-normal text-muted">/mês</span>
                    ) : null}
                  </span>
                )}
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
