"use client";

import { useId, useState } from "react";
import { moveItem } from "@/lib/admin/autofill";
import type { MediaOption } from "@/lib/admin/media-types";
import { MediaDialog, Thumb } from "./media-dialog";
import { EnsureMediaLibrary, useMediaLibrary } from "./media-library";

const smallButton =
  "inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] px-3 text-sm font-semibold";

function describe(m: MediaOption | undefined) {
  if (!m) return null;
  const size = m.width && m.height ? `${m.width}×${m.height}` : null;
  return [size, m.status === "published" ? null : "fora do site"].filter(Boolean).join(" · ");
}

/**
 * Campo de UMA imagem: miniatura + "Escolher imagem"/"Trocar"/"Remover".
 * O diálogo permite buscar na biblioteca e enviar arquivos ali mesmo.
 */
type MediaFieldProps = {
  label: string;
  value: string | undefined;
  options: MediaOption[];
  onChange: (id: string | undefined) => void;
  hint?: string;
  error?: string;
  /** Imagem usada quando o campo fica vazio (ex.: SEO herda a capa). */
  inherited?: { mediaId: string | undefined; label: string; applyLabel?: string };
};

export function MediaField(props: MediaFieldProps) {
  return (
    <EnsureMediaLibrary initial={props.options}>
      <MediaFieldInner {...props} />
    </EnsureMediaLibrary>
  );
}

function MediaFieldInner(props: MediaFieldProps) {
  const library = useMediaLibrary(props.options);
  const [open, setOpen] = useState(false);
  const labelId = useId();
  const hintId = useId();
  const errorId = useId();
  const selected = props.value ? library.items.find((m) => m.id === props.value) : undefined;
  const inherited = !props.value && props.inherited?.mediaId ? library.items.find((m) => m.id === props.inherited!.mediaId) : undefined;
  const describedBy = [props.hint ? hintId : null, props.error ? errorId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div role="group" aria-labelledby={labelId} aria-describedby={describedBy} className="flex flex-col gap-1.5">
      <span id={labelId} className="text-sm font-semibold text-ink">{props.label}</span>
      {props.hint ? <p id={hintId} className="text-sm text-muted">{props.hint}</p> : null}
      <div className={`flex flex-wrap items-center gap-3 rounded-[var(--radius-control)] border bg-surface p-2 ${props.error ? "border-danger" : "border-line"}`}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`relative shrink-0 overflow-hidden rounded-lg ${inherited ? "opacity-70" : ""}`}
          aria-label={props.value ? `Trocar ${props.label.toLowerCase()}` : `Escolher ${props.label.toLowerCase()}`}
        >
          <Thumb media={selected ?? inherited} className="h-20 w-28" />
        </button>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {props.value ? (
            selected ? (
              <>
                <span className="line-clamp-2 text-sm text-ink">{selected.alt || <em className="text-gold-700">Sem texto alternativo — edite em Mídia ou ao enviar</em>}</span>
                <span className="text-xs text-muted">{describe(selected)}</span>
              </>
            ) : (
              <span className="text-sm text-danger">Imagem não encontrada na biblioteca (pode ter sido arquivada). Escolha outra.</span>
            )
          ) : inherited ? (
            <>
              <span className="text-sm text-ink">{props.inherited!.label}</span>
              <span className="line-clamp-1 text-xs text-muted">{inherited.alt}</span>
            </>
          ) : (
            <span className="text-sm text-muted">Nenhuma imagem escolhida.</span>
          )}
          <div className="flex flex-wrap gap-1">
            <button type="button" onClick={() => setOpen(true)} className={`${smallButton} border border-brand-700 bg-surface-raised text-brand-800 hover:bg-brand-50`}>
              {props.value ? "Trocar" : "Escolher imagem"}
            </button>
            {props.value ? (
              <button type="button" onClick={() => props.onChange(undefined)} className={`${smallButton} text-danger hover:bg-danger-bg`}>
                Remover <span className="sr-only">{props.label.toLowerCase()}</span>
              </button>
            ) : null}
            {inherited ? (
              <button type="button" onClick={() => props.onChange(inherited.id)} className={`${smallButton} text-brand-800 underline underline-offset-4 hover:bg-brand-50`}>
                {props.inherited!.applyLabel ?? "Fixar esta imagem"}
              </button>
            ) : null}
          </div>
        </div>
      </div>
      {props.error ? <p id={errorId} className="text-sm text-danger">{props.error}</p> : null}
      <MediaDialog
        open={open}
        onClose={() => setOpen(false)}
        title={props.label}
        mode="single"
        selected={props.value ? [props.value] : []}
        onChange={(ids) => props.onChange(ids[0])}
        fallbackOptions={props.options}
      />
    </div>
  );
}

