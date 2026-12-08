import { Suspense } from "react";
import Link from "next/link";
import { categoryLabel, courseCoverUrl } from "@/lib/config";
import { Logo } from "@/components/brand";
import { getPublicCatalog } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { CourseShowcase, type ShowcaseCourse } from "./course-showcase";
import { ChatIcon, FileIcon, GlobeIcon, PlayIcon, RadioIcon, VideoIcon } from "@/components/icons";

const features = [
  {
    icon: VideoIcon,
    title: "Aulas ao vivo",
    text: "Videochamada direto na plataforma, com tela cheia e compartilhamento de tela.",
  },
  {
    icon: PlayIcon,
    title: "Cursos gravados",
    text: "Episódios novos toda semana para estudar no seu ritmo, quando e onde quiser.",
  },
  {
    icon: RadioIcon,
    title: "Lives",
    text: "Aulões abertos e tira-dúvidas ao vivo, com chat para perguntar na hora.",
  },
  {
    icon: FileIcon,
    title: "Materiais",
    text: "Apostilas, áudios e exercícios organizados por turma, sempre à mão.",
  },
  {
    icon: ChatIcon,
    title: "Chat com o professor",
    text: "Tire dúvidas entre uma aula e outra e participe de grupos de estudo.",
  },
  {
    icon: GlobeIcon,
    title: "Comunidades",
    text: "Um espaço por área para publicar, conversar e aprender com outros alunos.",
  },
];

const areas = [
  { label: "Idiomas", image: "/img/livros.jpg" },
  { label: "Programação", image: "/img/programacao.jpg" },
  { label: "Música", image: "/img/musica.jpg" },
  { label: "Design e artes", image: "/img/desenho.jpg" },
  { label: "Vestibular e concursos", image: "/img/quadro.jpg" },
  { label: "Fotografia", image: "/img/fotografia.jpg" },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-paper">
      {/* Topo sobre a imagem */}
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-8">
          <Logo size={32} className="font-display text-xl font-semibold text-white sm:text-2xl" />
          <nav className="flex items-center gap-1 sm:gap-2">
            <Link href="/entrar" className="btn btn-ghost text-white hover:bg-white/10">
              Entrar
            </Link>
            <Link href="/cadastro" className="btn btn-primary">
              Criar conta
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Destaque com imagem de fundo */}
        <section className="relative flex min-h-[72vh] items-center justify-center overflow-hidden px-4 pt-20 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- imagem decorativa estática */}
          <img
            src="/img/caderno.jpg"
            alt=""
            className="absolute inset-0 h-full w-full scale-105 object-cover blur-[1px]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/55 to-paper" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.55)_75%)]" />

          <div className="relative z-10 max-w-3xl">
            <p className="mb-5 text-sm font-medium tracking-[0.2em] text-white/70 uppercase">
              Idiomas, programação, música e mais
            </p>
            <h1 className="font-display text-4xl leading-[1.08] font-semibold tracking-tight text-white sm:text-6xl">
              Aprender com professores de verdade, ao alcance de todos
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg text-white/75">
              Aulas ao vivo, cursos gravados com episódios toda semana, lives e uma comunidade para aprender junto. Tudo
              num lugar só.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <a href="#cursos" className="btn btn-primary h-12 px-7 text-[15px] tracking-wide uppercase">
                Ver os cursos
              </a>
              <Link href="/entrar" className="btn h-12 border border-white/25 px-7 text-[15px] text-white hover:bg-white/10">
                Já sou aluno
              </Link>
            </div>
          </div>
        </section>

        {/* Vitrine de cursos */}
        <section id="cursos" className="mx-auto max-w-7xl scroll-mt-6 px-4 pt-6 pb-20 sm:px-8">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-3 text-sm font-semibold tracking-wide text-accent-fg uppercase">Cursos</p>
              <h2 className="font-display text-3xl font-semibold sm:text-4xl">Escolha o que você quer aprender</h2>
            </div>
            <Link href="/cadastro" className="text-sm font-medium text-accent-fg hover:underline">
              Criar conta para assistir →
            </Link>
          </div>
          <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-white/5" />}>
            <Showcase />
          </Suspense>
        </section>

        {/* Funcionalidades */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
          <div className="max-w-2xl">
            <p className="mb-3 text-sm font-semibold tracking-wide text-accent-fg uppercase">A plataforma</p>
            <h2 className="font-display text-3xl font-semibold sm:text-4xl">Tudo o que você precisa para aprender</h2>
          </div>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <li key={title} className="card p-6">
                <span className="mb-4 flex size-11 items-center justify-center rounded-lg bg-accent-soft text-accent-fg">
                  <Icon size={20} />
                </span>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Chamada final */}
        <section className="relative overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- imagem decorativa estática */}
          <img src="/img/leitura.jpg" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-black/70" />
          <div className="relative mx-auto flex max-w-7xl flex-col items-start gap-6 px-4 py-20 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div>
              <h2 className="font-display text-3xl font-semibold text-white">Já estuda com a gente?</h2>
              <p className="mt-2 max-w-lg text-white/75">
                Crie sua conta com o mesmo e-mail que você passou para o seu professor. Ele adiciona você às turmas.
              </p>
            </div>
            <Link href="/cadastro" className="btn btn-primary h-12 px-7 text-[15px] tracking-wide uppercase">
              Criar minha conta
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-8 text-sm text-muted sm:flex-row sm:justify-between sm:px-8">
          <Logo size={20} />
          <span>Fotos: StockSnap (CC0)</span>
        </div>
      </footer>
    </div>
  );
}

async function Showcase() {
  const catalog = await getPublicCatalog();
  if (catalog.length === 0) return <AreaStrip />;

  const courses: ShowcaseCourse[] = catalog.map((c) => ({
    slug: c.slug,
    title: c.title,
    description: c.description,
    category: c.category,
    categoryLabel: categoryLabel(c.category),
    level: c.level,
    priceLabel:
      c.price_cents === 0
        ? "Grátis"
        : `${formatPrice(c.price_cents, c.currency)}`,
    coverUrl: courseCoverUrl(c.cover_path, c.category),
    teacherName: c.teacher_name,
    episodeCount: c.episode_count,
    spaceSlug: c.space_slug ?? null,
  }));
  return <CourseShowcase courses={courses} />;
}

/** Enquanto não há cursos publicados, mostra as áreas com fotos. */
function AreaStrip() {
  return (
    <div>
      <p className="mb-6 text-muted">Os primeiros cursos estão chegando. Veja as áreas que a plataforma atende:</p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {areas.map((a) => (
          <li key={a.label} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element -- imagem decorativa estática */}
            <img src={a.image} alt="" loading="lazy" className="h-full w-full object-cover opacity-75" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
            <span className="absolute inset-x-3 bottom-3 text-sm font-semibold text-white">{a.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
