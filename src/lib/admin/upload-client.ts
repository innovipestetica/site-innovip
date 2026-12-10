"use client";

import { createUploadAction, processUploadAction, type UploadedMedia } from "@/app/admin/(painel)/midia/actions";
import { validateImageFile } from "./media-types";

/**
 * Envio de imagem no navegador, o MESMO fluxo da página Mídia:
 * 1) Server Action cria URL assinada (admin + MFA, tipo e tamanho validados);
 * 2) PUT direto no bucket PRIVADO com progresso real (XHR);
 * 3) Server Action processa (assinatura real dos bytes, sem EXIF/GPS,
 *    variantes WebP) e publica as cópias otimizadas.
 */

export type UploadStage = "validating" | "preparing" | "uploading" | "processing";

export const STAGE_LABEL: Record<UploadStage, string> = {
  validating: "Conferindo arquivo…",
  preparing: "Preparando envio…",
  uploading: "Enviando…",
  processing: "Processando (removendo metadados e gerando versões)…",
};

export type UploadOutcome =
  | { ok: true; data: UploadedMedia }
  | { ok: false; message: string };

/** PUT direto no Storage (URL assinada) com progresso real via XHR. */
function uploadWithProgress(url: string, file: Blob, onProgress: (pct: number) => void, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("content-type", file.type);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`HTTP ${xhr.status}`)));
    xhr.onerror = () => reject(new Error("rede"));
    xhr.onabort = () => reject(new DOMException("cancelado", "AbortError"));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(file);
  });
}

export async function uploadImage(
  file: File,
  opts: {
    /** Lido só no fim, para valer o texto digitado durante o envio. */
    getAlt: () => string;
    onStage: (stage: UploadStage) => void;
    onProgress: (pct: number) => void;
    signal?: AbortSignal;
  },
): Promise<UploadOutcome> {
  opts.onStage("validating");
  const invalid = validateImageFile(file);
  if (invalid) return { ok: false, message: invalid };

  opts.onStage("preparing");
  const start = await createUploadAction({ mime: file.type, size: file.size });
  if (!start.ok) return { ok: false, message: start.message };

  try {
    opts.onStage("uploading");
    opts.onProgress(0);
    await uploadWithProgress(start.data.signedUrl, file, opts.onProgress, opts.signal);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return { ok: false, message: "Envio cancelado." };
    return { ok: false, message: "Falha no envio. Verifique a conexão e tente de novo." };
  }

  opts.onStage("processing");
  const done = await processUploadAction({ path: start.data.path, alt: opts.getAlt().trim() });
  if (!done.ok) return { ok: false, message: done.message };
  return { ok: true, data: done.data };
}

/** Imagens coladas (Ctrl+V) ou arrastadas: só arquivos de imagem. */
export function imageFilesFrom(list: FileList | DataTransferItemList | null | undefined): File[] {
  if (!list) return [];
  const files: File[] = [];
  for (const item of Array.from(list as ArrayLike<File | DataTransferItem>)) {
    const file = item instanceof File ? item : item.kind === "file" ? item.getAsFile() : null;
    if (file && file.type.startsWith("image/")) files.push(file);
  }
  return files;
}
