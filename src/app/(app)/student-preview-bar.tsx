"use client";

import { usePathname } from "next/navigation";
import type { StudentPreview } from "@/lib/auth";
import { EyeIcon } from "@/components/icons";
import { setStudentPreview } from "./student-preview-actions";

/** Faixa no topo enquanto o professor está na visão de aluno. */
export function StudentPreviewBar({ mode }: { mode: StudentPreview }) {
  const pathname = usePathname();
  return (
    <div className="sticky top-0 z-30 border-b border-amber-500/40 bg-amber-950/95 text-amber-100 backdrop-blur md:top-0">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 text-sm sm:px-8">
        <span className="flex items-center gap-2 font-medium">
          <EyeIcon size={16} /> Visão de aluno
        </span>
        <form action={setStudentPreview} className="flex items-center gap-1 rounded-lg bg-black/25 p-0.5" aria-label="Que aluno ver">
          <input type="hidden" name="path" value={pathname} />
          {(
            [
              ["sem-compra", "Ainda não comprou"],
              ["com-acesso", "Já comprou meus cursos"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="submit"
              name="mode"
              value={value}
              aria-pressed={mode === value}
              className={`rounded-md px-2.5 py-1 text-[13px] ${mode === value ? "bg-amber-200 font-semibold text-amber-950" : "text-amber-100/80 hover:text-amber-50"}`}
            >
              {label}
            </button>
          ))}
        </form>
        <form action={setStudentPreview} className="ml-auto">
          <input type="hidden" name="path" value={pathname} />
          <button type="submit" name="mode" value="" className="rounded-md border border-amber-200/40 px-3 py-1 text-[13px] font-medium hover:bg-amber-200/10">
            Voltar à visão de professor
          </button>
        </form>
      </div>
    </div>
  );
}
