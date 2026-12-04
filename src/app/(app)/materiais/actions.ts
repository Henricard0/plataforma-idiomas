"use server";

import { revalidatePath } from "next/cache";
import { requireTeacher } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type NewMaterial = {
  title: string;
  description?: string;
  classId?: string | null;
  category?: string | null;
  filePath: string;
  fileName: string;
  mimeType?: string;
  sizeBytes?: number;
};

export async function createMaterial(input: NewMaterial): Promise<{ error?: string }> {
  const viewer = await requireTeacher();
  if (!viewer.enabledFeatures.includes("materials")) return { error: "Ative \"Materiais\" em Configurações para enviar arquivos." };
  if (!input.title.trim()) return { error: "Dê um título ao material." };
  if (!input.filePath.startsWith(`${viewer.id}/`)) return { error: "Arquivo inválido." };

  const supabase = await createClient();
  const { error } = await supabase.from("materials").insert({
    teacher_id: viewer.id,
    class_id: input.classId || null,
    title: input.title.trim(),
    description: input.description?.trim() || null,
    category: input.category || null,
    file_path: input.filePath,
    file_name: input.fileName,
    mime_type: input.mimeType || null,
    size_bytes: input.sizeBytes ?? null,
  });
  if (error) return { error: "Não foi possível salvar o material." };

  revalidatePath("/materiais");
  if (input.classId) revalidatePath(`/aulas/${input.classId}`);
  return {};
}

export async function deleteMaterial(formData: FormData) {
  await requireTeacher();
  const id = String(formData.get("material_id") ?? "");
  const supabase = await createClient();

  const { data: material } = await supabase
    .from("materials")
    .select("file_path, class_id")
    .eq("id", id)
    .maybeSingle();
  if (!material) return;

  await supabase.from("materials").delete().eq("id", id);
  await supabase.storage.from("materials").remove([material.file_path]);

  revalidatePath("/materiais");
  if (material.class_id) revalidatePath(`/aulas/${material.class_id}`);
}

export type MaterialUpdate = {
  materialId: string;
  title: string;
  description: string;
  /** undefined = não muda quem pode ver; "" = todos os alunos; id = só aquela aula. */
  classId?: string;
  file?: { path: string; name: string; mimeType: string; sizeBytes: number };
};

/** Edita um material: dados, quem pode ver e, se vier, troca o arquivo. */
export async function updateMaterial(input: MaterialUpdate): Promise<{ error?: string }> {
  const viewer = await requireTeacher();
  if (!input.title.trim()) return { error: "Dê um título ao material." };
  if (input.file && !input.file.path.startsWith(`${viewer.id}/`)) return { error: "Arquivo inválido." };

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("materials")
    .select("file_path, class_id")
    .eq("id", input.materialId)
    .eq("teacher_id", viewer.id)
    .maybeSingle();
  if (!current) return { error: "Material não encontrado." };

  const changes: Record<string, unknown> = {
    title: input.title.trim(),
    description: input.description.trim() || null,
  };
  if (input.classId !== undefined) changes.class_id = input.classId || null;
  if (input.file) {
    changes.file_path = input.file.path;
    changes.file_name = input.file.name;
    changes.mime_type = input.file.mimeType || null;
    changes.size_bytes = input.file.sizeBytes;
  }

  const { error } = await supabase.from("materials").update(changes).eq("id", input.materialId);
  if (error) return { error: "Não foi possível salvar o material." };
  if (input.file && current.file_path !== input.file.path) {
    await supabase.storage.from("materials").remove([current.file_path]);
  }

  revalidatePath("/materiais");
  if (current.class_id) revalidatePath(`/aulas/${current.class_id}`);
  if (input.classId) revalidatePath(`/aulas/${input.classId}`);
  return {};
}
