"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAME } from "@/lib/config";
import { Logo } from "@/components/brand";

/** Topo da Trilhar para quem ainda não entrou, nas páginas abertas (espaços dos professores). */
export function GuestTopBar() {
  const pathname = usePathname();
  // Na página de um curso o visitante fica imerso na identidade do professor (sem o topo da Trilhar).
  if (pathname.split("/").filter(Boolean).length > 1) return null;
  const next = encodeURIComponent(pathname);
  return (
    <header className="border-b border-line bg-surface">
      <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-8">
        <Link href="/" className="font-display text-xl font-semibold" aria-label={APP_NAME}>
          <Logo />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link href="/#cursos" className="btn btn-ghost hidden sm:inline-flex">
            Explorar cursos
          </Link>
          <Link href={`/entrar?next=${next}`} className="btn btn-ghost">
            Entrar
          </Link>
          <Link href={`/cadastro?next=${next}`} className="btn btn-primary">
            Criar conta
          </Link>
        </nav>
      </div>
    </header>
  );
}
