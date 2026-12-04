"use client";

import { useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { DateTimeInput } from "@/components/form-controls";
import { Badge } from "@/components/ui";
import { readVideoDuration, removeFromBucket, uploadToBucket } from "@/lib/upload";
import { setEpisodeVideo, updateEpisode } from "../actions";

export type EpisodeData = {
  id: string;
  title: string;
  description: string | null;
  release_at: string;
  is_free_preview: boolean;
  hasVideo: boolean;
  duration_sec: number | null;
};

/** Linha de aula no Estúdio, com edição dos dados e envio/troca do vídeo. */
export function EpisodeItem({
  index,
  episode,
  viewerId,
  courseId,
  scheduled,
  dateLabel,
  deleteForm,
}: {
  index: number;
  episode: EpisodeData;
  viewerId: string;
  courseId: string;
  scheduled: boolean;
  dateLabel: string;
  deleteForm: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setSaving(true);
    setError(null);
    setMessage(null);
    const result = await updateEpisode({
      episodeId: episode.id,
      title: String(form.get("title") ?? ""),
      description: String(form.get("description") ?? ""),
      releaseAt: String(form.get("release_at") ?? ""),
      isFreePreview: form.get("is_free_preview") === "on",
    });
    setSaving(false);
    if (result.error) return setError(result.error);
    setMessage("Aula salva.");
    router.refresh();
  }

  async function onVideo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("video/")) return setError("Escolha um arquivo de vídeo (MP4 de preferência).");

    setUploading(true);
    setError(null);
    setMessage(null);
    let path: string | null = null;
    try {
      const duration = await readVideoDuration(file);
      path = await uploadToBucket("course-videos", `${viewerId}/${courseId}`, file);
      const result = await setEpisodeVideo(episode.id, path, duration);
      if (result.error) throw new Error(result.error);
      setMessage("Vídeo enviado.");
      router.refresh();
    } catch (err) {
      if (path) await removeFromBucket("course-videos", path);
      setError(err instanceof Error ? err.message : "Não foi possível enviar o vídeo.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="w-6 shrink-0 text-sm text-muted">{index}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{episode.title}</p>
          <p className="text-xs text-muted">
            {dateLabel}
            {episode.duration_sec ? ` · ${Math.max(1, Math.round(episode.duration_sec / 60))} min` : ""}
          </p>
        </div>
        {!episode.hasVideo ? <Badge tone="warning">Sem vídeo</Badge> : null}
        {scheduled ? <Badge tone="warning">Agendado</Badge> : null}
        {episode.is_free_preview ? <Badge tone="accent">Prévia grátis</Badge> : null}
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Fechar" : "Editar"}
        </button>
        {deleteForm}
      </div>

      {open ? (
        <div className="mt-4 grid gap-5 rounded-lg border border-line bg-paper p-4 md:grid-cols-[1fr_240px]">
          <form onSubmit={save} className="space-y-3">
            <div>
              <label className="label" htmlFor={`ep-title-${episode.id}`}>
                Título
              </label>
              <input
                id={`ep-title-${episode.id}`}
                name="title"
                required
                maxLength={200}
                defaultValue={episode.title}
                className="input"
              />
            </div>
            <div>
              <label className="label" htmlFor={`ep-desc-${episode.id}`}>
                Descrição
              </label>
              <textarea
                id={`ep-desc-${episode.id}`}
                name="description"
                rows={2}
                defaultValue={episode.description ?? ""}
                className="input"
              />
            </div>
            <div>
              <label className="label" htmlFor={`ep-release-${episode.id}`}>
                Lançamento
              </label>
              <DateTimeInput id={`ep-release-${episode.id}`} name="release_at" defaultValue={episode.release_at} required />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="is_free_preview"
                defaultChecked={episode.is_free_preview}
                className="accent-accent-fg"
              />
              Prévia grátis (qualquer aluno pode assistir)
            </label>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? "Salvando…" : "Salvar aula"}
            </button>
          </form>

          <div className="space-y-2">
            <p className="label">Vídeo</p>
            <p className="text-sm text-muted">
              {episode.hasVideo ? "Esta aula já tem vídeo. Envie outro para substituir." : "Esta aula ainda não tem vídeo."}
            </p>
            <label className={`btn btn-secondary btn-sm cursor-pointer ${uploading ? "pointer-events-none opacity-60" : ""}`}>
              {uploading ? "Enviando vídeo…" : episode.hasVideo ? "Trocar vídeo" : "Enviar vídeo"}
              <input type="file" accept="video/*" className="sr-only" onChange={onVideo} disabled={uploading} />
            </label>
            {uploading ? <p className="hint">Vídeos grandes podem levar alguns minutos. Não feche a página.</p> : null}
            <p className="hint">MP4 funciona em todos os navegadores.</p>
          </div>

          {error ? (
            <p className="text-sm text-danger md:col-span-2" role="alert">
              {error}
            </p>
          ) : null}
          {message ? <p className="text-sm text-accent-fg md:col-span-2">{message}</p> : null}
        </div>
      ) : null}
    </li>
  );
}
