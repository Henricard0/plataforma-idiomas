import Link from "next/link";
import { notFound } from "next/navigation";
import { actsAsOwner, effectiveCourseAccess, requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { requestNow } from "@/lib/time";
import { one } from "@/lib/queries";
import { formatDate, formatDateTime, formatPrice } from "@/lib/format";
import { PlayIcon } from "@/components/icons";
import { BuyForm } from "./buy-form";
import { toCourseBrand, toSpaceBrand } from "@/lib/space-brand";
import { CourseImmersive, SpNote } from "@/components/space/course-immersive";

const WEEK = 7 * 86_400_000;

export default async function CoursePage({ params, searchParams }: PageProps<"/cursos/[slug]">) {
  const { slug } = await params;
  const { compra, comprar } = await searchParams;
  const viewer = await requireViewer();
  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select(
      "id, slug, title, description, category, cover_path, level, price_cents, currency, billing, published, teacher_id, teacher:profiles!teacher_id(full_name)",
    )
    .eq("slug", slug)
    .maybeSingle();
  if (!course) notFound();

  const [{ data: episodes }, { data: enrollment }, { data: realAccess }, { data: progress }, { data: spaceRow }] = await Promise.all([
    supabase
      .from("episodes")
      .select("id, title, description, duration_sec, is_free_preview, release_at, video_path")
      .eq("course_id", course.id)
      .order("release_at", { ascending: true }),
    supabase
      .from("enrollments")
      .select("status, provider, checkout_url, paid_until")
      .eq("course_id", course.id)
      .eq("user_id", viewer.id)
      .maybeSingle(),
    supabase.rpc("has_course_access", { p_course: course.id }),
    supabase.from("episode_progress").select("episode_id").eq("user_id", viewer.id),
    // Espaço publicado do professor: a página do curso usa o logo e as cores dele.
    supabase.from("spaces").select("slug, name, logo_path, theme").eq("owner_id", course.teacher_id).eq("published", true).maybeSingle(),
  ]);

  const brand = toSpaceBrand(spaceRow);
  const isOwner = actsAsOwner(viewer, course.teacher_id);
  const hasAccess = effectiveCourseAccess(viewer, course.teacher_id, Boolean(realAccess));
  /** Professor olhando o próprio curso na visão de aluno: compra desativada. */
  const previewOwnCourse = Boolean(viewer.studentPreview) && course.teacher_id === viewer.id;
  const teacher = one(course.teacher as unknown as { full_name: string } | null);
  const watched = new Set((progress ?? []).map((p) => p.episode_id as string));
  const now = await requestNow();
  const list = episodes ?? [];
  const released = list.filter((e) => new Date(e.release_at).getTime() <= now);
  const nextUp = released.find((e) => !watched.has(e.id)) ?? released[0];
  const latest = released[released.length - 1];
  const priceLabel =
    course.price_cents === 0 ? "Grátis" : formatPrice(course.price_cents, course.currency);

  const courseBrand = toCourseBrand(brand, teacher?.full_name ?? null);
  const progressPct = released.length ? Math.round((released.filter((e) => watched.has(e.id)).length / released.length) * 100) : 0;
  const startHref = nextUp?.video_path ? `/cursos/${course.slug}/${nextUp.id}` : null;
  const startLabel = watched.size > 0 ? "Continuar assistindo" : "Começar a assistir";

  const buyButton = previewOwnCourse ? (
    <button type="button" className="sp-btn sp-btn-lg sp-btn-block" disabled>
      Comprar o curso
    </button>
  ) : (
    <BuyForm courseId={course.id} label="Comprar o curso" buttonClassName="sp-btn sp-btn-lg sp-btn-block" />
  );

  const notices = (
    <>
      {comprar && !compra && !hasAccess && !previewOwnCourse ? (
        <SpNote>Pronto, você já está na sua conta. Agora é só finalizar a compra.</SpNote>
      ) : null}
      {compra === "sucesso" && !hasAccess ? (
        <SpNote>
          Pagamento enviado! Assim que o Mercado Pago aprovar (Pix e cartão levam segundos), os episódios são liberados
          aqui automaticamente. Atualize a página em instantes.
        </SpNote>
      ) : null}
      {compra === "sucesso" && hasAccess ? <SpNote>Tudo certo! O curso está liberado para você.</SpNote> : null}
      {compra === "pendente" ? (
        <SpNote>Pagamento em processamento. Boleto leva até 3 dias úteis; o curso é liberado assim que for aprovado.</SpNote>
      ) : null}
      {compra === "falhou" ? (
        <SpNote tone="error">O pagamento não foi concluído. Nada foi cobrado; você pode tentar de novo.</SpNote>
      ) : null}
      {enrollment?.status === "pending" && !hasAccess && enrollment.checkout_url && !compra ? (
        <SpNote>
          Você começou uma compra deste curso. <a href={enrollment.checkout_url}>Continuar o pagamento</a>
        </SpNote>
      ) : null}
      {previewOwnCourse ? (
        <SpNote>
          Visão de aluno: a compra fica desativada para o seu próprio curso.
          {!course.published ? " Este curso ainda é um rascunho: os alunos de verdade ainda não conseguem vê-lo." : ""}
        </SpNote>
      ) : null}
      {isOwner && !course.published ? (
        <SpNote>
          Este curso ainda é um rascunho e não aparece para os alunos.{" "}
          <Link href={`/estudio/${course.id}`}>Publicar no Estúdio</Link>
        </SpNote>
      ) : null}
    </>
  );
  const hasNotices =
    (comprar && !compra && !hasAccess && !previewOwnCourse) ||
    Boolean(compra) ||
    (enrollment?.status === "pending" && !hasAccess && enrollment.checkout_url && !compra) ||
    previewOwnCourse ||
    (isOwner && !course.published);

  const heroCta = hasAccess ? (
    startHref ? (
      <Link href={startHref} className="sp-btn sp-btn-lg">
        <PlayIcon size={18} /> {startLabel}
      </Link>
    ) : (
      <span className="sp-ci-by">{course.price_cents === 0 ? "Curso gratuito · " : ""}As aulas em vídeo chegam em breve.</span>
    )
  ) : (
    <>
      <span className="sp-ci-price">{priceLabel}</span>
      {buyButton}
    </>
  );

  const side = hasAccess ? (
    <>
      <p className="sp-side-h">{isOwner ? "Você é o professor deste curso" : "Seu progresso"}</p>
      {!isOwner ? (
        <>
          <div className="sp-progress">
            <i style={{ width: `${progressPct}%` }} />
          </div>
          <p className="sp-cd-note">{progressPct}% dos episódios assistidos</p>
        </>
      ) : null}
      {startHref ? (
        <Link href={startHref} className="sp-btn sp-btn-block">
          <PlayIcon size={16} /> {startLabel}
        </Link>
      ) : null}
      {isOwner ? (
        <Link href={`/estudio/${course.id}`} className="sp-btn sp-btn-ghost sp-btn-block" style={{ marginTop: 10 }}>
          Editar no Estúdio
        </Link>
      ) : null}
      <SideFacts released={released.length} latest={latest?.release_at} />
    </>
  ) : (
    <>
      <p className="sp-cd-price">{priceLabel}</p>
      <p className="sp-cd-note">Pagamento único com acesso vitalício a todos os episódios, inclusive os que ainda vão sair.</p>
      {buyButton}
      <p className="sp-cd-small">Pix, cartão ou boleto. Pagamento seguro pelo Mercado Pago.</p>
      <SideFacts released={released.length} latest={latest?.release_at} />
    </>
  );

  return (
    <CourseImmersive
      brand={courseBrand}
      course={{
        title: course.title,
        description: course.description,
        category: course.category,
        level: course.level,
        coverPath: course.cover_path,
      }}
      teacherName={teacher?.full_name ?? null}
      exitHref="/cursos"
      exitLabel="Sair do curso"
      heroCta={heroCta}
      side={side}
      notices={hasNotices ? notices : null}
      episodes={list.map((e) => {
        const isReleased = new Date(e.release_at).getTime() <= now;
        const canWatch = isReleased && (hasAccess || e.is_free_preview);
        const isNew = isReleased && now - new Date(e.release_at).getTime() < WEEK;
        return {
          key: e.id,
          title: e.title,
          meta:
            (isReleased ? formatDate(e.release_at) : `Agendado para ${formatDateTime(e.release_at)}`) +
            (e.duration_sec ? ` · ${Math.max(1, Math.round(e.duration_sec / 60))} min` : ""),
          href: canWatch && e.video_path ? `/cursos/${course.slug}/${e.id}` : null,
          locked: !canWatch,
          done: watched.has(e.id),
          badge: !isReleased
            ? "Agendado"
            : canWatch && !e.video_path
              ? "Em breve"
              : e.is_free_preview && !hasAccess
                ? "Grátis"
                : isNew
                  ? "Novo"
                  : null,
        };
      })}
    />
  );
}

function SideFacts({ released, latest }: { released: number; latest?: string }) {
  return (
    <dl className="sp-side-dl">
      <div>
        <dt>Episódios</dt>
        <dd>{released}</dd>
      </div>
      {latest ? (
        <div>
          <dt>Último lançamento</dt>
          <dd>{formatDate(latest)}</dd>
        </div>
      ) : null}
    </dl>
  );
}
