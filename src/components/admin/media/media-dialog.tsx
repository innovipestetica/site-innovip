"use client";

import { useMemo, useState } from "react";
import { Modal } from "@/components/admin/modal";
import { matchesSearch } from "@/lib/admin/autofill";
import { mediaLabel, type MediaOption } from "@/lib/admin/media-types";
import { UploadDropzone } from "./upload-dropzone";
import { useMediaLibrary } from "./media-library";

const PAGE = 60;

/**
 * Diálogo "Escolher imagem": biblioteca com miniaturas e busca + envio ali
 * mesmo. As escolhas valem na hora no campo (não há "cancelar"): o diálogo
 * só ajuda a escolher.
 *  - single: clicar numa miniatura escolhe e fecha; imagem enviada já fica
 *    escolhida (o diálogo continua aberto para revisar o texto alternativo).
 *  - multiple: clicar marca/desmarca; enviadas entram no fim da seleção.
 */
export function MediaDialog(props: {
  open: boolean;
  onClose: () => void;
  title: string;
  mode: "single" | "multiple";
  selected: string[];
  onChange: (ids: string[]) => void;
  fallbackOptions: MediaOption[];
}) {
  return (
    <Modal
      open={props.open}
      onClose={props.onClose}
      title={props.title}
      size="lg"
      description={props.mode === "multiple" ? "Clique nas imagens para marcar ou desmarcar. A ordem de escolha é a ordem no site." : "Clique numa imagem para usá-la, ou envie uma nova."}
      initialFocusSelector="input[type=search]"
      footer={
        <button type="button" onClick={props.onClose} className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] bg-brand-700 px-5 font-semibold text-white hover:bg-brand-800">
          Concluir
        </button>
      }
    >
      <DialogBody {...props} />
    </Modal>
  );
}

function DialogBody(props: Parameters<typeof MediaDialog>[0]) {
  const library = useMediaLibrary(props.fallbackOptions);
  const [query, setQuery] = useState("");
  const [onlyMissingAlt, setOnlyMissingAlt] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [status, setStatus] = useState<string>("");
  const [reloading, setReloading] = useState(false);

  const filtered = useMemo(
    () => library.items.filter((m) => matchesSearch(m.alt, query) && (!onlyMissingAlt || !m.alt)),
    [library.items, query, onlyMissingAlt],
  );
  const selected = props.selected;

  function choose(m: MediaOption) {
    if (props.mode === "single") {
      props.onChange([m.id]);
      props.onClose();
      return;
    }
    const next = selected.includes(m.id) ? selected.filter((id) => id !== m.id) : [...selected, m.id];
    props.onChange(next);
    setStatus(selected.includes(m.id) ? "Imagem desmarcada." : `Imagem marcada (${next.length} no total).`);
  }


  return (
    <div className="flex flex-col gap-5">
      <section aria-label="Enviar novas imagens">
        <UploadDropzone
          compact
          listenPaste
          multiple={props.mode === "multiple"}
          onUploaded={(media, info) => {
            library.upsert([media]);
            if (props.mode === "single") {
              props.onChange([media.id]);
              setStatus(
                media.status !== "published"
                  ? "Esta imagem já estava na biblioteca, mas está fora do site. Ela foi escolhida no campo; use “Voltar ao site” acima para que apareça."
                  : info.duplicate
                    ? "Esta imagem já estava na biblioteca e foi escolhida no campo."
                    : "Imagem enviada e escolhida no campo. Revise o texto alternativo e clique em Concluir.",
              );
            } else {
              // onUploaded é sempre a versão mais recente (seleção atualizada).
              const base = selected.includes(media.id) ? selected : [...selected, media.id];
              props.onChange(base);
              setStatus(`Imagem enviada e adicionada (${base.length} no total).`);
            }
          }}
          onUpdated={(media) => library.upsert([media])}
        />
      </section>

      <section aria-labelledby="biblioteca-titulo" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h3 id="biblioteca-titulo" className="text-base font-semibold text-ink">
            Biblioteca <span className="font-normal text-muted">({library.items.length})</span>
          </h3>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 text-xs font-semibold text-ink">
              Buscar pelo texto alternativo
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(PAGE);
                }}
                placeholder="Ex.: sala, laser, equipe"
                className="min-h-11 w-64 max-w-full rounded-[var(--radius-control)] border border-line bg-surface-raised px-3 text-sm font-normal"
              />
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" className="size-5 accent-brand-700" checked={onlyMissingAlt} onChange={(e) => setOnlyMissingAlt(e.target.checked)} />
              Só sem texto alternativo
            </label>
            <button
              type="button"
              disabled={reloading}
              onClick={async () => {
                setReloading(true);
                const error = await library.reload();
                setReloading(false);
                setStatus(error ?? "Biblioteca atualizada.");
              }}
              className="min-h-11 rounded-[var(--radius-control)] px-3 text-sm font-semibold text-brand-800 underline underline-offset-4 hover:bg-brand-50 disabled:opacity-60"
            >
              {reloading ? "Atualizando…" : "Atualizar"}
            </button>
          </div>
        </div>

        <p role="status" aria-live="polite" className="min-h-5 text-sm text-brand-800">{status}</p>

        {filtered.length === 0 ? (
          <p className="rounded-[var(--radius-control)] border border-dashed border-line p-6 text-center text-sm text-muted">
            {library.items.length === 0 ? "Nenhuma imagem na biblioteca ainda. Envie a primeira acima." : "Nenhuma imagem encontrada com essa busca."}
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {filtered.slice(0, limit).map((m) => {
              const order = selected.indexOf(m.id);
              const isSelected = order >= 0;
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => choose(m)}
                    className={`group relative flex w-full flex-col overflow-hidden rounded-[var(--radius-control)] border-2 bg-surface-raised text-left ${
                      isSelected ? "border-brand-700 ring-2 ring-brand-300" : "border-line hover:border-brand-300"
                    }`}
                  >
                    <Thumb media={m} className="aspect-[4/3] w-full" />
                    <span className="line-clamp-2 px-2 py-1.5 text-xs text-ink">
                      <span className="sr-only">{isSelected ? "Selecionada: " : ""}</span>
                      {mediaLabel(m)}
                    </span>
                    {isSelected ? (
                      <span aria-hidden="true" className="absolute top-1.5 right-1.5 flex size-7 items-center justify-center rounded-full bg-brand-700 text-xs font-bold text-white shadow">
                        {props.mode === "multiple" && order >= 0 ? order + 1 : "✓"}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {filtered.length > limit ? (
          <button type="button" onClick={() => setLimit((l) => l + PAGE)}
            className="min-h-11 self-center rounded-[var(--radius-control)] border border-line px-4 text-sm font-semibold hover:bg-brand-50">
            Mostrar mais ({filtered.length - limit} restantes)
          </button>
        ) : null}
      </section>
    </div>
  );
}

/** Miniatura da biblioteca (ou um quadro neutro quando não há). */
export function Thumb({ media, className = "" }: { media: MediaOption | undefined; className?: string }) {
  if (media?.thumbUrl) {
    return (
      // URL pública do Storage ou assinada curta; miniatura sem otimização do Next.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={media.thumbUrl} alt="" loading="lazy" decoding="async" className={`bg-brand-50 object-cover ${className}`} />
    );
  }
  return (
    <span aria-hidden="true" className={`flex items-center justify-center bg-brand-50 text-brand-700 ${className}`}>
      <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="9" cy="10" r="1.6" />
        <path d="m21 16-5-5-8 8" />
      </svg>
    </span>
  );
}