/**
 * Campo de VÁRIAS imagens (galerias/carrosséis): miniaturas na ordem do site,
 * reordenáveis por botões (teclado) ou arrastando, com remoção individual.
 */
type GalleryProps = {
  label: string;
  value: string[];
  options: MediaOption[];
  onChange: (ids: string[]) => void;
  hint?: string;
  error?: string;
};

export function MediaGalleryField(props: GalleryProps) {
  return (
    <EnsureMediaLibrary initial={props.options}>
      <MediaGalleryInner {...props} />
    </EnsureMediaLibrary>
  );
}

function MediaGalleryInner(props: GalleryProps) {
  const library = useMediaLibrary(props.options);
  const [open, setOpen] = useState(false);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [announce, setAnnounce] = useState("");
  const labelId = useId();
  const errorId = useId();
  const byId = new Map(library.items.map((m) => [m.id, m]));
  const move = (from: number, to: number) => {
    if (to < 0 || to >= props.value.length) return;
    props.onChange(moveItem(props.value, from, to));
    setAnnounce(`Imagem movida para a posição ${to + 1} de ${props.value.length}.`);
  };

  return (
    <fieldset aria-describedby={props.error ? errorId : undefined} className="flex flex-col gap-2">
      <legend id={labelId} className="text-sm font-semibold text-ink">
        {props.label} <span className="font-normal text-muted">({props.value.length})</span>
      </legend>
      {props.hint ? <p className="text-sm text-muted">{props.hint}</p> : null}
      <p className="sr-only" aria-live="polite">{announce}</p>
      {props.value.length ? (
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {props.value.map((id, i) => {
            const m = byId.get(id);
            return (
              <li
                key={id}
                draggable
                onDragStart={(e) => {
                  setDragFrom(i);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => {
                  if (dragFrom !== null) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragFrom !== null) move(dragFrom, i);
                  setDragFrom(null);
                }}
                onDragEnd={() => setDragFrom(null)}
                className={`flex flex-col overflow-hidden rounded-[var(--radius-control)] border bg-surface-raised ${dragFrom === i ? "border-brand-700 opacity-60" : "border-line"} cursor-grab`}
              >
                <div className="relative">
                  <Thumb media={m} className="aspect-[4/3] w-full" />
                  <span className="absolute top-1 left-1 rounded-full bg-ink/75 px-2 text-xs font-semibold text-white">{i + 1}</span>
                </div>
                <span className="line-clamp-1 px-2 pt-1 text-xs text-ink" title={m?.alt ?? undefined}>
                  {m ? m.alt || "(sem texto alternativo)" : "(imagem não encontrada)"}
                </span>
                <span className="flex justify-between px-1 pb-1">
                  <span className="flex">
                    <button type="button" disabled={i === 0} onClick={() => move(i, i - 1)}
                      className="min-h-9 min-w-9 rounded text-brand-800 hover:bg-brand-50 disabled:opacity-30" aria-label={`Mover imagem ${i + 1} para antes`}>←</button>
                    <button type="button" disabled={i === props.value.length - 1} onClick={() => move(i, i + 1)}
                      className="min-h-9 min-w-9 rounded text-brand-800 hover:bg-brand-50 disabled:opacity-30" aria-label={`Mover imagem ${i + 1} para depois`}>→</button>
                  </span>
                  <button type="button" onClick={() => props.onChange(props.value.filter((v) => v !== id))}
                    className="min-h-9 min-w-9 rounded text-danger hover:bg-danger-bg" aria-label={`Remover imagem ${i + 1}`}>✕</button>
                </span>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="rounded-[var(--radius-control)] border border-dashed border-line p-4 text-sm text-muted">Nenhuma imagem escolhida.</p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setOpen(true)}
          className={`${smallButton} border border-brand-700 bg-surface-raised text-brand-800 hover:bg-brand-50`}>
          {props.value.length ? "Adicionar ou remover imagens" : "Escolher imagens"}
        </button>
        {props.value.length > 1 ? (
          <button type="button" onClick={() => props.onChange([])} className={`${smallButton} text-danger hover:bg-danger-bg`}>
            Remover todas
          </button>
        ) : null}
      </div>
      {props.error ? <p id={errorId} className="text-sm text-danger">{props.error}</p> : null}
      <MediaDialog
        open={open}
        onClose={() => setOpen(false)}
        title={props.label}
        mode="multiple"
        selected={props.value}
        onChange={props.onChange}
        fallbackOptions={props.options}
      />
    </fieldset>
  );
}
