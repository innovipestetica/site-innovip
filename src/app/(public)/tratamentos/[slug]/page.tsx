import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { requestNow } from "@/lib/request-time";
import { RenderBlocks } from "@/components/blocks/render-blocks";
import { Breadcrumbs, ctaOnDark, ctaPrimary, ctaSecondary, IntroActions, JsonLd, PageIntro, SectionHeading } from "@/components/site/page-parts";
import { PromoCard } from "@/components/site/promo-card";
import { ReadingBlocks, splitLeadingReading } from "@/components/site/reading-blocks";
import { pickRelatedTreatments } from "@/components/site/related-treatments";
import { TreatmentGrid } from "@/components/site/treatment-grid";
import { getMedia, getPublishedEntry, listPublished, listPublishedSlugs, loadPublicContext, type PublishedEntry } from "@/lib/cms/public-data";
import { activePromotions, type RenderContext, type RenderTaxonomy } from "@/lib/cms/render-context";
import { resolveMissing } from "@/lib/cms/resolve-missing";
import { evaluationTarget, whatsappHref, type EvaluationTarget } from "@/lib/cms/settings";
import { EvaluationLink } from "@/components/site/evaluation-link";
import { absoluteUrl, buildMetadata, canonicalOrigin } from "@/lib/seo";
import { pageAttrs } from "@/lib/consent/tracking-config";

export async function generateStaticParams() {
  const slugs = await listPublishedSlugs("treatment");
  return slugs.length ? slugs.map((slug) => ({ slug })) : [{ slug: "__marcador__" }];
}

export async function generateMetadata({ params }: PageProps<"/tratamentos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = await getPublishedEntry("treatment", slug);
  if (!t) return { robots: { index: false, follow: false } };
  const image = await getMedia(t.seo.mediaId ?? (t.data.mediaId as string | undefined));
  return buildMetadata({ title: t.title, description: t.summary, path: `/tratamentos/${slug}`, seo: t.seo, image });
}

export default async function TreatmentPage({ params }: PageProps<"/tratamentos/[slug]">) {
  const { slug } = await params;
  const t = await getPublishedEntry("treatment", slug);
  if (!t) return resolveMissing(`/tratamentos/${slug}`);

  // "Outros tratamentos": mesma categoria primeiro; capas entram no mesmo contexto.
  const others = pickRelatedTreatments(t, await listPublished("treatment"), 3);
  const ctx = await loadPublicContext({
    blocks: t.blocks,
    data: t.data,
    cards: others.map((o) => ({ mediaId: o.data.mediaId })),
  });
  const cover = typeof t.data.mediaId === "string" ? ctx.media.get(t.data.mediaId) : null;
  const concerns = ctx.concerns.filter((c) => t.treatment?.concernIds.includes(c.id));
  const categories = ctx.categories.filter((c) => t.treatment?.categoryIds.includes(c.id));
  const firstCategory = categories[0];
  const hasNotice = t.blocks.some((b) => b.type === "notice");
  // Destino externo das Configurações (WhatsApp ou link); null = sem botão.
  const evaluation = evaluationTarget(ctx.settings);
  // Evita dois botões de WhatsApp quando o agendamento já é pelo WhatsApp.
  const wa = evaluation?.mode === "whatsapp" ? null : whatsappHref(ctx.settings);
  const { reading, rest } = splitLeadingReading(t.blocks);
  const businessName = ctx.settings.business_name || "Innovip";

  const notice =
    t.treatment?.requiresEvaluation && !hasNotice ? (
      <p role="note" className="rounded-[var(--radius-card)] border-l-4 border-gold-700 bg-gold-100 p-5 text-ink">
        A indicação depende de avaliação individual com profissional habilitado. Resultados variam de pessoa para pessoa.
      </p>
    ) : null;
  const facts = <TreatmentFacts categories={categories} concerns={concerns} requiresEvaluation={!!t.treatment?.requiresEvaluation} />;

  return (
    <main id="conteudo" className="flex-1" {...pageAttrs("treatment")}>
      <Breadcrumbs
        items={[
          { label: "Início", href: "/" },
          { label: "Tratamentos", href: "/tratamentos" },
          ...(firstCategory ? [{ label: firstCategory.name, href: `/tratamentos/categoria/${firstCategory.slug}` }] : []),
          { label: t.title, href: `/tratamentos/${t.slug}` },
        ]}
      />
      <PageIntro eyebrow={firstCategory?.name ?? "Tratamento"} title={t.title} summary={t.summary} media={cover}>
        <IntroActions>
          <EvaluationLink target={evaluation} className={`${ctaPrimary} btn-lg`} location="treatment_intro" showIcon />
          {wa ? <a href={wa} target="_blank" rel="noopener noreferrer" className={`${ctaSecondary} btn-lg`} data-cta="whatsapp" data-cta-location="treatment_intro">Falar no WhatsApp<span className="sr-only"> (abre em nova aba)</span></a> : null}
        </IntroActions>
      </PageIntro>

      {reading.length ? (
        <div className="container-site grid gap-10 pb-8 pt-6 lg:grid-cols-[minmax(0,46rem)_18.5rem] lg:justify-between lg:gap-14 lg:pt-10">
          <div className="min-w-0">
            <ReadingBlocks blocks={reading} ctx={ctx} />
            {notice ? <div className="mt-4">{notice}</div> : null}
          </div>
          <aside aria-label="Resumo do tratamento" className="flex flex-col gap-5 lg:pt-6">
            {facts}
            {/* Só o card de agendamento fica preso: o conjunto todo passa da altura da tela. */}
            <div className="lg:sticky lg:top-28">
              <BookingCard title={t.title} evaluation={evaluation} />
            </div>
          </aside>
        </div>
      ) : (
        <div className="container-site section-tight">
          <div className="grid max-w-3xl gap-5">
            {facts}
            {notice}
          </div>
        </div>
      )}

      <RenderBlocks blocks={rest} ctx={ctx} pageHasTitle />

      <Suspense fallback={null}>
        <RelatedPromotions treatmentId={t.id} ctx={ctx} />
      </Suspense>

      {others.length ? (
        <section aria-labelledby="outros-tratamentos" className="container-site section">
          <SectionHeading
            id="outros-tratamentos"
            eyebrow="Continue explorando"
            title="Outros tratamentos"
            action={<Link href="/tratamentos" className="inline-flex min-h-11 items-center font-semibold text-brand-800 underline-offset-4 hover:underline">Ver todos os tratamentos →</Link>}
          />
          <TreatmentGrid items={others} media={ctx.media} />
        </section>
      ) : null}

      {/* Faixa final só quando o conteúdo não tem chamada própria. */}
      {!t.blocks.some((b) => b.type === "cta") ? (
        <section className="bg-brand-800 text-white">
          <div className="container-site section-tight flex flex-col items-center gap-4 text-center">
            <h2 className="title-section max-w-3xl text-white">Quer saber se {t.title} é indicado para você?</h2>
            <p className="max-w-2xl text-white/90">Solicite uma avaliação. Nossa equipe entra em contato para combinar o horário.</p>
            <EvaluationLink target={evaluation} className={`${ctaOnDark} btn-lg mt-2`} location="treatment_footer" />
          </div>
        </section>
      ) : null}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: t.title,
          ...(t.summary ? { description: t.summary } : {}),
          url: absoluteUrl(`/tratamentos/${t.slug}`),
          ...(cover?.sources.at(-1) ? { image: cover.sources.at(-1)!.url } : {}),
          ...(categories.length ? { category: categories.map((c) => c.name) } : {}),
          provider: {
            "@type": "MedicalBusiness",
            "@id": `${canonicalOrigin()}/#clinica`,
            name: businessName,
            url: absoluteUrl("/"),
          },
          areaServed: "São Paulo",
          inLanguage: "pt-BR",
        }}
      />
    </main>
  );
}

