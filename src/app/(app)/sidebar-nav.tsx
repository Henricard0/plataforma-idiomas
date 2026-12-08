"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ComponentType } from "react";
import { APP_NAME, type FeatureKey } from "@/lib/config";
import { Logo } from "@/components/brand";
import { Avatar } from "@/components/ui";
import {
  CalendarIcon,
  ChatIcon,
  CloseIcon,
  EyeIcon,
  FileIcon,
  GlobeIcon,
  HomeIcon,
  LayersIcon,
  LogoutIcon,
  MenuIcon,
  PanelLeftIcon,
  PaletteIcon,
  SettingsIcon,
  PlayIcon,
  RadioIcon,
  UsersIcon,
  VideoIcon,
  WalletIcon,
} from "@/components/icons";
import { signOut } from "../(auth)/actions";
import { setStudentPreview } from "./student-preview-actions";
import { isImmersivePath } from "@/lib/immersive";

/**
 * Já houve navegação dentro do site? Se o menu nascer numa página de curso depois de uma navegação
 * (ex.: vindo do espaço do professor), ele aparece aberto e se fecha com a animação; se a página
 * de curso foi aberta direto, ele já nasce fechado.
 */
let navigatedOnClient = false;

type Item = { href: string; label: string; icon: ComponentType<{ size?: number }>; feature?: FeatureKey };

const mainItems: Item[] = [
  { href: "/inicio", label: "Início", icon: HomeIcon },
  { href: "/painel", label: "Painel", icon: CalendarIcon },
  { href: "/aulas", label: "Aulas ao vivo", icon: VideoIcon, feature: "live_classes" },
  { href: "/materiais", label: "Materiais", icon: FileIcon, feature: "materials" },
  { href: "/cursos", label: "Cursos gravados", icon: PlayIcon, feature: "recorded_courses" },
  { href: "/lives", label: "Lives", icon: RadioIcon, feature: "lives" },
  { href: "/mensagens", label: "Mensagens", icon: ChatIcon, feature: "messages" },
  { href: "/comunidades", label: "Comunidades", icon: GlobeIcon, feature: "communities" },
];

const teacherItems: Item[] = [
  { href: "/alunos", label: "Meus alunos", icon: UsersIcon },
  { href: "/estudio", label: "Estúdio de cursos", icon: LayersIcon, feature: "recorded_courses" },
  { href: "/estudio/espaco", label: "Meu espaço", icon: PaletteIcon },
  { href: "/recebimentos", label: "Recebimentos", icon: WalletIcon, feature: "recorded_courses" },
];

const settingsItem: Item = { href: "/configuracoes", label: "Configurações", icon: SettingsIcon };

/**
 * Menu lateral.
 * - Tablet e computador: barra lateral fixa, que pode ser recolhida só com ícones.
 * - Celular: barra no topo com botão ☰ que abre o menu por cima da página.
 */
