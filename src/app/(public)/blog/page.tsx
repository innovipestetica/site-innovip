import Link from "next/link";
import type { Metadata } from "next";
import { ArrowChip } from "@/components/blocks/block-parts";
import { Breadcrumbs, PageIntro } from "@/components/site/page-parts";
import { PostCoverVisual } from "@/components/site/post-cover";
import { cardImage, cardItem, cardLink } from "@/components/site/treatment-grid";
import { blogCovers, coverMediaId } from "@/lib/cms/blog-covers";
import type { PublishedEntry } from "@/lib/cms/public-data";
import { loadPublicContext } from "@/lib/cms/public-data";
import type { RenderMedia } from "@/lib/cms/render-context";
import { resolveMissing } from "@/lib/cms/resolve-missing";
import { buildMetadata } from "@/lib/seo";
import { pageAttrs } from "@/lib/consent/tracking-config";

export const metadata: Metadata = buildMetadata({
  title: "Blog",
  description: "Conteúdos educativos sobre estética e cuidados, da equipe Innovip.",
  path: "/blog",
});

const dateFmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" });

export default async function BlogPage() {
  const { posts, covers } = await blogCovers();
  if (posts.length === 0) return resolveMissing("/blog");
  const mediaIds = posts.map((p) => coverMediaId(covers.get(p.id))).filter((id): id is string => !!id);
  const ctx = await loadPublicContext({ covers: mediaIds.map((mediaId) => ({ mediaId })) });

  return (
    <main id="conteudo" className="flex-1" {...pageAttrs("blog_list")}>
      <Breadcrumbs items={[{ label: "Início", href: "/" }, { label: "Blog", href: "/blog" }]} />
      <PageIntro eyebrow="Conteúdo educativo" title="Blog" summary="Conteúdos educativos sobre estética e cuidados, da equipe Innovip." />
      <div className="container-site section-tight">
        {/* Grade: o post mais recente ocupa 2 colunas (destaque); com 5 posts fecha 2 linhas no computador. */}
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {posts.map((p, i) => {
            const id = coverMediaId(covers.get(p.id));
            return <BlogCard key={p.id} post={p} media={id ? ctx.media.get(id) : undefined} featured={i === 0 && posts.length > 2} priority={i === 0} />;
          })}
        </ul>
      </div>
    </main>
  );
}

/**
 * Card de post estilo app: foto 16:10 com selo de data em vidro, título,
 * resumo e "Ler artigo" com seta circular. O link do título cobre o card
 * inteiro (cardLink) e o anel de foco aparece no card (cardItem).
 */
function BlogCard({ post: p, media, featured, priority }: { post: PublishedEntry; media?: RenderMedia; featured: boolean; priority: boolean }) {
  const sizes = featured
    ? "(min-width: 1152px) 420px, (min-width: 768px) 50vw, 100vw"
    : "(min-width: 1024px) 352px, (min-width: 640px) 50vw, 100vw";
  return (
    <li className={`${cardItem} ${featured ? "sm:col-span-2" : ""}`}>
      <article className={`flex h-full flex-col ${featured ? "md:grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-3" : ""}`}>
        <div className={`relative aspect-[16/10] overflow-hidden rounded-[calc(var(--radius-panel)-0.5rem)] bg-brand-50 ${featured ? "md:aspect-auto md:h-full md:min-h-[18rem]" : ""}`}>
          <PostCoverVisual media={media} sizes={sizes} priority={priority} imageClassName={`absolute inset-0 ${cardImage}`} />
          {p.firstPublishedAt ? (
            // brand-800 sobre o vidro claro (85% branco) ≥ 6.5:1 mesmo com foto escura atrás.
            <span className="glass absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-semibold text-brand-800 shadow-[var(--shadow-soft)]">
              <time dateTime={p.firstPublishedAt}>{dateFmt.format(new Date(p.firstPublishedAt))}</time>
            </span>
          ) : null}
        </div>
        <div className={`flex flex-1 flex-col px-2 pb-1.5 pt-4 text-left ${featured ? "md:justify-center md:px-4 md:py-4" : ""}`}>
          {featured ? <p className="eyebrow mb-2">Mais recente</p> : null}
          <h2 className={`font-display font-bold leading-snug tracking-[-0.01em] text-brand-800 ${featured ? "text-xl sm:text-2xl" : "text-lg"}`}>
            <Link href={`/blog/${p.slug}`} className={cardLink}>{p.title}</Link>
          </h2>
          {p.summary ? (
            <p className={`mt-2 text-sm leading-relaxed text-muted ${featured ? "line-clamp-3 sm:text-base" : "line-clamp-3"}`}>{p.summary}</p>
          ) : null}
          <span aria-hidden="true" className={`flex items-center justify-between gap-3 pt-4 ${featured ? "mt-auto md:mt-6" : "mt-auto"}`}>
            <span className="text-sm font-semibold text-brand-700">Ler artigo</span>
            <ArrowChip />
          </span>
        </div>
      </article>
    </li>
  );
}
