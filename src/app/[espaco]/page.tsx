import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicSpace } from "@/lib/space-data";
import { logoUrl, RESERVED_SLUGS, SLUG_PATTERN } from "@/lib/spaces";
import { SpaceView } from "@/components/space/space-view";

/** Página pública de um espaço: trilhar.social.br/{endereço}. */
export default function SpacePage(props: PageProps<"/[espaco]">) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <SpaceContent {...props} />
    </Suspense>
  );
}

async function loadSpace(params: PageProps<"/[espaco]">["params"]) {
  const { espaco } = await params;
  const slug = decodeURIComponent(espaco).toLowerCase();
  if (!SLUG_PATTERN.test(slug) || RESERVED_SLUGS.has(slug)) return null;
  return getPublicSpace(slug);
}

async function SpaceContent({ params }: PageProps<"/[espaco]">) {
  const space = await loadSpace(params);
  if (!space) notFound();
  return <SpaceView space={space} courses={space.courses} />;
}

export async function generateMetadata({ params }: PageProps<"/[espaco]">): Promise<Metadata> {
  const space = await loadSpace(params);
  if (!space) return { title: "Página não encontrada" };
  const hero = space.blocks.find((b) => b.on && b.type === "hero");
  const logo = logoUrl(space.logoPath);
  return {
    title: space.name,
    description: hero?.text?.slice(0, 160) || `Cursos de ${space.name}.`,
    openGraph: logo ? { images: [logo] } : undefined,
  };
}