export function SidebarNav({
  name,
  isTeacher,
  canPreviewAsStudent,
  previewingAsStudent,
  features,
  initialCollapsed,
}: {
  name: string;
  isTeacher: boolean;
  /** Professor fora da visão de aluno: mostra o botão "Ver como aluno". */
  canPreviewAsStudent: boolean;
  /** Professor navegando na visão de aluno. */
  previewingAsStudent: boolean;
  /** Funcionalidades ativas: o menu mostra só os itens delas. */
  features: FeatureKey[];
  initialCollapsed: boolean;
}) {
  const visible = (items: Item[]) => items.filter((i) => !i.feature || features.includes(i.feature));
  const main = visible(mainItems);
  const teacher = [...visible(teacherItems), settingsItem];
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const immersive = isImmersivePath(pathname);
  const [settled, setSettled] = useState(() => !navigatedOnClient);
  useEffect(() => {
    navigatedOnClient = true;
    if (settled) return;
    // Dois quadros: o menu aparece aberto e só então fecha, para a transição acontecer.
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setSettled(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [settled]);
  /** Nas páginas de curso o menu sai de cena (fecha com desfoque) e volta ao sair do curso. */
  const hidden = immersive && settled;
  const matches = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const allHrefs = [...main, ...teacher].map((i) => i.href);
  // Item ativo: o mais específico (ex.: "Meu espaço" em /estudio/espaco, não "Estúdio de cursos").
  const isActive = (href: string) => matches(href) && !allHrefs.some((h) => h.length > href.length && h.startsWith(href) && matches(h));

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `sidebar=${next ? "collapsed" : "expanded"}; path=/; max-age=31536000; samesite=lax`;
  }

  // Menu do celular: fecha com Esc e trava a rolagem da página enquanto aberto.
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  return (
    <>
      {/* Celular */}
      <header
        className={`sticky top-0 z-30 h-14 items-center gap-2 border-b border-line bg-surface px-2 md:hidden ${
          immersive ? "hidden" : "flex"
        }`}
      >
        <button
          type="button"
          className="btn btn-ghost size-10 px-0"
          aria-label="Abrir menu"
          aria-expanded={drawerOpen}
          onClick={() => setDrawerOpen(true)}
        >
          <MenuIcon size={20} />
        </button>
        <Link href="/inicio" className="flex-1 font-display text-lg font-semibold" aria-label={APP_NAME}>
          <Logo size={26} />
        </Link>
        <Avatar name={name} size={32} />
      </header>

      {drawerOpen ? (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button
            type="button"
            className="absolute inset-0 bg-black/60"
            aria-label="Fechar menu"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-surface shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-line px-4">
              <Logo size={26} className="font-display text-lg font-semibold" />
              <button
                type="button"
                className="btn btn-ghost size-9 px-0"
                aria-label="Fechar menu"
                onClick={() => setDrawerOpen(false)}
              >
                <CloseIcon size={18} />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Navegação principal">
              <NavList items={isTeacher ? main : [...main, settingsItem]} isActive={isActive} collapsed={false} onNavigate={() => setDrawerOpen(false)} />
              {isTeacher ? (
                <>
                  <SectionLabel collapsed={false} />
                  <NavList items={teacher} isActive={isActive} collapsed={false} onNavigate={() => setDrawerOpen(false)} />
                </>
              ) : null}
              {canPreviewAsStudent ? <PreviewButton path={pathname} collapsed={false} /> : null}
            </nav>
            <UserFooter name={name} isTeacher={isTeacher} previewing={previewingAsStudent} collapsed={false} />
          </div>
        </div>
      ) : null}

      {/* Tablet e computador */}
      <aside
        aria-hidden={hidden || undefined}
        inert={hidden}
        className={`sticky top-0 hidden h-screen shrink-0 flex-col overflow-hidden border-line bg-surface transition-[width,opacity,filter,translate] duration-500 ease-[cubic-bezier(.2,.7,.2,1)] md:flex motion-reduce:transition-none ${
          hidden
            ? `pointer-events-none w-0 -translate-x-6 border-r-0 opacity-0 blur-md ${collapsed ? "[&>*]:w-[72px]" : "[&>*]:w-64"}`
            : `border-r ${collapsed ? "w-[72px]" : "w-64"}`
        }`}
      >
        <div className={`flex h-16 items-center ${collapsed ? "justify-center" : "justify-between px-5"}`}>
          {collapsed ? null : (
            <Link href="/inicio" className="truncate font-display text-xl font-semibold" aria-label={APP_NAME}>
              <Logo />
            </Link>
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
            className="btn btn-ghost size-9 shrink-0 px-0 text-muted"
            aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
            title={collapsed ? "Expandir menu" : "Recolher menu"}
          >
            <PanelLeftIcon size={18} />
          </button>
        </div>
        <nav className="flex-1 overflow-x-hidden overflow-y-auto px-3 py-2" aria-label="Navegação principal">
          <NavList items={isTeacher ? main : [...main, settingsItem]} isActive={isActive} collapsed={collapsed} />
          {isTeacher ? (
            <>
              <SectionLabel collapsed={collapsed} />
              <NavList items={teacher} isActive={isActive} collapsed={collapsed} />
            </>
          ) : null}
          {canPreviewAsStudent ? <PreviewButton path={pathname} collapsed={collapsed} /> : null}
        </nav>
        <UserFooter name={name} isTeacher={isTeacher} previewing={previewingAsStudent} collapsed={collapsed} />
      </aside>
    </>
  );
}

function SectionLabel({ collapsed }: { collapsed: boolean }) {
  return collapsed ? (
    <hr className="mx-2 my-4 border-line" />
  ) : (
    <p className="mt-6 mb-2 px-3 text-xs font-medium tracking-wide text-muted uppercase">Professor</p>
  );
}

function NavList({
  items,
  isActive,
  collapsed,
  onNavigate,
}: {
  items: Item[];
  isActive: (href: string) => boolean;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <ul className="space-y-0.5">
      {items.map(({ href, label, icon: Icon }) => {
        const active = isActive(href);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              title={collapsed ? label : undefined}
              className={`flex h-10 items-center gap-3 rounded-lg text-sm transition-colors ${
                collapsed ? "justify-center px-0" : "px-3"
              } ${active ? "bg-accent-soft font-medium text-accent-fg" : "text-ink/80 hover:bg-white/5 hover:text-ink"}`}
            >
              <Icon size={18} />
              <span className={collapsed ? "sr-only" : "truncate"}>{label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function UserFooter({
  name,
  isTeacher,
  previewing,
  collapsed,
}: {
  name: string;
  isTeacher: boolean;
  previewing: boolean;
  collapsed: boolean;
}) {
  return (
    <div
      className={`flex border-t border-line py-4 ${collapsed ? "flex-col items-center gap-2 px-2" : "items-center gap-3 px-4"}`}
    >
      <Avatar name={name} size={34} />
      {collapsed ? null : (
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{name}</p>
          <p className="text-xs text-muted">{previewing ? "Professor(a) · visão de aluno" : isTeacher ? "Professor(a)" : "Aluno(a)"}</p>
        </div>
      )}
      <form action={signOut}>
        <button type="submit" className="btn btn-ghost size-9 px-0" aria-label="Sair" title="Sair">
          <LogoutIcon size={16} />
        </button>
      </form>
    </div>
  );
}

/** Liga a visão de aluno: o professor passa a ver a plataforma como um aluno vê. */
function PreviewButton({ path, collapsed }: { path: string; collapsed: boolean }) {
  return (
    <form action={setStudentPreview} className="mt-1">
      <input type="hidden" name="path" value={path} />
      <button
        type="submit"
        name="mode"
        value="sem-compra"
        title={collapsed ? "Ver como aluno" : undefined}
        className={`flex h-10 w-full items-center gap-3 rounded-lg text-sm text-ink/80 transition-colors hover:bg-white/5 hover:text-ink ${
          collapsed ? "justify-center px-0" : "px-3"
        }`}
      >
        <EyeIcon size={18} />
        <span className={collapsed ? "sr-only" : "truncate"}>Ver como aluno</span>
      </button>
    </form>
  );
}
