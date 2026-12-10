import type { Metadata } from "next";
import { RenderBlocks } from "@/components/blocks/render-blocks";
import { Breadcrumbs, PageOpening } from "@/components/site/page-parts";
import { getMedia, loadPublicContext, type PublishedEntry } from "@/lib/cms/public-data";
import { buildMetadata } from "@/lib/seo";
import { pageAttrs } from "@/lib/consent/tracking-config";

/**
 * Página institucional do CMS (tipo "page"): usada pelo catch-all
 * (/[...caminho]) e por rotas fixas que aceitam conteúdo do painel (/sobre).
 */
export async function cmsPageMetadata(page: PublishedEntry): Promise<Metadata> {
  const image = await getMedia(page.seo.mediaId ?? (page.data.mediaId as string | undefined));
  return buildMetadata({ title: page.title, description: page.summary, path: `/${page.slug}`, seo: page.seo, image });
}

export async function CmsPageView({ page }: { page: PublishedEntry }) {
  const ctx = await loadPublicContext({ blocks: page.blocks, data: page.data });
  return (
    <main id="conteudo" className="flex-1" {...pageAttrs("page")}>
      <Breadcrumbs items={[{ label: "Início", href: "/" }, { label: page.title, href: `/${page.slug}` }]} />
      <PageOpening firstBlockType={page.blocks[0]?.type} title={page.title} summary={page.summary} />
      <RenderBlocks blocks={page.blocks} ctx={ctx} />
    </main>
  );
}
