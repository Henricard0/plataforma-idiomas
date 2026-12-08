"use client";

import { usePathname } from "next/navigation";
import { isImmersivePath } from "@/lib/immersive";

/**
 * Área de conteúdo. Nas páginas da plataforma fica centralizada, com margens; nas páginas de curso
 * (imersão) ocupa a tela toda. Ao sair de um curso, o conteúdo desliza de volta para o meio.
 * Usa o endereço (e não o CSS :has), porque o Next guarda páginas visitadas escondidas na tela.
 */
export function MainFrame({ children }: { children: React.ReactNode }) {
  const immersive = isImmersivePath(usePathname());
  return (
    <div
      className={`mx-auto transition-[max-width,padding] duration-500 ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none ${
        immersive ? "max-w-[100vw] p-0" : "max-w-6xl px-4 py-6 sm:px-8 md:py-10"
      }`}
    >
      {children}
    </div>
  );
}
