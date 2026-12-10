import { Suspense } from "react";
import type { Metadata } from "next";
import { Breadcrumbs, PageIntro } from "@/components/site/page-parts";
import { TreatmentCard } from "@/components/site/treatment-grid";
import { CatalogFilter } from "@/components/site/catalog-filter";
import type { CatalogItem } from "@/components/site/catalog-match";
import { normalizeSearch } from "@/lib/search";
import type { PublishedEntry } from "@/lib/cms/public-data";
import { getPublicTaxonomies, listPublished } from "@/lib/cms/public-data";
import { contextForCards } from "@/lib/cms/public-media";
import { resolveMissing } from "@/lib/cms/resolve-missing";
import { buildMetadata } from "@/lib/seo";
import { pageAttrs } from "@/lib/consent/tracking-config";

export const metadata: Metadata = buildMetadata({
  title: "Tratamentos",
  description: "Conheça os tratamentos faciais e corporais da Innovip. A indicação depende de avaliação individual.",
  path: "/tratamentos",
});

const LIST_ID = "catalogo-tratamentos";

export default async function TreatmentsPage({ searchParams }: PageProps<"/tratamentos">) {
  const [treatments, taxonomies] = await Promise.all([listPublished("treatment"), getPublicTaxonomies()]);
  if (treatments.length === 0) return resolveMissing("/tratamentos");
  const ctx = await contextForCards(treatments);
  const catalog = buildCatalog(treatments, taxonomies);

  return (
    <main id="conteudo" className="flex-1" {...pageAttrs("catalog")}>
      <Breadcrumbs items={[{ label: "Início", href: "/" }, { label: "Tratamentos", href: "/tratamentos" }]} />
      <PageIntro
        eyebrow="Faciais e corporais"
        title="Tratamentos"
        summary="Não sabe o nome do procedimento? Filtre pelo que você deseja tratar. A indicação final é feita na avaliação individual."
      />
      <div className="container-site section-tight">
        {/* Filtro: o estado do endereço chega por streaming. Só ids e textos vão
            para o navegador; os cards abaixo são renderizados uma única vez. */}
        <Suspense fallback={<CatalogFilter {...catalog} initial={EMPTY} listId={LIST_ID} idPrefix="inicial-" />}>
          <FilteredCatalog searchParams={searchParams} catalog={catalog} />
        </Suspense>
        <ul id={LIST_ID} className="card-grid [--card-gap:1.5rem]">
          {treatments.map((t) => <TreatmentCard key={t.id} entry={t} media={ctx.media} headingLevel="h2" dataId={t.id} />)}
        </ul>
      </div>
    </main>
  );
}

const EMPTY = { q: "", objetivo: "", categoria: "" };

function one(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v)?.slice(0, 80) ?? "";
}

type Taxonomies = Awaited<ReturnType<typeof getPublicTaxonomies>>;

/** Dados de filtro (sem os cards). Só oferece filtros que têm algum tratamento. */
function buildCatalog(treatments: PublishedEntry[], taxonomies: Taxonomies) {
  const slugs = (all: { id: string; slug: string }[], ids: string[] = []) =>
    all.filter((x) => ids.includes(x.id)).map((x) => x.slug);
  const items: CatalogItem[] = treatments.map((t) => ({
    id: t.id,
    text: normalizeSearch(`${t.title} ${t.summary ?? ""}`),
    categories: slugs(taxonomies.categories, t.treatment?.categoryIds),
    concerns: slugs(taxonomies.concerns, t.treatment?.concernIds),
  }));
  const used = (all: { slug: string; name: string }[], key: "categories" | "concerns") =>
    all.filter((x) => items.some((i) => i[key].includes(x.slug))).map(({ slug, name }) => ({ slug, name }));
  return { items, categories: used(taxonomies.categories, "categories"), concerns: used(taxonomies.concerns, "concerns") };
}

async function FilteredCatalog({
  searchParams,
  catalog,
}: {
  searchParams: PageProps<"/tratamentos">["searchParams"];
  catalog: ReturnType<typeof buildCatalog>;
}) {
  const sp = await searchParams;
  // Valores desconhecidos no endereço são ignorados.
  const objetivo = catalog.concerns.some((c) => c.slug === one(sp.objetivo)) ? one(sp.objetivo) : "";
  const categoria = catalog.categories.some((c) => c.slug === one(sp.categoria)) ? one(sp.categoria) : "";
  return <CatalogFilter {...catalog} initial={{ q: one(sp.q).slice(0, 60), objetivo, categoria }} listId={LIST_ID} />;
}
