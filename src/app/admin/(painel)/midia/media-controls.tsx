"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, buttonPrimary, buttonSecondary } from "@/components/ui/form";
import { TextInput } from "@/components/admin/editor/fields";
import { formatDateTime } from "@/components/admin/ui";
import { toast } from "@/components/admin/toast";
import { UploadDropzone } from "@/components/admin/media/upload-dropzone";
import { matchesSearch } from "@/lib/admin/autofill";
import {
  deleteMediaAction,
  publishMediaAction,
  unpublishMediaAction,
  updateAltAction,
} from "./actions";
import { confirmDialog } from "@/components/admin/dialog";

/**
 * Envio na página Mídia: o mesmo componente do diálogo "Escolher imagem"
 * (vários arquivos, arrastar e soltar, colar com Ctrl+V, progresso).
 */
export function Uploader() {
  const router = useRouter();
  return (
    <section aria-labelledby="enviar-imagem" className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-line bg-surface-raised p-5">
      <h2 id="enviar-imagem" className="text-lg font-semibold text-brand-800">Enviar imagens</h2>
      <UploadDropzone
        listenPaste
        onUploaded={(media, info) => {
          toast(
            media.status !== "published"
              ? "Esta imagem já estava na biblioteca, fora do site. Use “Voltar ao site”."
              : info.duplicate
                ? "Esta imagem já estava na biblioteca."
                : "Imagem enviada e já disponível para usar no site.",
            info.duplicate ? "info" : "success",
          );
          router.refresh();
        }}
        onUpdated={() => router.refresh()}
      />
    </section>
  );
}

/** Busca instantânea e filtro "sem texto alternativo" na biblioteca. */
export function MediaGrid({ items, initialMissingAlt }: { items: { asset: Asset; thumbUrl: string | null; usedIn: string[] }[]; initialMissingAlt?: boolean }) {
  const [query, setQuery] = useState("");
  const [missingAlt, setMissingAlt] = useState(initialMissingAlt ?? false);
  const visible = items.filter(({ asset, usedIn }) => (!missingAlt || !asset.alt) && (matchesSearch(asset.alt, query) || usedIn.some((t) => matchesSearch(t, query))));
  const withoutAlt = items.filter((i) => !i.asset.alt).length;
  return (
    <div className="flex flex-col gap-4">
      <div role="search" className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Buscar imagens
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Texto alternativo ou onde é usada"
            className="min-h-11 w-72 max-w-full rounded-[var(--radius-control)] border border-line bg-surface-raised px-3 font-normal" />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="size-5 accent-brand-700" checked={missingAlt} onChange={(e) => setMissingAlt(e.target.checked)} />
          Só sem texto alternativo ({withoutAlt})
        </label>
        <p className="ml-auto text-sm text-muted" aria-live="polite">{visible.length} de {items.length}</p>
      </div>
      {visible.length === 0 ? (
        <p className="rounded-[var(--radius-card)] border border-dashed border-line p-8 text-center text-sm text-muted">Nenhuma imagem com esse filtro.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map(({ asset, thumbUrl, usedIn }) => (
            <MediaCard key={`${asset.id}:${asset.revision}:${asset.status}`} asset={asset} thumbUrl={thumbUrl} usedIn={usedIn} />
          ))}
        </ul>
      )}
    </div>
  );
}

export type Asset = {
  id: string;
  status: "processing" | "private" | "published" | "archived";
  alt: string;
  width: number | null;
  height: number | null;
  sizeBytes: number;
  revision: number;
  createdAt: string;
};

const STATUS: Record<Asset["status"], string> = {
  processing: "Processando",
  private: "Fora do site",
  published: "No site",
  archived: "Arquivada",
};

export function MediaCard({ asset, thumbUrl, usedIn }: { asset: Asset; thumbUrl: string | null; usedIn: string[] }) {
  const router = useRouter();
  const [alt, setAlt] = useState(asset.alt);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "success" | "info"; text: string; list?: string[] } | null>(null);

  async function act(fn: () => Promise<{ ok: boolean; message?: string; problems?: string[] }>, success: string) {
    setBusy(true);
    setMessage(null);
    const res = await fn();
    setBusy(false);
    if (!res.ok) return setMessage({ tone: "error", text: res.message ?? "Falhou.", list: res.problems });
    setMessage(null);
    toast(success);
    router.refresh();
  }

  return (
    <li className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-line bg-surface-raised p-3">
      {thumbUrl ? (
        // Miniatura (URL assinada curta ou pública).
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumbUrl} alt={asset.alt || "Imagem sem texto alternativo"} width={asset.width ?? undefined} height={asset.height ?? undefined}
          loading="lazy" className="aspect-[4/3] w-full rounded-lg bg-brand-50 object-cover" />
      ) : (
        <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-brand-50 text-sm text-muted">Sem miniatura</div>
      )}
      <p className="text-xs text-muted">
        {STATUS[asset.status]} · {asset.width}×{asset.height} · {(asset.sizeBytes / 1024).toFixed(0)} KB · {formatDateTime(asset.createdAt)}
      </p>
      <p className="text-xs">
        {usedIn.length ? <>Usada em: {usedIn.join(", ")}</> : <span className="text-muted">Não usada em nenhum conteúdo.</span>}
      </p>

      {asset.status !== "archived" ? (
        <>
          <TextInput label="Texto alternativo" value={alt} maxLength={250} onChange={(v) => setAlt(v ?? "")} />
          {alt !== asset.alt ? (
            <button type="button" className={buttonSecondary} disabled={busy}
              onClick={() => act(() => updateAltAction(asset.id, alt, asset.revision), "Texto alternativo salvo.")}>
              Salvar texto alternativo
            </button>
          ) : null}

          {asset.status === "private" ? (
            <button type="button" className={buttonPrimary} disabled={busy}
              onClick={() => act(() => publishMediaAction(asset.id), "Imagem de volta ao site.")}>
              Colocar no site
            </button>
          ) : null}

          {asset.status === "published" ? (
            <button type="button" className={buttonSecondary} disabled={busy}
              onClick={async () => {
                if (!(await confirmDialog("Tirar a imagem do site? Cópias já distribuídas podem continuar em caches por algum tempo.", { confirmLabel: "Tirar do site", danger: true }))) return;
                void act(() => unpublishMediaAction(asset.id), "Imagem retirada do site.");
              }}>
              Tirar do site
            </button>
          ) : null}

          <button type="button" className="min-h-11 rounded px-3 text-sm font-semibold text-danger hover:bg-danger-bg" disabled={busy}
            onClick={async () => {
              if (!(await confirmDialog("Excluir esta imagem? Se houver registro de licença antigo, ela será arquivada (a evidência fica guardada).", { confirmLabel: "Excluir", danger: true }))) return;
              void act(() => deleteMediaAction(asset.id), "Imagem removida.");
            }}>
            Excluir
          </button>
        </>
      ) : null}

      {message ? (
        <Alert tone={message.tone}>
          {message.text}
          {message.list?.length ? <ul className="mt-1 list-disc pl-5">{message.list.map((t) => <li key={t}>{t}</li>)}</ul> : null}
        </Alert>
      ) : null}
    </li>
  );
}
