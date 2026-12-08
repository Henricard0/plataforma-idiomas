import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { effectiveCourseAccess, requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { requestNow } from "@/lib/time";
import { formatDate } from "@/lib/format";
import { SubmitButton } from "@/components/form-controls";
import { CheckIcon, LockIcon } from "@/components/icons";
import { one } from "@/lib/queries";
import { toggleEpisodeWatched } from "../../actions";
import { toCourseBrand, toSpaceBrand } from "@/lib/space-brand";
import { CourseShell, CourseTopBar } from "@/components/space/course-immersive";

export default async function EpisodePage({ params }: PageProps<"/cursos/[slug]/[episodeId]">) {
  const { slug, episodeId } = await params;
  const viewer = await requireViewer();
  const supabase = await createClient();

  const { data: course } = await supabase.from("courses").select("id, slug, title, teacher_id, teacher:profiles!teacher_id(full_name)").eq("slug", slug).maybeSingle();
  if (!course) notFound();

  const [{ data: episodes }, { data: realAccess }, { data: progress }, { data: spaceRow }] = await Promise.all([
    supabase
      .from("episodes")
      .select("id, title, description, video_path, is_free_preview, release_at")
      .eq("course_id", course.id)
      .lte("release_at", new Date(await requestNow()).toISOString())
      .order("release_at", { ascending: true }),
    supabase.rpc("has_course_access", { p_course: course.id }),
    supabase.from("episode_progress").select("episode_id").eq("user_id", viewer.id),
    supabase.from("spaces").select("slug, name, logo_path, theme").eq("owner_id", course.teacher_id).eq("published", true).maybeSingle(),
  ]);
  const brand = toSpaceBrand(spaceRow);
  const hasAccess = effectiveCourseAccess(viewer, course.teacher_id, Boolean(realAccess));

  const list = episodes ?? [];
  const index = list.findIndex((e) => e.id === episodeId);
  const episode = list[index];
  if (!episode) notFound();
  if (!hasAccess && !episode.is_free_preview) redirect(`/cursos/${course.slug}`);

  // Link assinado de 3 h, gerado só se o RLS do storage permitir (acesso ao curso ou prévia grátis).
  const { data: signed } = episode.video_path
    ? await supabase.storage.from("course-videos").createSignedUrl(episode.video_path, 60 * 60 * 3)
    : { data: null };

  const watched = new Set((progress ?? []).map((p) => p.episode_id as string));
  const isWatched = watched.has(episode.id);
  const prev = list[index - 1];
  const next = list[index + 1];
  const path = `/cursos/${course.slug}/${episode.id}`;

  const teacher = one(course.teacher as unknown as { full_name: string } | null);
  const courseBrand = toCourseBrand(brand, teacher?.full_name ?? null);

  return (
    <CourseShell brand={courseBrand}>
      <CourseTopBar brand={courseBrand} exitHref="/cursos" exitLabel="Sair do curso" />

      <section className="sp-cine">
        <div className="sp-wrap">
          <Link href={`/cursos/${course.slug}`} className="sp-back">
            ← {course.title}
          </Link>
          {signed?.signedUrl ? (
            <video
              key={episode.id}
              src={signed.signedUrl}
              controls
              controlsList="nodownload"
              playsInline
              preload="metadata"
            />
          ) : (
            <div className="sp-novideo">Vídeo indisponível no momento.</div>
          )}
          <div className="sp-cine-head">
            <div>
              <h1>{episode.title}</h1>
              <p>
                Episódio {index + 1} de {list.length} · {formatDate(episode.release_at)}
              </p>
            </div>
            <form action={toggleEpisodeWatched}>
              <input type="hidden" name="episode_id" value={episode.id} />
              <input type="hidden" name="watched" value={isWatched ? "1" : "0"} />
              <input type="hidden" name="path" value={path} />
              <SubmitButton className={`sp-btn ${isWatched ? "sp-btn-ghost" : ""}`}>
                <CheckIcon size={16} /> {isWatched ? "Assistido" : "Marcar como assistido"}
              </SubmitButton>
            </form>
          </div>
        </div>
      </section>

      <section className="sp-blk sp-ci-body">
        <div className="sp-wrap">
          <div className="sp-cd">
            <div className="sp-cd-main">
              {episode.description ? (
                <p className="sp-cd-desc" style={{ marginTop: 0 }}>
                  {episode.description}
                </p>
              ) : (
                <p className="sp-sub" style={{ marginTop: 0 }}>
                  Bons estudos!
                </p>
              )}
              <div className="sp-pn">
                {prev ? (
                  <Link href={`/cursos/${course.slug}/${prev.id}`} className="sp-btn sp-btn-ghost">
                    ← Anterior
                  </Link>
                ) : (
                  <span />
                )}
                {next ? (
                  <Link href={`/cursos/${course.slug}/${next.id}`} className="sp-btn">
                    Próximo →
                  </Link>
                ) : null}
              </div>
            </div>

            <aside>
              <h2 className="sp-cd-h3" style={{ marginTop: 0 }}>
                Episódios do curso
              </h2>
              <ol className="sp-eps">
                {list.map((e, i) => {
                  const canWatch = hasAccess || e.is_free_preview;
                  const current = e.id === episode.id;
                  const row = (
                    <>
                      <span className={`sp-ep-n ${watched.has(e.id) ? "sp-ep-done" : ""}`}>
                        {watched.has(e.id) ? <CheckIcon size={14} /> : i + 1}
                      </span>
                      <span className="sp-ep-t">{e.title}</span>
                      {!canWatch ? (
                        <span className="sp-ep-i">
                          <LockIcon size={14} />
                        </span>
                      ) : null}
                    </>
                  );
                  return (
                    <li key={e.id}>
                      {canWatch ? (
                        <Link
                          href={`/cursos/${course.slug}/${e.id}`}
                          aria-current={current ? "page" : undefined}
                          className={`sp-ep-row sp-ep-link ${current ? "sp-ep-current" : ""}`}
                        >
                          {row}
                        </Link>
                      ) : (
                        <div className="sp-ep-row">{row}</div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </aside>
          </div>
        </div>
      </section>
    </CourseShell>
  );
}
