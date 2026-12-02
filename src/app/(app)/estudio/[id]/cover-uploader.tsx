"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { removeFromBucket, uploadToBucket } from "@/lib/upload";
import { setCourseCover } from "../actions";

const MAX_BYTES = 5 * 1024 * 1024;

export function CoverUploader({
  viewerId,
  courseId,
  coverUrl,
  hasCustomCover,
}: {
  viewerId: string;
  courseId: string;
  coverUrl: string;
  hasCustomCover: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Escolha uma imagem (JPG, PNG ou WebP).");
    if (file.size > MAX_BYTES) return setError("A imagem precisa ter até 5 MB.");

    setBusy(true);
    setError(null);
    let path: string | null = null;
    try {
      path = await uploadToBucket("public-assets", `${viewerId}/capas`, file);
      const result = await setCourseCover(courseId, path);
      if (result.error) throw new Error(result.error);
      router.refresh();
    } catch (err) {
      if (path) await removeFromBucket("public-assets", path);
      setError(err instanceof Error ? err.message : "Não foi possível enviar a capa.");
    } finally {
      setBusy(false);
    }
  }

  async function removeCover() {
    setBusy(true);
    const result = await setCourseCover(courseId, null);
    setBusy(false);
    if (result.error) setError(result.error);
    else router.refresh();
  }

  return (
    <div className="space-y-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- imagem do storage do Supabase */}
      <img src={coverUrl} alt="Capa do curso" className="aspect-video w-full rounded-lg object-cover" />
      {!hasCustomCover ? <p className="hint">Usando a foto padrão da área. Envie uma capa própria (formato 16:9).</p> : null}
      <div className="flex flex-wrap gap-2">
        <label className={`btn btn-secondary btn-sm cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
          {busy ? "Enviando…" : hasCustomCover ? "Trocar capa" : "Enviar capa"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onFile} disabled={busy} />
        </label>
        {hasCustomCover ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={removeCover} disabled={busy}>
            Usar foto padrão
          </button>
        ) : null}
      </div>
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
