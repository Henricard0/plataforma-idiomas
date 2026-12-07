import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import {
  defaultBlocks,
  DEFAULT_THEME,
  sanitizeBlocks,
  sanitizeTheme,
  slugError,
  toSlug,
  type SpaceCourse,
  type SpaceData,
} from "@/lib/spaces";
import { SpaceEditor } from "./space-editor";

export const metadata = { title: "Meu espaço" };

export default async function SpaceEditorPage() {
  const viewer = await requireTeacher();
  const supabase = await createClient();

  const [{ data: row }, { data: courseRows }] = await Promise.all([
    supabase
      .from("spaces")
      .select("slug, name, logo_path, theme, blocks, published")
      .eq("owner_id", viewer.id)
      .maybeSingle(),
    supabase
      .from("courses")
      .select("slug, title, description, category, level, price_cents, currency, cover_path, episodes(count)")
      .eq("teacher_id", viewer.id)
      .eq("published", true)
      .order("created_at", { ascending: false }),
  ]);

  const courses: SpaceCourse[] = (courseRows ?? []).map((c) => ({
    slug: c.slug,
    title: c.title,
    description: c.description,
    category: c.category,
    level: c.level,
    price_cents: c.price_cents,
    currency: c.currency,
    cover_path: c.cover_path,
    episode_count: (c.episodes as unknown as { count: number }[] | null)?.[0]?.count ?? 0,
  }));

  let initial: SpaceData;
  if (row) {
    initial = {
      slug: row.slug,
      name: row.name,
      logoPath: row.logo_path,
      theme: sanitizeTheme(row.theme),
      blocks: sanitizeBlocks(row.blocks),
      published: row.published,
    };
  } else {
    const suggested = toSlug(viewer.fullName);
    const blocks = defaultBlocks();
    const people = blocks.find((b) => b.type === "people");
    if (people) people.items = [{ a: viewer.fullName, b: "Professor(a)", c: "" }];
    initial = {
      slug: slugError(suggested) ? "" : suggested,
      name: viewer.fullName,
      logoPath: null,
      theme: DEFAULT_THEME,
      blocks,
      published: false,
    };
  }

  return (
    <>
      <PageHeader
        title="Meu espaço"
        description="Monte a sua página com a sua identidade visual: logo, cores, fonte e blocos de conteúdo. Seus cursos publicados aparecem nela sozinhos."
      />
      <SpaceEditor viewerId={viewer.id} initial={initial} saved={Boolean(row)} courses={courses} />
    </>
  );
}
