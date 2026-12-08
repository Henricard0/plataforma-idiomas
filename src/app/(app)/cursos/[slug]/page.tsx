import Link from "next/link";
import { notFound } from "next/navigation";
import { actsAsOwner, effectiveCourseAccess, requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { requestNow } from "@/lib/time";
import { one } from "@/lib/queries";
import { categoryLabel, courseCoverUrl } from "@/lib/config";
import { formatDate, formatDateTime, formatPrice } from "@/lib/format";
import { Badge, Notice, PageHeader } from "@/components/ui";
import { ArrowLeftIcon, CheckIcon, LockIcon, PlayIcon } from "@/components/icons";
import { BuyForm } from "./buy-form";
import { brandStyle, toSpaceBrand } from "@/lib/space-brand";
import { SpaceBrandBar } from "@/components/space/space-brand-bar";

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

  return (
    <div style={brand ? brandStyle(brand.theme) : undefined}>
      <Link
        href={brand ? `/${brand.slug}` : "/cursos"}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        <ArrowLeftIcon size={15} /> {brand ? brand.name : "Cursos gravados"}
      </Link>
      {brand ? <SpaceBrandBar brand={brand} /> : null}

      {comprar && !compra && !hasAccess && !previewOwnCourse ? (
        <Notice>Pronto, você já está na sua conta. Agora é só finalizar a compra.</Notice>
      ) : null}
      {compra === "sucesso" && !hasAccess ? (
        <Notice tone="success">
          Pagamento enviado! Assim que o Mercado Pago aprovar (Pix e cartão levam segundos), os episódios são liberados
          aqui automaticamente. Atualize a página em instantes.
        </Notice>
      ) : null}
      {compra === "sucesso" && hasAccess ? <Notice tone="success">Tudo certo! O curso está liberado para você.</Notice> : null}
      {compra === "pendente" ? (
        <Notice>Pagamento em processamento. Boleto leva até 3 dias úteis; o curso é liberado assim que for aprovado.</Notice>
      ) : null}
      {compra === "falhou" ? <Notice tone="error">O pagamento não foi concluído. Nada foi cobrado; você pode tentar de novo.</Notice> : null}
      {enrollment?.status === "pending" && !hasAccess && enrollment.checkout_url && !compra ? (
        <Notice>
          Você começou uma compra deste curso.{" "}
          <a href={enrollment.checkout_url} className="font-medium text-accent-fg hover:underline">
            Continuar o pagamento
          </a>
        </Notice>
      ) : null}
      {previewOwnCourse && !course.published ? (
        <Notice>Este curso ainda é um rascunho: os alunos de verdade ainda não conseguem vê-lo.</Notice>
      ) : null}
      {isOwner && !course.published ? (
        <Notice>
          Este curso ainda é um rascunho e não aparece para os alunos.{" "}
          <Link href={`/estudio/${course.id}`} className="font-medium text-accent-fg hover:underline">
            Publicar no Estúdio
          </Link>
        </Notice>
      ) : null}

      <div className="relative mb-8 aspect-[3/1] overflow-hidden rounded-xl bg-black sm:aspect-[4/1]">
        {/* eslint-disable-next-line @next/next/no-img-element -- capa do storage ou foto padrão */}
        <img src={courseCoverUrl(course.cover_path, course.category)} alt="" className="h-full w-full object-cover opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-paper via-paper/20 to-transparent" />
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <PageHeader
            title={course.title}
            eyebrow={
              <span className="flex flex-wrap gap-2">
                <Badge tone="accent">{categoryLabel(course.category)}</Badge>
                {course.level ? <Badge>{course.level}</Badge> : null}
              </span>
            }
            description={
              teacher ? (
                <>
                  com{" "}
                  {brand ? (
                    <Link href={`/${brand.slug}`} className="font-medium text-accent-fg hover:underline">
                      {teacher.full_name}
                    </Link>
                  ) : (
                    teacher.full_name
                  )}
                </>
              ) : undefined
            }
          />
          {course.description ? (
            <p className="-mt-4 mb-8 max-w-2xl text-[15px] leading-relaxed whitespace-pre-wrap text-ink/85">
              {course.description}
            </p>
          ) : null}

          <h2 className="mb-3 text-base font-semibold">Episódios</h2>
          {list.length === 0 ? (
            <p className="text-sm text-muted">O primeiro episódio sai em breve.</p>
          ) : (
            <ol className="divide-y divide-line rounded-xl border border-line bg-surface">
              {list.map((e, i) => {
                const isReleased = new Date(e.release_at).getTime() <= now;
                const canWatch = isReleased && (hasAccess || e.is_free_preview);
                const isNew = isReleased && now - new Date(e.release_at).getTime() < WEEK;
                const content = (
                  <>
                    <span
                      className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                        watched.has(e.id) ? "bg-accent text-white" : "bg-paper text-muted"
                      }`}
                    >
                      {watched.has(e.id) ? <CheckIcon size={15} /> : i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{e.title}</p>
                      <p className="text-xs text-muted">
                        {isReleased ? formatDate(e.release_at) : `Agendado para ${formatDateTime(e.release_at)}`}
                        {e.duration_sec ? ` · ${Math.max(1, Math.round(e.duration_sec / 60))} min` : ""}
                      </p>
                    </div>
                    <span className="flex shrink-0 items-center gap-2">
                      {isNew ? <Badge tone="warning">Novo</Badge> : null}
                      {e.is_free_preview && !hasAccess ? <Badge tone="accent">Grátis</Badge> : null}
                      {!isReleased ? <Badge>Agendado</Badge> : null}
                      {canWatch ? (
                        <PlayIcon size={18} className="text-accent-fg" />
                      ) : (
                        <LockIcon size={16} className="text-muted" />
                      )}
                    </span>
                  </>
                );
                return (
                  <li key={e.id}>
                    {canWatch && e.video_path ? (
                      <Link href={`/cursos/${course.slug}/${e.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-paper">
                        {content}
                      </Link>
                    ) : (
                      <div className="flex items-center gap-3 px-4 py-3 opacity-80">{content}</div>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <aside>
          <div className="card space-y-4 p-5 lg:sticky lg:top-8">
            {hasAccess ? (
              <>
                <p className="text-sm text-muted">
                  {isOwner ? "Você é o professor deste curso." : "Você tem acesso a todos os episódios."}
                </p>
                {nextUp?.video_path ? (
                  <Link href={`/cursos/${course.slug}/${nextUp.id}`} className="btn btn-primary w-full">
                    <PlayIcon size={16} /> {watched.size > 0 ? "Continuar assistindo" : "Começar a assistir"}
                  </Link>
                ) : null}
                {isOwner ? (
                  <Link href={`/estudio/${course.id}`} className="btn btn-secondary w-full">
                    Editar no Estúdio
                  </Link>
                ) : null}
              </>
            ) : (
              <>
                <div>
                  <p className="text-2xl font-semibold">{priceLabel}</p>
                  <p className="mt-1 text-sm text-muted">
                    Pagamento único com acesso vitalício a todos os episódios, inclusive os que ainda vão sair.
                  </p>
                </div>
                {previewOwnCourse ? (
                  <>
                    <button type="button" className="btn btn-primary w-full" disabled>
                      Comprar o curso
                    </button>
                    <p className="text-xs text-muted">Na visão de aluno a compra fica desativada para o seu próprio curso.</p>
                  </>
                ) : (
                  <BuyForm courseId={course.id} label="Comprar o curso" />
                )}
                <p className="text-xs text-muted">Pix, cartão ou boleto. Pagamento seguro pelo Mercado Pago.</p>
              </>
            )}
            <dl className="space-y-1.5 border-t border-line pt-4 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Episódios</dt>
                <dd>{released.length}</dd>
              </div>
              {latest ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Último lançamento</dt>
                  <dd>{formatDate(latest.release_at)}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
