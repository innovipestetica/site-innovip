"use client";

import { useEffect, useId, useRef, useState } from "react";
import { publishMediaAction, updateAltAction } from "@/app/admin/(painel)/midia/actions";
import { altFromFilename } from "@/lib/admin/autofill";
import { MEDIA_ACCEPT, validateImageFile, type MediaOption } from "@/lib/admin/media-types";
import { imageFilesFrom, STAGE_LABEL, uploadImage, type UploadStage } from "@/lib/admin/upload-client";

type Item = {
  key: number;
  name: string;
  preview: string;
  stage: UploadStage | "waiting" | "done" | "error";
  progress: number;
  alt: string;
  altSuggested: boolean;
  error?: string;
  media?: MediaOption;
  duplicate?: boolean;
  savingAlt?: boolean;
  publishing?: boolean;
};

let nextKey = 1;

/**
 * Área de envio: arrastar e soltar, clicar para escolher (vários arquivos) ou
 * colar (Ctrl+V). Cada arquivo mostra progresso real e um texto alternativo
 * editável (sugerido a partir do nome do arquivo). Usada na página Mídia e
 * no diálogo "Escolher imagem" dos campos.
 */
export function UploadDropzone(props: {
  /** Chamado quando cada imagem fica pronta (para selecionar no campo). */
  onUploaded: (media: MediaOption, info: { duplicate: boolean }) => void;
  /** Texto alternativo alterado depois do envio. */
  onUpdated?: (media: MediaOption) => void;
  multiple?: boolean;
  /** Ouve Ctrl+V na página inteira enquanto montada. */
  listenPaste?: boolean;
  compact?: boolean;
}) {
  const inputId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [dragging, setDragging] = useState(false);
  const altRef = useRef(new Map<number, string>());
  const itemsRef = useRef<Item[]>([]);
  const callbacks = useRef(props);

  useEffect(() => {
    callbacks.current = props;
  });
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Libera as prévias locais (blob:) ao sair.
  useEffect(
    () => () => {
      for (const it of itemsRef.current) URL.revokeObjectURL(it.preview);
    },
    [],
  );

  const patch = (key: number, p: Partial<Item>) => setItems((list) => list.map((it) => (it.key === key ? { ...it, ...p } : it)));

  async function addFiles(files: File[]) {
    if (!files.length) return;
    const chosen = props.multiple === false ? files.slice(0, 1) : files;
    const added: Item[] = chosen.map((file) => {
      const suggestion = altFromFilename(file.name);
      const key = nextKey++;
      altRef.current.set(key, suggestion);
      return {
        key,
        name: file.name || "imagem colada",
        preview: URL.createObjectURL(file),
        stage: "waiting",
        progress: 0,
        alt: suggestion,
        altSuggested: !!suggestion,
      };
    });
    setItems((list) => [...added, ...list]);

    // Envia em sequência (uma conexão por vez: mais estável no celular).
    for (const [i, file] of chosen.entries()) {
      const key = added[i]!.key;
      const invalid = validateImageFile(file);
      if (invalid) {
        patch(key, { stage: "error", error: invalid });
        continue;
      }
      const res = await uploadImage(file, {
        getAlt: () => altRef.current.get(key) ?? "",
        onStage: (stage) => patch(key, { stage }),
        onProgress: (progress) => patch(key, { progress }),
      });
      if (!res.ok) {
        patch(key, { stage: "error", error: res.message });
        continue;
      }
      const media = res.data.media;
      patch(key, { stage: "done", media, duplicate: res.data.duplicate, alt: res.data.duplicate ? media.alt ?? "" : altRef.current.get(key) ?? "" });
      if (res.data.duplicate) altRef.current.set(key, media.alt ?? "");
      callbacks.current.onUploaded(media, { duplicate: res.data.duplicate });
    }
  }

  // Ctrl+V com imagem copiada (print, imagem do navegador…).
  const listenPaste = props.listenPaste ?? false;
  const addFilesRef = useRef(addFiles);
  useEffect(() => {
    addFilesRef.current = addFiles;
  });
  useEffect(() => {
    if (!listenPaste) return;
    const onPaste = (e: ClipboardEvent) => {
      const files = imageFilesFrom(e.clipboardData?.items);
      if (!files.length) return;
      e.preventDefault();
      void addFilesRef.current(files);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [listenPaste]);

  async function saveAlt(item: Item) {
    if (!item.media) return;
    patch(item.key, { savingAlt: true });
    const res = await updateAltAction(item.media.id, item.alt, item.media.revision ?? 1);
    if (!res.ok) {
      patch(item.key, { savingAlt: false, error: res.message });
      return;
    }
    const media = { ...item.media, alt: item.alt.trim() || null, revision: res.data.revision };
    patch(item.key, { savingAlt: false, media, error: undefined });
    callbacks.current.onUpdated?.(media);
  }

  async function backToSite(item: Item) {
    if (!item.media) return;
    patch(item.key, { publishing: true });
    const res = await publishMediaAction(item.media.id);
    if (!res.ok) {
      patch(item.key, { publishing: false, error: res.message });
      return;
    }
    const media = { ...item.media, status: "published" };
    patch(item.key, { publishing: false, media, error: undefined });
    callbacks.current.onUpdated?.(media);
  }

  const active = items.filter((i) => i.stage !== "done" && i.stage !== "error").length;
  const doneCount = items.filter((i) => i.stage === "done").length;

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void addFiles(imageFilesFrom(e.dataTransfer.files));
        }}
        className={`flex flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border-2 border-dashed text-center transition-colors ${
          props.compact ? "px-4 py-5" : "px-6 py-10"
        } ${dragging ? "border-brand-700 bg-brand-50" : "border-line bg-surface hover:border-brand-300"}`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-8 text-brand-700" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 16V4m0 0-4 4m4-4 4 4" />
          <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
        </svg>
        <p className="text-sm text-ink">
          <strong>Arraste {props.multiple === false ? "a imagem" : "imagens"} para cá</strong>, cole com <kbd className="rounded border border-line bg-surface-raised px-1 text-xs">Ctrl</kbd>+<kbd className="rounded border border-line bg-surface-raised px-1 text-xs">V</kbd> ou
        </p>
        <label htmlFor={inputId} className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[var(--radius-control)] border border-brand-700 bg-surface-raised px-5 text-sm font-semibold text-brand-800 hover:bg-brand-50 focus-within:outline-2 focus-within:outline-brand-700">
          Escolher {props.multiple === false ? "arquivo" : "arquivos"} no computador
          <input
            id={inputId}
            ref={inputRef}
            type="file"
            accept={MEDIA_ACCEPT}
            multiple={props.multiple !== false}
            aria-describedby={hintId}
            className="sr-only"
            onChange={(e) => {
              void addFiles(imageFilesFrom(e.target.files));
              e.target.value = "";
            }}
          />
        </label>
        <p id={hintId} className="text-xs text-muted">JPEG, PNG, WebP ou AVIF, até 10 MB cada. Só imagens próprias, licenciadas ou com autorização. Os metadados (como localização) são removidos.</p>
      </div>

      <p className="sr-only" aria-live="polite">
        {items.length ? (active ? `Enviando ${active} imagem(ns)…` : `${doneCount} imagem(ns) enviada(s).`) : ""}
      </p>

      {items.length ? (
        <ul className="flex flex-col gap-2" aria-label="Envios">
          {items.map((item) => (
            <li key={item.key} className="flex gap-3 rounded-[var(--radius-control)] border border-line bg-surface-raised p-2">
              {/* Prévia local (blob:), antes mesmo do envio terminar. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.preview} alt="" className="size-16 shrink-0 rounded-lg bg-brand-50 object-cover" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="truncate font-semibold text-ink" title={item.name}>{item.name}</span>
                  <UploadStatus item={item} />
                </div>
                {item.stage === "uploading" ? (
                  <progress max={100} value={item.progress} className="h-1.5 w-full accent-brand-700" aria-label={`Progresso do envio de ${item.name}`}>
                    {item.progress}%
                  </progress>
                ) : null}
                {item.stage !== "error" ? (
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="flex min-w-0 flex-1 flex-col gap-0.5 text-xs font-semibold text-ink">
                      Texto alternativo{item.altSuggested && item.alt ? <span className="font-normal text-muted"> (sugerido pelo nome do arquivo — revise)</span> : null}
                      <input
                        value={item.alt}
                        maxLength={250}
                        placeholder="Descreva a imagem. Ex.: Sala de atendimento com maca"
                        onChange={(e) => {
                          altRef.current.set(item.key, e.target.value);
                          patch(item.key, { alt: e.target.value, altSuggested: false });
                        }}
                        className="min-h-10 w-full rounded-[var(--radius-control)] border border-line bg-surface-raised px-2 text-sm font-normal"
                      />
                    </label>
                    {item.media && (item.media.alt ?? "") !== item.alt.trim() ? (
                      <button type="button" disabled={item.savingAlt} onClick={() => void saveAlt(item)}
                        className="min-h-10 rounded-[var(--radius-control)] border border-brand-700 px-3 text-xs font-semibold text-brand-800 hover:bg-brand-50 disabled:opacity-60">
                        {item.savingAlt ? "Salvando…" : "Salvar texto"}
                      </button>
                    ) : null}
                  </div>
                ) : null}
                {item.media && item.media.status !== "published" ? (
                  <div className="flex flex-wrap items-center gap-2 rounded-[var(--radius-control)] bg-gold-100 px-2 py-1 text-xs text-gold-700" role="status">
                    <span>Esta imagem já estava na biblioteca, mas está <strong>fora do site</strong>: não aparece no site até voltar.</span>
                    <button type="button" disabled={item.publishing} onClick={() => void backToSite(item)}
                      className="min-h-9 rounded-[var(--radius-control)] border border-gold-700 px-2 font-semibold hover:bg-gold-300/40 disabled:opacity-60">
                      {item.publishing ? "Voltando…" : "Voltar ao site"}
                    </button>
                  </div>
                ) : null}
                {item.error ? <p className="text-xs text-danger" role="alert">{item.error}</p> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function UploadStatus({ item }: { item: Item }) {
  if (item.stage === "done") {
    return <span className="rounded-full bg-success-bg px-2 py-0.5 font-semibold text-success">{item.duplicate ? "Já estava na biblioteca" : "Enviada"}</span>;
  }
  if (item.stage === "error") return <span className="rounded-full bg-danger-bg px-2 py-0.5 font-semibold text-danger">Não enviada</span>;
  if (item.stage === "waiting") return <span className="text-muted">Na fila…</span>;
  return <span className="text-muted">{item.stage === "uploading" ? `${STAGE_LABEL.uploading} ${item.progress}%` : STAGE_LABEL[item.stage]}</span>;
}
