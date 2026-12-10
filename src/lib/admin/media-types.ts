/** Item da biblioteca de mídia nos seletores do painel. */
export type MediaOption = {
  id: string;
  alt: string | null;
  status: string;
  width: number | null;
  height: number | null;
  /** Miniatura (pública ou assinada por pouco tempo). */
  thumbUrl?: string | null;
  createdAt?: string;
  /** Para editar o texto alternativo com concorrência otimista. */
  revision?: number;
};

export const MEDIA_ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
export const MEDIA_ACCEPTED_TYPES = MEDIA_ACCEPT.split(",");
/** Igual a MAX_UPLOAD_BYTES (src/lib/media/process.ts); o servidor revalida. */
export const MEDIA_MAX_BYTES = 10 * 1024 * 1024;

/** Validação no navegador (só para avisar cedo; o servidor confere os bytes). */
export function validateImageFile(file: { type: string; size: number }): string | null {
  if (!MEDIA_ACCEPTED_TYPES.includes(file.type)) {
    return "Formato não aceito. Use JPEG, PNG, WebP ou AVIF (SVG não é aceito).";
  }
  if (file.size <= 0) return "Arquivo vazio.";
  if (file.size > MEDIA_MAX_BYTES) return "Arquivo maior que 10 MB.";
  return null;
}

export function mediaLabel(m: Pick<MediaOption, "alt" | "width" | "height" | "status">): string {
  const size = m.width && m.height ? ` · ${m.width}×${m.height}` : "";
  const status = m.status === "published" ? "" : " · fora do site";
  return `${m.alt || "(sem texto alternativo)"}${size}${status}`;
}

/** Atualiza um item sem trocar uma miniatura existente por nenhuma. */
export function mergeMedia(old: MediaOption, incoming: MediaOption): MediaOption {
  return { ...old, ...incoming, thumbUrl: incoming.thumbUrl ?? old.thumbUrl ?? null };
}
