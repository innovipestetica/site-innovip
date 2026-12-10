import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { requestNow } from "@/lib/request-time";
import { Breadcrumbs, PageIntro } from "@/components/site/page-parts";
import { PromoCard } from "@/components/site/promo-card";
import { getPublishedPromotions, loadPublicContext } from "@/lib/cms/public-data";
import { activePromotions, type RenderContext } from "@/lib/cms/render-context";
import { resolveMissing } from "@/lib/cms/resolve-missing";
import { buildMetadata } from "@/lib/seo";
import { evaluationTarget } from "@/lib/cms/settings";
import { EvaluationLink } from "@/components/site/evaluation-link";
import { pageAttrs } from "@/lib/consent/tracking-config";

export const metadata: Metadata = buildMetadata({
  title: "Promoções",
  description: "Ofertas vigentes da Innovip. Consulte as condições de cada promoção.",
  path: "/promocoes",
});

export default async function PromotionsPage() {
  const promotions = await getPublishedPromotions();
  if (promotions.length === 0) return resolveMissing("/promocoes");
  const ctx = await loadPublicContext(null);

  return (
    <main id="conteudo" className="flex-1" {...pageAttrs("promotions")}>
      <Breadcrumbs items={[{ label: "Início", href: "/" }, { label: "Promoções", href: "/promocoes" }]} />
      <PageIntro
        eyebrow="Por tempo determinado"
        title="Promoções"
        summary="Ofertas por tempo determinado. Todas incluem avaliação individual."
      />
      <div className="container-site section-tight">
        <Suspense fallback={<p className="text-muted" role="status">Carregando promoções vigentes…</p>}>
          <ActiveList ctx={ctx} />
        </Suspense>
      </div>
    </main>
  );
}

/** Vigência conferida na hora da requisição: expiradas somem mesmo sem cron. */
async function ActiveList({ ctx }: { ctx: RenderContext }) {
  const active = activePromotions(ctx.promotions, await requestNow());
  if (active.length === 0) {
    return (
      <div role="status" className="card max-w-2xl p-6 sm:p-8">
        <p className="font-semibold text-ink">No momento não há promoções vigentes.</p>
        <p className="mt-2 text-sm text-muted">
          Veja os <Link href="/tratamentos" className="font-semibold text-brand-800 underline">tratamentos</Link>
          {evaluationTarget(ctx.settings) ? (
            <>
              {" "}ou{" "}
              <EvaluationLink target={evaluationTarget(ctx.settings)} location="promotions_empty" className="font-semibold text-brand-800 underline">
                solicite uma avaliação
              </EvaluationLink>
            </>
          ) : null}
          .
        </p>
      </div>
    );
  }
  return (
    <ul className="card-grid [--card-gap:1.5rem]">
      {active.map((p) => <PromoCard key={p.entry.id} promotion={p} ctx={ctx} headingLevel="h2" />)}
    </ul>
  );
}
