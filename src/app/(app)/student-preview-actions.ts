"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getViewer, STUDENT_PREVIEW_COOKIE, type StudentPreview } from "@/lib/auth";

/** Liga, troca ou desliga a visão de aluno do professor e volta para a página em que ele estava. */
export async function setStudentPreview(formData: FormData) {
  const viewer = await getViewer();
  if (!viewer?.actualIsTeacher) redirect("/inicio");

  const mode = String(formData.get("mode") ?? "");
  const back = String(formData.get("path") ?? "");
  const path = back.startsWith("/") && !back.startsWith("//") ? back : "/inicio";
  const store = await cookies();

  if (mode === "sem-compra" || mode === "com-acesso") {
    store.set(STUDENT_PREVIEW_COOKIE, mode satisfies StudentPreview, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 8,
    });
    // Páginas só de professor (Estúdio, Recebimentos...) não existem para alunos.
    redirect(/^\/(estudio|recebimentos|alunos)(\/|$)/.test(path) ? "/inicio" : path);
  }

  store.delete(STUDENT_PREVIEW_COOKIE);
  redirect(path);
}
