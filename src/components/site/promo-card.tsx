import Link from "next/link";
import { Picture } from "@/components/blocks/render-blocks";
import { formatCents } from "@/lib/cms/format";
import type { RenderContext, RenderPromotion } from "@/lib/cms/render-context";
import { cardImage, cardItem, cardLink, type HeadingLevel } from "./treatment-grid";

const endFmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long", timeZone: "America/Sao_Paulo" });

/** Card de promoção das páginas do site (mesmo padrão .card dos tratamentos). */
export function PromoCard({
  promotion: p,
  ctx,
  headingLevel = "h3",
}: {
  promotion: RenderPromotion;
  ctx: RenderContext;
  headingLevel?: HeadingLevel;
}) {
  const cover = typeof p.entry.data.mediaId === "string" ? ctx.media.get(p.entry.data.mediaId) : undefined;
  const Heading = headingLevel;
  const ends = Date.parse(p.endsAt);
  return (
    <li className={cardItem}>
      {cover ? (
        <div className="card-media">
          <Picture media={cover} sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" className={cardImage} />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col px-2 pb-2 pt-4 text-left">
        {Number.isFinite(ends) ? <p className="eyebrow text-xs">Válida até {endFmt.format(ends)}</p> : null}
        <Heading className="mt-1 font-display text-lg font-semibold leading-snug text-brand-800">
          <Link href={`/promocoes/${p.entry.slug}`} className={cardLink}>{p.entry.title}</Link>
        </Heading>
        {p.entry.summary ? <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{p.entry.summary}</p> : null}
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          {p.priceCents !== null ? (
            <p className="text-xl font-bold text-ink">
              {p.originalPriceCents !== null ? (
                <s className="mr-2 text-sm font-normal text-muted"><span className="sr-only">De </span>{formatCents(p.originalPriceCents)}</s>
              ) : null}
              <span className="sr-only">Por </span>{formatCents(p.priceCents)}
            </p>
          ) : <span />}
          <span aria-hidden="true" className="text-sm font-semibold text-brand-700">Ver oferta →</span>
        </div>
        <p className="mt-2 text-xs text-muted">Consulte as condições.</p>
      </div>
    </li>
  );
}
