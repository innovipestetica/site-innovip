import { BLOCK_META, type Block } from "@/lib/cms/blocks";

/** Nome exibido do bloco (inclui as variações prontas). */
export function blockLabel(block: Block): string {
  if (block.type === "rich_text" && block.youtubeUrl !== undefined) return "Vídeo do YouTube";
  if (block.type === "cta" && block.variant === "pricing") return "Preço e condição";
  if (block.type === "cta" && block.variant === "discount") return "Oferta com desconto";
  return BLOCK_META[block.type].label;
}

type Loose = Record<string, unknown>;

function str(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

function firstRichText(body: unknown): string | null {
  if (!Array.isArray(body)) return null;
  for (const node of body as Loose[]) {
    const inlines = Array.isArray(node.children)
      ? (node.children as Loose[])
      : Array.isArray(node.items) && Array.isArray((node.items as unknown[])[0])
        ? ((node.items as unknown[][])[0] as Loose[])
        : [];
    const text = inlines.map((i) => (typeof i.text === "string" ? i.text : "")).join("").trim();
    if (text) return text;
  }
  return null;
}

/** Remove a marcação de cor das landings: "{#008d68 texto}" → "texto". */
function plain(text: string): string {
  return text.replace(/\{#[0-9a-f]{3,8}\s+([^}]*)\}/gi, "$1");
}

/**
 * Resumo do bloco RECOLHIDO: um título/primeiro texto e a primeira imagem,
 * para reconhecer o bloco sem abri-lo.
 */
export function blockSummary(block: Block): { text: string | null; mediaId: string | null; count: number | null } {
  const b = block as unknown as Loose;
  const slides = Array.isArray(b.slides) ? (b.slides as Loose[]) : [];
  const items = Array.isArray(b.items) ? (b.items as Loose[]) : [];
  const mediaIds = Array.isArray(b.mediaIds) ? (b.mediaIds as string[]) : [];
  const carousel = Array.isArray(b.carouselMediaIds) ? (b.carouselMediaIds as string[]) : [];
  const entryIds = Array.isArray(b.entryIds) ? (b.entryIds as string[]) : [];

  const text =
    str(b.heading) ??
    str(b.youtubeUrl) ??
    str(slides[0]?.title) ??
    str(b.text) ??
    str(b.caption) ??
    firstRichText(b.body) ??
    str(items[0]?.title) ??
    str(b.label);

  const mediaId =
    str(b.mediaId) ??
    str(slides[0]?.mediaId) ??
    mediaIds[0] ??
    carousel[0] ??
    str(items.find((i) => str(i.mediaId))?.mediaId) ??
    str((b.backdrop as Loose | undefined)?.mediaId) ??
    null;

  const count = slides.length || items.length || mediaIds.length || entryIds.length || null;

  return { text: text ? plain(text).slice(0, 140) : null, mediaId, count };
}
