import { RenderBlocks } from "@/components/blocks/render-blocks";
import type { Block, BlockType } from "@/lib/cms/blocks";
import type { RenderContext } from "@/lib/cms/render-context";

/** Blocos de leitura: cabem numa coluna de texto (~46rem). */
const READING: ReadonlySet<BlockType> = new Set<BlockType>(["rich_text", "image", "notice", "faq_list"]);

export function isReadingBlock(b: Pick<Block, "type">): boolean {
  return READING.has(b.type);
}

/**
 * Divide os blocos em: sequência inicial de leitura (vai para a coluna de
 * texto, ao lado da barra lateral) e o restante, na ordem original (faixas
 * largas: chamadas, carrosséis, listas de cards…).
 */
export function splitLeadingReading<T extends Pick<Block, "type">>(blocks: T[]): { reading: T[]; rest: T[] } {
  const idx = blocks.findIndex((b) => !isReadingBlock(b));
  return idx === -1 ? { reading: blocks, rest: [] } : { reading: blocks.slice(0, idx), rest: blocks.slice(idx) };
}

/** Agrupa blocos consecutivos em trechos de leitura e trechos largos, sem reordenar. */
export function segmentBlocks<T extends Pick<Block, "type">>(blocks: T[]): { reading: boolean; blocks: T[] }[] {
  const out: { reading: boolean; blocks: T[] }[] = [];
  for (const b of blocks) {
    const reading = isReadingBlock(b);
    const last = out.at(-1);
    if (last && last.reading === reading) last.blocks.push(b);
    else out.push({ reading, blocks: [b] });
  }
  return out;
}

/*
 * Contexto de leitura para os blocos do CMS: dentro da coluna, as seções
 * perdem o recuo/largura próprios, ficam com ritmo vertical menor e títulos à
 * esquerda; texto corrido em 18px / 1,7. Escopo limitado a [data-reading].
 * (Quando os blocos ganharem uma variante "coluna" própria, basta trocar
 * estas regras por ela.)
 */
const readingContext = [
  "[&_.max-w-5xl]:max-w-none [&_.max-w-5xl]:px-0 [&_.max-w-5xl]:py-6 sm:[&_.max-w-5xl]:py-8",
  "[&_.max-w-3xl]:max-w-none",
  "[&_h2]:mb-4 [&_h2]:text-left",
  // Cabeçalho de seção dos blocos: à esquerda, com o filete dourado alinhado ao título.
  "[&_header]:mx-0 [&_header]:mb-6 [&_header]:text-left [&_header>span]:mx-0 [&_header>span]:mt-3",
  "[&_[role=note]]:text-left",
  "[&_.text-base]:text-[1.125rem] [&_.leading-relaxed]:leading-[1.7]",
  "[&_figcaption]:text-left",
].join(" ");

/** Blocos de leitura renderizados no contexto de coluna. */
export function ReadingBlocks({ blocks, ctx, className = "" }: { blocks: Block[]; ctx: RenderContext; className?: string }) {
  if (blocks.length === 0) return null;
  return (
    <div data-reading="" className={`${readingContext} ${className}`.trim()}>
      <RenderBlocks blocks={blocks} ctx={ctx} pageHasTitle />
    </div>
  );
}

/** Corpo de página: trechos de leitura em .container-prose; faixas largas como vêm. */
export function SegmentedBlocks({ blocks, ctx }: { blocks: Block[]; ctx: RenderContext }) {
  return (
    <>
      {segmentBlocks(blocks).map((seg) =>
        seg.reading ? (
          <ReadingBlocks key={seg.blocks[0]!.id} blocks={seg.blocks} ctx={ctx} className="container-prose" />
        ) : (
          <RenderBlocks key={seg.blocks[0]!.id} blocks={seg.blocks} ctx={ctx} pageHasTitle />
        ),
      )}
    </>
  );
}