/** Card lateral de agendamento (só no computador; no celular há a barra fixa e a faixa final). */
function BookingCard({ title, evaluation }: { title: string; evaluation: EvaluationTarget | null }) {
  if (!evaluation) return null;
  return (
    <div className="card hidden overflow-hidden lg:block">
      <div className="h-1 bg-linear-to-r from-brand-700 via-brand-500 to-gold-300" aria-hidden="true" />
      <div className="p-6">
        <p className="font-display text-lg font-bold text-brand-800">Agende sua avaliação</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Converse com a equipe e descubra se {title} é indicado para você.
        </p>
        <EvaluationLink target={evaluation} className={`${ctaPrimary} mt-5 w-full`} location="treatment_sidebar" showIcon />
      </div>
    </div>
  );
}

/** Quadro-resumo: só dados cadastrados no CMS (categorias, objetivos, avaliação). */
function TreatmentFacts({
  categories,
  concerns,
  requiresEvaluation,
}: {
  categories: RenderTaxonomy[];
  concerns: RenderTaxonomy[];
  requiresEvaluation: boolean;
}) {
  if (!categories.length && !concerns.length && !requiresEvaluation) return null;
  const chip = "inline-flex min-h-11 items-center rounded-full bg-brand-50 px-3.5 text-sm font-semibold text-brand-800 hover:bg-brand-100";
  return (
    <div className="card p-6">
      <p className="eyebrow">Em resumo</p>
      <dl className="mt-4 flex flex-col gap-5 text-sm">
        {categories.length ? (
          <div>
            <dt className="font-semibold text-ink">{categories.length > 1 ? "Categorias" : "Categoria"}</dt>
            <dd className="mt-2 flex flex-wrap gap-2">
              {categories.map((c) => <Link key={c.id} href={`/tratamentos/categoria/${c.slug}`} className={chip}>{c.name}</Link>)}
            </dd>
          </div>
        ) : null}
        {concerns.length ? (
          <div>
            <dt className="font-semibold text-ink">Indicado para</dt>
            <dd className="mt-2 flex flex-wrap gap-2">
              {concerns.map((c) => <Link key={c.id} href={`/tratamentos?objetivo=${c.slug}`} className={chip}>{c.name}</Link>)}
            </dd>
          </div>
        ) : null}
        {requiresEvaluation ? (
          <div>
            <dt className="font-semibold text-ink">Avaliação</dt>
            <dd className="mt-1 text-muted">Individual, antes de qualquer indicação.</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}

/**
 * Promoções vigentes que incluem este tratamento (calculado na requisição).
 * Uma leitura (em cache) de todas as promoções publicadas, em vez de uma por promoção.
 */
async function RelatedPromotions({ treatmentId, ctx }: { treatmentId: string; ctx: RenderContext }) {
  const [now, published] = await Promise.all([requestNow(), listPublished("promotion")]);
  const withTreatment = new Set(
    published.filter((p: PublishedEntry) => p.promotion?.treatmentIds.includes(treatmentId)).map((p) => p.id),
  );
  const related = activePromotions(ctx.promotions, now).filter((p) => withTreatment.has(p.entry.id));
  if (related.length === 0) return null;
  return (
    <section aria-labelledby="promocoes-relacionadas" className="container-site section-tight">
      <SectionHeading id="promocoes-relacionadas" eyebrow="Por tempo determinado" title="Promoções vigentes" />
      <ul className="card-grid [--card-gap:1.5rem]">
        {related.map((p) => <PromoCard key={p.entry.id} promotion={p} ctx={ctx} />)}
      </ul>
    </section>
  );
}
