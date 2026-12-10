import Link from "next/link";
import type { Metadata } from "next";
import { Picture } from "@/components/blocks/render-blocks";
import { Breadcrumbs, PageIntro } from "@/components/site/page-parts";
import { cardImage, cardItem, cardLink } from "@/components/site/treatment-grid";
import { listPublished } from "@/lib/cms/public-data";
import { contextForCards } from "@/lib/cms/public-media";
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
  const posts = (await listPublished("blog_post")).sort((a, b) =>
    (b.firstPublishedAt ?? "").localeCompare(a.firstPublishedAt ?? ""),
  );
  if (posts.length === 0) return resolveMissing("/blog");
  const ctx = await contextForCards(posts);

  return (
    <main id="conteudo" className="flex-1" {...pageAttrs("blog_list")}>
      <Breadcrumbs items={[{ label: "Início", href: "/" }, { label: "Blog", href: "/blog" }]} />
      <PageIntro eyebrow="Conteúdo educativo" title="Blog" summary="Conteúdos educativos sobre estética e cuidados, da equipe Innovip." />
      <div className="container-site section-tight">
        <ul className="card-grid [--card-gap:1.5rem]">
          {posts.map((p) => {
            const cover = typeof p.data.mediaId === "string" ? ctx.media.get(p.data.mediaId) : undefined;
            return (
              <li key={p.id} className={cardItem}>
                <article className="flex h-full flex-col">
                  {cover ? (
                    <div className="card-media">
                      <Picture media={cover} sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" className={cardImage} />
                    </div>
                  ) : null}
                  <div className="flex flex-1 flex-col px-2 pb-2 pt-4 text-left">
                    {p.firstPublishedAt ? (
                      <p className="text-xs font-medium uppercase tracking-wider text-gold-700">
                        <time dateTime={p.firstPublishedAt}>{dateFmt.format(new Date(p.firstPublishedAt))}</time>
                      </p>
                    ) : null}
                    <h2 className="mt-1.5 font-display text-lg font-semibold leading-snug text-brand-800">
                      <Link href={`/blog/${p.slug}`} className={cardLink}>{p.title}</Link>
                    </h2>
                    {p.summary ? <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{p.summary}</p> : null}
                    <span aria-hidden="true" className="mt-auto pt-4 text-sm font-semibold text-brand-700">Ler artigo →</span>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
