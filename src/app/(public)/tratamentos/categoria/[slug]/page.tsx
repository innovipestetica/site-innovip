import Link from "next/link";
import type { Metadata } from "next";
import { Breadcrumbs, PageIntro } from "@/components/site/page-parts";
import { TreatmentGrid } from "@/components/site/treatment-grid";
import { getPublicTaxonomies, listPublished } from "@/lib/cms/public-data";
import { contextForCards } from "@/lib/cms/public-media";
import { resolveMissing } from "@/lib/cms/resolve-missing";
import { buildMetadata } from "@/lib/seo";
import { pageAttrs } from "@/lib/consent/tracking-config";

export async function generateStaticParams() {
  const { categories } = await getPublicTaxonomies();
  return categories.length ? categories.map((c) => ({ slug: c.slug })) : [{ slug: "__marcador__" }];
}

async function load(slug: string) {
  const [{ categories }, treatments] = await Promise.all([getPublicTaxonomies(), listPublished("treatment")]);
  const category = categories.find((c) => c.slug === slug);
  if (!category) return null;
  const items = treatments.filter((t) => t.treatment?.categoryIds.includes(category.id));
  return items.length ? { category, items } : null; // categoria vazia não vira página
}

export async function generateMetadata({ params }: PageProps<"/tratamentos/categoria/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) return { robots: { index: false, follow: false } };
  return buildMetadata({
    title: `Tratamentos: ${data.category.name}`,
    description: data.category.description ?? `Tratamentos da categoria ${data.category.name} na Innovip.`,
    path: `/tratamentos/categoria/${slug}`,
  });
}

export default async function CategoryPage({ params }: PageProps<"/tratamentos/categoria/[slug]">) {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) return resolveMissing(`/tratamentos/categoria/${slug}`);
  const ctx = await contextForCards(data.items);

  return (
    <main id="conteudo" className="flex-1" {...pageAttrs("category")}>
      <Breadcrumbs
        items={[
          { label: "Início", href: "/" },
          { label: "Tratamentos", href: "/tratamentos" },
          { label: data.category.name, href: `/tratamentos/categoria/${slug}` },
        ]}
      />
      <PageIntro eyebrow="Tratamentos" title={data.category.name} summary={data.category.description} />
      <div className="container-site section-tight">
        <TreatmentGrid items={data.items} media={ctx.media} headingLevel="h2" />
        <p className="mt-10 text-sm text-muted">
          A indicação depende de avaliação individual.{" "}
          <Link href="/tratamentos" className="font-semibold text-brand-800 underline underline-offset-4">Ver todos os tratamentos</Link>
        </p>
      </div>
    </main>
  );
}
