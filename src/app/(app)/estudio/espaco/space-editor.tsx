"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type MouseEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { removeFromBucket, uploadToBucket } from "@/lib/upload";
import {
  BLOCK_SPECS,
  BLOCK_TYPES,
  contrast,
  darkenForWhiteText,
  emptyBlock,
  FONTS,
  logoUrl,
  PALETTES,
  readableOn,
  slugError,
  toSlug,
  type BlockItem,
  type BlockType,
  type FontKey,
  type SpaceBlock,
  type SpaceCourse,
  type SpaceData,
  type SpaceTheme,
} from "@/lib/spaces";
import { SpaceView } from "@/components/space/space-view";
import { CheckIcon, CloseIcon, ExternalIcon, PlusIcon } from "@/components/icons";
import { saveSpace } from "./actions";

const MAX_LOGO = 2 * 1024 * 1024;
/** Largura em que a prévia "Computador" é desenhada antes de ser reduzida para caber na tela. */
const DESKTOP_WIDTH = 1280;
const MOBILE_WIDTH = 390;

export function SpaceEditor({
  viewerId,
  initial,
  saved: initiallySaved,
  courses,
}: {
  viewerId: string;
  initial: SpaceData;
  saved: boolean;
  courses: SpaceCourse[];
}) {
  const router = useRouter();
  const [space, setSpace] = useState<SpaceData>(initial);
  const [savedLogo, setSavedLogo] = useState<string | null>(initial.logoPath);
  const [isSaved, setIsSaved] = useState(initiallySaved);
  const [savedSlug, setSavedSlug] = useState(initiallySaved ? initial.slug : "");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [openBlock, setOpenBlock] = useState<string | null>(null);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [uploading, setUploading] = useState(false);

  // Aviso ao sair com alterações não salvas.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function update(patch: Partial<SpaceData>) {
    setSpace((s) => ({ ...s, ...patch }));
    setDirty(true);
    setMessage(null);
  }
  const setTheme = (patch: Partial<SpaceTheme>) => update({ theme: { ...space.theme, ...patch } });
  const setBlocks = (blocks: SpaceBlock[]) => update({ blocks });
  const patchBlock = (id: string, patch: Partial<SpaceBlock>) =>
    setBlocks(space.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  function moveBlock(index: number, delta: number) {
    const j = index + delta;
    if (j < 0 || j >= space.blocks.length) return;
    const next = [...space.blocks];
    [next[index], next[j]] = [next[j], next[index]];
    setBlocks(next);
  }

  function addBlock(type: BlockType) {
    const block = emptyBlock(type);
    setBlocks([...space.blocks, block]);
    setOpenBlock(block.id);
  }

  async function onLogo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)) {
      return setMessage({ tone: "error", text: "Envie o logo em PNG, SVG, JPG ou WebP." });
    }
    if (file.size > MAX_LOGO) return setMessage({ tone: "error", text: "O logo precisa ter até 2 MB." });
    setUploading(true);
    try {
      const path = await uploadToBucket("public-assets", `${viewerId}/espaco`, file);
      // Logo enviado e ainda não salvo: apaga o anterior para não sobrar arquivo.
      if (space.logoPath && space.logoPath !== savedLogo) await removeFromBucket("public-assets", space.logoPath);
      update({ logoPath: path });
    } catch (err) {
      setMessage({ tone: "error", text: err instanceof Error ? err.message : "Não foi possível enviar o logo." });
    } finally {
      setUploading(false);
    }
  }

  async function save(publish?: boolean) {
    setSaving(true);
    setMessage(null);
    const published = publish ?? space.published;
    const result = await saveSpace({ ...space, published });
    setSaving(false);
    if (result.error) return setMessage({ tone: "error", text: result.error });
    setSpace((s) => ({ ...s, published }));
    setSavedLogo(space.logoPath);
    setIsSaved(true);
    setSavedSlug(space.slug);
    setDirty(false);
    setMessage({
      tone: "ok",
      text: published ? `Alterações publicadas em ${location.host}/${space.slug}` : "Rascunho salvo. Ninguém vê até você publicar.",
    });
    router.refresh();
  }

  const slugProblem = space.slug ? slugError(space.slug) : "Escolha o endereço da sua página.";
  const buttonText = readableOn(space.theme.button);
  const buttonContrast = contrast(space.theme.button, buttonText);
  const publicUrl = savedSlug ? `/${savedSlug}` : null;

  return (
    <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
      {/* Painel de edição */}
      <div className="space-y-5 xl:max-h-[calc(100vh-7rem)] xl:overflow-y-auto xl:pr-1">
        <Panel title="Endereço e nome">
          <div>
            <label className="label" htmlFor="sp-name">
              Nome do espaço
            </label>
            <input
              id="sp-name"
              className="input"
              value={space.name}
              maxLength={80}
              onChange={(e) => update({ name: e.target.value, ...(isSaved ? {} : { slug: toSlug(e.target.value) }) })}
            />
          </div>
          <div>
            <label className="label" htmlFor="sp-slug">
              Endereço da página
            </label>
            <div className="flex items-center rounded-lg border border-line bg-surface focus-within:outline-2 focus-within:outline-accent-fg">
              <span className="pl-3 text-sm text-muted">trilhar.com.br/</span>
              <input
                id="sp-slug"
                className="h-10 min-w-0 flex-1 bg-transparent pr-3 text-sm text-ink outline-none"
                value={space.slug}
                maxLength={40}
                onChange={(e) => update({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })}
                aria-describedby="sp-slug-hint"
              />
            </div>
            <p id="sp-slug-hint" className={`hint ${slugProblem && space.slug ? "text-danger" : ""}`}>
              {slugProblem ?? "Letras minúsculas, números e hífens."}
            </p>
          </div>
        </Panel>

        <Panel title="Logo">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white">
              {space.logoPath ? (
                // eslint-disable-next-line @next/next/no-img-element -- logo do storage
                <img src={logoUrl(space.logoPath) ?? ""} alt="Logo" className="max-h-14 max-w-24 object-contain" />
              ) : (
                <span className="px-2 text-center text-xs text-neutral-500">Sem logo: mostra o nome</span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <label className={`btn btn-secondary btn-sm cursor-pointer ${uploading ? "pointer-events-none opacity-60" : ""}`}>
                {uploading ? "Enviando…" : space.logoPath ? "Trocar logo" : "Enviar logo"}
                <input type="file" accept="image/png,image/svg+xml,image/jpeg,image/webp" className="sr-only" onChange={onLogo} disabled={uploading} />
              </label>
              {space.logoPath ? (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => update({ logoPath: null })}>
                  Remover
                </button>
              ) : null}
            </div>
          </div>
          <p className="hint">PNG ou SVG com fundo transparente, até 2 MB.</p>
        </Panel>

        <Panel title="Cores">
          <ColorRow label="Principal" hint="Fundo da capa e dos destaques" value={space.theme.primary} onChange={(v) => setTheme({ primary: v })} />
          <ColorRow label="Destaque" hint="Palavras em evidência e detalhes" value={space.theme.accent} onChange={(v) => setTheme({ accent: v })} />
          <ColorRow label="Botões" hint="Botões e chamadas" value={space.theme.button} onChange={(v) => setTheme({ button: v })} />
          <div>
            <p className="mb-2 text-xs text-muted">Paletas prontas</p>
            <div className="flex flex-wrap gap-2">
              {PALETTES.map((p) => {
                const on = p.primary === space.theme.primary && p.accent === space.theme.accent && p.button === space.theme.button;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setTheme({ primary: p.primary, accent: p.accent, button: p.button })}
                    className={`flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs ${on ? "border-accent-fg" : "border-line hover:border-muted"}`}
                  >
                    <span className="flex -space-x-1">
                      {[p.primary, p.accent, p.button].map((c) => (
                        <span key={c} className="h-3 w-3 rounded-full border border-paper" style={{ background: c }} />
                      ))}
                    </span>
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
          {buttonContrast < 4.5 ? (
            <div className="rounded-lg border border-amber-700/60 bg-amber-950/40 p-3 text-xs leading-relaxed text-amber-200" role="status">
              O texto dos botões fica difícil de ler nessa cor (contraste {buttonContrast.toFixed(1).replace(".", ",")}:1).
              <button
                type="button"
                className="mt-2 block rounded-md bg-amber-200 px-2.5 py-1 font-semibold text-amber-950"
                onClick={() => setTheme({ button: darkenForWhiteText(space.theme.button) })}
              >
                Ajustar automaticamente
              </button>
            </div>
          ) : null}
        </Panel>

        <Panel title="Fonte e forma">
          <div>
            <label className="label" htmlFor="sp-font">
              Fonte dos títulos
            </label>
            <select id="sp-font" className="input" value={space.theme.font} onChange={(e) => setTheme({ font: e.target.value as FontKey })}>
              {FONTS.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="sp-radius">
              Cantos: {space.theme.radius === 0 ? "retos" : `${space.theme.radius}px`}
            </label>
            <input
              id="sp-radius"
              type="range"
              min={0}
              max={32}
              value={space.theme.radius}
              onChange={(e) => setTheme({ radius: Number(e.target.value) })}
              className="w-full accent-accent"
            />
          </div>
        </Panel>

        <Panel title="Blocos da página">
          <p className="hint -mt-1">Clique num bloco para editar o texto. Use as setas para mudar a ordem.</p>
          <ul className="space-y-2">
            {space.blocks.map((b, i) => (
              <BlockRow
                key={b.id}
                block={b}
                open={openBlock === b.id}
                first={i === 0}
                last={i === space.blocks.length - 1}
                onToggleOpen={() => setOpenBlock(openBlock === b.id ? null : b.id)}
                onMove={(d) => moveBlock(i, d)}
                onPatch={(patch) => patchBlock(b.id, patch)}
                onRemove={() => {
                  if (confirm(`Remover o bloco "${BLOCK_SPECS[b.type].label}"?`)) setBlocks(space.blocks.filter((x) => x.id !== b.id));
                }}
              />
            ))}
          </ul>
          <div>
            <label className="label" htmlFor="sp-add">
              Adicionar bloco
            </label>
            <select
              id="sp-add"
              className="input"
              value=""
              onChange={(e) => {
                if (e.target.value) addBlock(e.target.value as BlockType);
              }}
            >
              <option value="">Escolha um tipo…</option>
              {BLOCK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {BLOCK_SPECS[t].label} — {BLOCK_SPECS[t].description}
                </option>
              ))}
            </select>
          </div>
        </Panel>
      </div>

      {/* Prévia */}
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-lg border border-line bg-surface p-0.5" role="group" aria-label="Tamanho da prévia">
            {(["desktop", "mobile"] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={device === d}
                onClick={() => setDevice(d)}
                className={`rounded-md px-3 py-1.5 text-[13px] ${device === d ? "bg-line text-ink" : "text-muted hover:text-ink"}`}
              >
                {d === "desktop" ? "Computador" : "Celular"}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {publicUrl && space.published && !dirty ? (
              <a href={publicUrl} target="_blank" rel="noopener" className="btn btn-ghost btn-sm">
                Ver página <ExternalIcon size={14} />
              </a>
            ) : null}
            {space.published ? (
              <>
                <button type="button" className="btn btn-secondary btn-sm" disabled={saving} onClick={() => save(false)}>
                  Despublicar
                </button>
                <button type="button" className="btn btn-primary btn-sm" disabled={saving || !dirty || Boolean(slugProblem)} onClick={() => save(true)}>
                  {saving ? "Publicando…" : dirty ? "Publicar alterações" : "Publicado"}
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn btn-secondary btn-sm" disabled={saving || Boolean(slugProblem) || (!dirty && isSaved)} onClick={() => save(false)}>
                  {saving ? "Salvando…" : "Salvar rascunho"}
                </button>
                <button type="button" className="btn btn-primary btn-sm" disabled={saving || Boolean(slugProblem)} onClick={() => save(true)}>
                  Publicar
                </button>
              </>
            )}
          </div>
        </div>

        {message ? (
          <p
            role={message.tone === "error" ? "alert" : "status"}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
              message.tone === "error" ? "border-red-500/40 bg-red-500/10 text-danger" : "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
            }`}
          >
            {message.tone === "ok" ? <CheckIcon size={16} /> : null}
            {message.text}
          </p>
        ) : null}

        <Preview device={device} onSelectBlock={(id) => setOpenBlock(id)} address={space.slug}>
          <SpaceView space={space} courses={courses} />
        </Preview>
      </div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card space-y-4 p-4">
      <h2 className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">{title}</h2>
      {children}
    </section>
  );
}

function ColorRow({ label, hint, value, onChange }: { label: string; hint: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setText(value);
  }
  const id = `sp-color-${label}`;
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <label htmlFor={id} className="block text-sm">
          {label}
        </label>
        <span className="text-xs text-muted">{hint}</span>
      </div>
      <div className="flex items-center gap-2">
        <input
          aria-label={`${label}: código da cor`}
          className="h-8 w-[5.5rem] rounded-md border border-line bg-paper px-2 font-mono text-xs text-ink"
          value={text}
          maxLength={7}
          onChange={(e) => {
            const v = e.target.value.trim();
            setText(v);
            if (/^#[0-9a-f]{6}$/i.test(v)) onChange(v.toLowerCase());
          }}
        />
        <input
          id={id}
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-8 cursor-pointer rounded-md border border-line bg-transparent p-0"
        />
      </div>
    </div>
  );
}

function BlockRow({
  block,
  open,
  first,
  last,
  onToggleOpen,
  onMove,
  onPatch,
  onRemove,
}: {
  block: SpaceBlock;
  open: boolean;
  first: boolean;
  last: boolean;
  onToggleOpen: () => void;
  onMove: (delta: number) => void;
  onPatch: (patch: Partial<SpaceBlock>) => void;
  onRemove: () => void;
}) {
  const spec = BLOCK_SPECS[block.type];
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (open) ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [open]);

  function patchItem(index: number, patch: Partial<BlockItem>) {
    onPatch({ items: block.items.map((it, i) => (i === index ? { ...it, ...patch } : it)) });
  }

  return (
    <li ref={ref} className={`rounded-lg border bg-paper ${open ? "border-accent-fg/60" : "border-line"} ${block.on ? "" : "opacity-60"}`}>
      <div className="flex items-center gap-1 p-1.5 pl-3">
        <button type="button" className="min-w-0 flex-1 truncate py-1 text-left text-sm" onClick={onToggleOpen} aria-expanded={open}>
          {spec.label}
          {block.title && block.type !== "hero" ? <span className="text-muted"> · {block.title}</span> : null}
        </button>
        <button type="button" className="btn btn-ghost btn-sm h-7 w-7 px-0" disabled={first} onClick={() => onMove(-1)} aria-label="Subir bloco" title="Subir">
          ▲
        </button>
        <button type="button" className="btn btn-ghost btn-sm h-7 w-7 px-0" disabled={last} onClick={() => onMove(1)} aria-label="Descer bloco" title="Descer">
          ▼
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={block.on}
          aria-label={block.on ? "Ocultar bloco" : "Mostrar bloco"}
          title={block.on ? "Ocultar" : "Mostrar"}
          onClick={() => onPatch({ on: !block.on })}
          className={`relative ml-1 h-5 w-9 shrink-0 rounded-full transition-colors ${block.on ? "bg-accent" : "bg-line"}`}
        >
          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${block.on ? "left-[18px]" : "left-0.5"}`} />
        </button>
      </div>

      {open ? (
        <div className="space-y-3 border-t border-line p-3">
          {spec.fields.map((f) => (
            <div key={f.key}>
              <label className="label text-[13px]" htmlFor={`${block.id}-${f.key}`}>
                {f.label}
              </label>
              {f.multiline ? (
                <textarea
                  id={`${block.id}-${f.key}`}
                  className="input text-[13px]"
                  rows={3}
                  value={block[f.key]}
                  onChange={(e) => onPatch({ [f.key]: e.target.value })}
                />
              ) : (
                <input
                  id={`${block.id}-${f.key}`}
                  className="input h-9 text-[13px]"
                  value={block[f.key]}
                  onChange={(e) => onPatch({ [f.key]: e.target.value })}
                />
              )}
              {f.hint ? <p className="hint">{f.hint}</p> : null}
            </div>
          ))}

          {block.type === "courses" ? <p className="hint">Os cursos publicados no Estúdio aparecem aqui automaticamente.</p> : null}

          {spec.items ? (
            <div className="space-y-2">
              <p className="text-[13px] font-medium">{spec.items.label}</p>
              {block.items.map((it, i) => (
                <div key={i} className="relative space-y-2 rounded-lg border border-line p-2.5 pr-9">
                  {spec.items!.fields.map((f) =>
                    f.multiline ? (
                      <textarea
                        key={f.key}
                        aria-label={f.label}
                        placeholder={f.label}
                        className="input text-[13px]"
                        rows={2}
                        value={it[f.key]}
                        onChange={(e) => patchItem(i, { [f.key]: e.target.value })}
                      />
                    ) : (
                      <input
                        key={f.key}
                        aria-label={f.label}
                        placeholder={f.label}
                        className="input h-9 text-[13px]"
                        value={it[f.key]}
                        onChange={(e) => patchItem(i, { [f.key]: e.target.value })}
                      />
                    ),
                  )}
                  <button
                    type="button"
                    className="absolute top-2 right-2 rounded p-1 text-muted hover:bg-white/5 hover:text-ink"
                    aria-label="Remover item"
                    onClick={() => onPatch({ items: block.items.filter((_, j) => j !== i) })}
                  >
                    <CloseIcon size={14} />
                  </button>
                </div>
              ))}
              {block.items.length < spec.items.max ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm w-full border border-dashed border-line"
                  onClick={() => onPatch({ items: [...block.items, { a: "", b: "", c: "" }] })}
                >
                  <PlusIcon size={14} /> Adicionar
                </button>
              ) : null}
            </div>
          ) : null}

          <button type="button" className="text-xs text-danger hover:underline" onClick={onRemove}>
            Remover bloco
          </button>
        </div>
      ) : null}
    </li>
  );
}

/**
 * Prévia ao vivo. No modo "Computador", a página é desenhada com 1280px e reduzida para caber;
 * no "Celular", com 390px em tamanho real. Clicar num bloco abre a edição dele.
 */
function Preview({
  device,
  address,
  onSelectBlock,
  children,
}: {
  device: "desktop" | "mobile";
  address: string;
  onSelectBlock: (id: string) => void;
  children: ReactNode;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState(0);
  const width = device === "desktop" ? DESKTOP_WIDTH : MOBILE_WIDTH;

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    const measure = () => {
      const available = outer.clientWidth;
      setScale(device === "desktop" ? Math.min(1, available / DESKTOP_WIDTH) : 1);
      setHeight(inner.offsetHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(outer);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [device]);

  function onClickCapture(e: MouseEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;
    const link = target.closest("a");
    if (link) {
      // Na prévia os links não navegam (só rolam até a seção).
      e.preventDefault();
      e.stopPropagation();
      const href = link.getAttribute("href") ?? "";
      if (href.startsWith("#") && href.length > 1) {
        innerRef.current?.querySelector(href)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    const block = target.closest<HTMLElement>("[data-block]");
    if (block?.dataset.block) onSelectBlock(block.dataset.block);
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-[#1b1c23]">
      <div className="flex items-center gap-2 border-b border-line px-3 py-2 text-xs text-muted">
        <span className="flex gap-1.5">
          <i className="h-2.5 w-2.5 rounded-full bg-line" />
          <i className="h-2.5 w-2.5 rounded-full bg-line" />
          <i className="h-2.5 w-2.5 rounded-full bg-line" />
        </span>
        <span className="ml-2 flex-1 truncate rounded-md bg-paper px-3 py-1">trilhar.com.br/{address || "…"}</span>
      </div>
      <div ref={outerRef} className="h-[72vh] overflow-y-auto overflow-x-hidden">
        <div className="mx-auto" style={{ width: width * scale, height: height * scale }}>
          <div
            ref={innerRef}
            onClickCapture={onClickCapture}
            className="origin-top-left cursor-pointer"
            style={{ width, transform: scale === 1 ? undefined : `scale(${scale})` }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
