"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { removeFromBucket, uploadToBucket } from "@/lib/upload";
import { updateMaterial } from "./actions";

/** Edição de um material: título, descrição, quem pode ver e troca do arquivo. */
export function MaterialEditor({
  viewerId,
  material,
  classes,
}: {
  viewerId: string;
  material: { id: string; title: string; description: string | null; classId: string | null; fileName: string };
  /** Se vier, mostra o seletor "Quem pode ver". */
  classes?: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const file = form.get("file");
    setBusy(true);
    setError(null);
    let newPath: string | null = null;
    try {
      let fileInfo: { path: string; name: string; mimeType: string; sizeBytes: number } | undefined;
      if (file instanceof File && file.size > 0) {
        newPath = await uploadToBucket("materials", viewerId, file);
        fileInfo = { path: newPath, name: file.name, mimeType: file.type, sizeBytes: file.size };
      }
      const result = await updateMaterial({
        materialId: material.id,
        title: String(form.get("title") ?? ""),
        description: String(form.get("description") ?? ""),
        classId: classes ? String(form.get("class_id") ?? "") : undefined,
        file: fileInfo,
      });
      if (result.error) throw new Error(result.error);
      setOpen(false);
      router.refresh();
    } catch (err) {
      if (newPath) await removeFromBucket("materials", newPath);
      setError(err instanceof Error ? err.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(true)}>
        Editar
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Editar material">
      <button type="button" className="absolute inset-0 bg-black/60" aria-label="Fechar" onClick={() => setOpen(false)} />
      <form onSubmit={save} className="card relative w-full max-w-md space-y-4 p-5 text-left">
        <h2 className="font-semibold">Editar material</h2>
        <div>
          <label className="label" htmlFor={`mt-title-${material.id}`}>
            Título
          </label>
          <input id={`mt-title-${material.id}`} name="title" required maxLength={200} defaultValue={material.title} className="input" />
        </div>
        <div>
          <label className="label" htmlFor={`mt-desc-${material.id}`}>
            Descrição
          </label>
          <textarea id={`mt-desc-${material.id}`} name="description" rows={2} defaultValue={material.description ?? ""} className="input" />
        </div>
        {classes ? (
          <div>
            <label className="label" htmlFor={`mt-class-${material.id}`}>
              Quem pode ver
            </label>
            <select id={`mt-class-${material.id}`} name="class_id" defaultValue={material.classId ?? ""} className="input">
              <option value="">Todos os meus alunos</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Só a aula: {c.title}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div>
          <label className="label" htmlFor={`mt-file-${material.id}`}>
            Trocar arquivo (opcional)
          </label>
          <input
            id={`mt-file-${material.id}`}
            name="file"
            type="file"
            className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border file:border-line file:bg-surface file:px-3 file:py-2 file:text-sm file:font-medium file:text-ink"
          />
          <p className="hint">Arquivo atual: {material.fileName}</p>
        </div>
        {error ? (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Salvando…" : "Salvar"}
          </button>
        </div>
      </form>
    </div>
  );
}
