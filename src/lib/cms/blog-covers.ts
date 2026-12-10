import "server-only";
import { pickPostCovers, type CoverTreatment, type PostCover } from "./post-cover";
import { getPublicTaxonomies, listPublished, type PublishedEntry } from "./public-data";

/** Posts publicados, do mais recente ao mais antigo (ordem da listagem do blog). */
export async function listBlogPosts(): Promise<PublishedEntry[]> {
  return (await listPublished("blog_post")).sort((a, b) => (b.firstPublishedAt ?? "").localeCompare(a.firstPublishedAt ?? ""));
}

/**
 * Capas de TODOS os posts, calculadas na ordem da listagem: a página do post
 * usa a mesma capa do card (inclusive a escolha que evita fotos repetidas
 * entre vizinhos).
 */
export async function blogCovers(posts?: PublishedEntry[]): Promise<{ posts: PublishedEntry[]; covers: Map<string, PostCover> }> {
  const [list, treatments, { categories, concerns }] = await Promise.all([
    posts ? Promise.resolve(posts) : listBlogPosts(),
    listPublished("treatment"),
    getPublicTaxonomies(),
  ]);
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const concernName = new Map(concerns.map((c) => [c.id, c.name]));
  const candidates: CoverTreatment[] = treatments.map((t) => ({
    id: t.id,
    title: t.title,
    summary: t.summary,
    mediaId: typeof t.data.mediaId === "string" ? t.data.mediaId : undefined,
    categories: (t.treatment?.categoryIds ?? []).flatMap((id) => catName.get(id) ?? []),
    concerns: (t.treatment?.concernIds ?? []).flatMap((id) => concernName.get(id) ?? []),
  }));
  return { posts: list, covers: pickPostCovers(list, candidates) };
}

/** Id da imagem da capa (null = capa gerada em CSS). */
export function coverMediaId(cover: PostCover | undefined): string | null {
  return cover && cover.kind !== "generated" ? cover.mediaId : null;
}
