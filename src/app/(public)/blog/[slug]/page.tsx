import Link from "next/link";
import type { Metadata } from "next";
import { Picture } from "@/components/blocks/render-blocks";
import { Breadcrumbs, JsonLd } from "@/components/site/page-parts";
import { SegmentedBlocks } from "@/components/site/reading-blocks";
import { getMedia, getPublishedEntry, listPublishedSlugs, loadPublicContext } from "@/lib/cms/public-data";
import { resolveMissing } from "@/lib/cms/resolve-missing";
import { absoluteUrl, buildMetadata, canonicalOrigin } from "@/lib/seo";
import { pageAttrs } from "@/lib/consent/tracking-config";
import { blogCovers, coverMediaId } from "@/lib/cms/blog-covers";
import type { PublishedEntry } from "@/lib/cms/public-data";

export async function generateStaticParams() {
  const slugs = await listPublishedSlugs("blog_post");
  return slugs.length ? slugs.map((slug) => ({ slug })) : [{ slug: "__marcador__" }];
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedEntry("blog_post", slug);
  if (!post) return { robots: { index: false, follow: false } };
  const own = post.seo.mediaId ?? (typeof post.data.mediaId === "string" ? post.data.mediaId : undefined);
  // Sem imagem própria: a mesma capa do card do blog (blocos ou tratamento relacionado).
  const image = await getMedia(own ?? (await coverFor(post)));
  return buildMetadata({ title: post.title, description: post.summary, path: `/blog/${slug}`, seo: post.seo, image, type: "article" });
}

/** Id da capa do post (a mesma escolhida na listagem do blog). */
async function coverFor(post: PublishedEntry): Promise<string | null> {
  const { covers } = await blogCovers();
  return coverMediaId(covers.get(post.id));
}

const dateFmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" });

export default async function BlogPostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = await getPublishedEntry("blog_post", slug);
  if (!post) return resolveMissing(`/blog/${slug}`);

  const ctx = await loadPublicContext({ blocks: post.blocks, data: post.data });
  // Capa: imagem do post ou, sem ela, a mesma do card (1ª imagem dos blocos ou
  // foto do tratamento relacionado, com o texto alternativo dessa mídia).
  const coverId = typeof post.data.mediaId === "string" ? post.data.mediaId : await coverFor(post);
  const cover = coverId ? ctx.media.get(coverId) ?? (await getMedia(coverId)) : null;
  const publisher = ctx.settings.business_name || "Innovip";
  // O post ainda não tem autor/profissional no CMS: a autoria é da clínica.
  const updated = post.updatedAt && post.updatedAt.slice(0, 10) !== post.firstPublishedAt?.slice(0, 10) ? post.updatedAt : null;

  return (
    <main id="conteudo" className="flex-1" {...pageAttrs("blog_post")}>
      <Breadcrumbs
        className="container-prose"
        items={[
          { label: "Início", href: "/" },
          { label: "Blog", href: "/blog" },
          { label: post.title, href: `/blog/${post.slug}` },
        ]}
      />
      <article>
        <header className="container-prose pb-2 pt-6 md:pt-10">
          <p className="eyebrow">Blog {publisher}</p>
          <h1 className="title-page mt-3">{post.title}</h1>
          {post.summary ? <p className="lead mt-4 sm:text-lg">{post.summary}</p> : null}
          {post.firstPublishedAt ? (
            <p className="mt-6 flex flex-wrap gap-x-3 gap-y-1 border-t border-line pt-4 text-sm text-muted">
              <span>
                Publicado em <time dateTime={post.firstPublishedAt}>{dateFmt.format(new Date(post.firstPublishedAt))}</time>
              </span>
              {updated ? (
                <span>
                  · Atualizado em <time dateTime={updated}>{dateFmt.format(new Date(updated))}</time>
                </span>
              ) : null}
            </p>
          ) : null}
        </header>
        {cover ? (
          <div className="mx-auto mt-6 w-full max-w-4xl px-4">
            <div className="card-media aspect-[16/9] rounded-[var(--radius-panel)] shadow-[var(--shadow-float)]">
              <Picture media={cover} sizes="(min-width: 896px) 864px, 100vw" priority className="h-full w-full object-cover" />
            </div>
          </div>
        ) : null}
        <div className="pb-6 pt-4">
          <SegmentedBlocks blocks={post.blocks} ctx={ctx} />
        </div>
        <footer className="container-prose pb-16">
          <div className="border-t border-line pt-6">
            <Link href="/blog" className="inline-flex min-h-11 items-center font-semibold text-brand-800 underline-offset-4 hover:underline">
              ← Todos os artigos
            </Link>
          </div>
        </footer>
      </article>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          ...(post.summary ? { description: post.summary } : {}),
          ...(post.firstPublishedAt ? { datePublished: post.firstPublishedAt } : {}),
          dateModified: post.updatedAt,
          mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(`/blog/${post.slug}`) },
          url: absoluteUrl(`/blog/${post.slug}`),
          ...(cover?.sources.at(-1) ? { image: cover.sources.at(-1)!.url } : {}),
          author: { "@type": "Organization", "@id": `${canonicalOrigin()}/#clinica`, name: publisher, url: absoluteUrl("/") },
          publisher: {
            "@type": "Organization",
            "@id": `${canonicalOrigin()}/#clinica`,
            name: publisher,
            url: absoluteUrl("/"),
            logo: { "@type": "ImageObject", url: absoluteUrl("/brand/innovip-logo.webp") },
          },
          inLanguage: "pt-BR",
        }}
      />
    </main>
  );
}
