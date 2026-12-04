import Link from "next/link";
import { requireViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { requestNow } from "@/lib/time";
import { one } from "@/lib/queries";
import { FeatureOffNotice } from "@/components/feature-notice";
import { PageHeader } from "@/components/ui";
import { MaterialList, type MaterialItem } from "./material-list";
import { MaterialUploader } from "./material-uploader";

export const metadata = { title: "Materiais" };

const PAGE_SIZE = 50;

export default async function MaterialsPage({ searchParams }: PageProps<"/materiais">) {
  const params = await searchParams;
  const query = (typeof params.q === "string" ? params.q : "").trim().slice(0, 100);
  const page = Math.max(1, Number.parseInt(typeof params.pagina === "string" ? params.pagina : "1", 10) || 1);
  const viewer = await requireViewer();
  const canCreate = viewer.isTeacher && viewer.enabledFeatures.includes("materials");
  const supabase = await createClient();

  // Paginado: mesmo com milhares de materiais, cada página traz só 50.
  let materialsQuery = supabase
    .from("materials")
    .select(
      "id, title, description, file_name, size_bytes, created_at, teacher_id, class_id, teacher:profiles!teacher_id(full_name), class:classes(title)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (query) materialsQuery = materialsQuery.ilike("title", `%${query.replace(/[%_\\]/g, (c) => `\\${c}`)}%`);

  const since = new Date((await requestNow()) - 30 * 86_400_000).toISOString();
  const [{ data, count }, { data: cls }] = await Promise.all([
    materialsQuery,
    viewer.isTeacher
      ? supabase
          .from("classes")
          .select("id, title, starts_at")
          .eq("teacher_id", viewer.id)
          .gte("starts_at", since)
          .order("starts_at", { ascending: true })
          .limit(30)
      : Promise.resolve({ data: [] as { id: string; title: string }[] }),
  ]);

  const items: MaterialItem[] = (data ?? []).map((m) => ({
    ...m,
    teacherName: one(m.teacher as unknown as { full_name: string } | null)?.full_name,
    classTitle: one(m.class as unknown as { title: string } | null)?.title,
  }));

  const classes: { id: string; title: string }[] = cls ?? [];
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const pageHref = (n: number) => {
    const sp = new URLSearchParams();
    if (query) sp.set("q", query);
    if (n > 1) sp.set("pagina", String(n));
    const qs = sp.toString();
    return qs ? `/materiais?${qs}` : "/materiais";
  };

  return (
    <>
      <PageHeader
        title="Materiais"
        description={
          viewer.isTeacher
            ? "Publique apostilas, exercícios e áudios para todos os seus alunos ou só para uma aula."
            : "Apostilas, exercícios e áudios que seus professores compartilharam com você."
        }
      />
      {viewer.isTeacher && !canCreate ? <FeatureOffNotice feature="materials" /> : null}
      <div className={canCreate ? "grid gap-8 lg:grid-cols-[1fr_340px]" : ""}>
        <div className="min-w-0">
          <form action="/materiais" className="mb-4 flex gap-2" role="search">
            <label htmlFor="busca-material" className="sr-only">
              Buscar material
            </label>
            <input
              id="busca-material"
              name="q"
              defaultValue={query}
              placeholder="Buscar pelo título…"
              className="input"
            />
            <button type="submit" className="btn btn-secondary">
              Buscar
            </button>
          </form>
          <MaterialList
            items={items}
            viewerId={viewer.id}
            classes={canCreate ? classes : undefined}
            emptyText={
              query
                ? `Nenhum material com "${query}" no título.`
                : viewer.isTeacher
                  ? "Publique o primeiro material pelo formulário ao lado."
                  : "Quando seu professor compartilhar um material, ele aparece aqui."
            }
          />
          {totalPages > 1 ? (
            <nav className="mt-4 flex items-center justify-between gap-3 text-sm" aria-label="Páginas">
              {page > 1 ? (
                <Link href={pageHref(page - 1)} className="btn btn-secondary btn-sm">
                  ← Anteriores
                </Link>
              ) : (
                <span />
              )}
              <span className="text-muted">
                Página {page} de {totalPages}
              </span>
              {page < totalPages ? (
                <Link href={pageHref(page + 1)} className="btn btn-secondary btn-sm">
                  Próximos →
                </Link>
              ) : (
                <span />
              )}
            </nav>
          ) : null}
        </div>
        {canCreate ? (
          <aside>
            <div className="card p-5 lg:sticky lg:top-8">
              <h2 className="mb-4 font-semibold">Novo material</h2>
              <MaterialUploader viewerId={viewer.id} classes={classes} />
            </div>
          </aside>
        ) : null}
      </div>
    </>
  );
}
