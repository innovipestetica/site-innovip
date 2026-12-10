import Link from "next/link";
import { Picture } from "@/components/blocks/render-blocks";
import type { PublishedEntry } from "@/lib/cms/public-data";
import type { RenderMedia } from "@/lib/cms/render-context";

export type HeadingLevel = "h2" | "h3";

export function TreatmentGrid({
  items,
  media,
  emptyText = "Nenhum tratamento encontrado.",
  headingLevel = "h3",
}: {
  items: PublishedEntry[];
  media: Map<string, RenderMedia>;
  emptyText?: string;
  headingLevel?: HeadingLevel;
}) {
  if (items.length === 0) return <p className="text-muted" role="status">{emptyText}</p>;
  return (
    <ul className="card-grid [--card-gap:1.5rem]">
      {items.map((t) => <TreatmentCard key={t.id} entry={t} media={media} headingLevel={headingLevel} />)}
    </ul>
  );
}

/** Classes comuns dos cards de listagem (tratamentos, promoções, blog). */
export const cardItem =
  "card card-interactive group relative flex flex-col p-3 has-[a:focus-visible]:outline-[3px] has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand-700";
/** Link do título que cobre o card inteiro (nome acessível = só o título). */
export const cardLink = "after:absolute after:inset-0 after:rounded-[var(--radius-card)] after:content-[''] focus-visible:outline-none";
export const cardImage = "h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none";

export function TreatmentCard({
  entry: t,
  media,
  headingLevel = "h3",
  dataId,
}: {
  entry: PublishedEntry;
  media: Map<string, RenderMedia>;
  headingLevel?: HeadingLevel;
  /** Marca o item para o filtro do catálogo (esconde/mostra por id). */
  dataId?: string;
}) {
  const cover = typeof t.data.mediaId === "string" ? media.get(t.data.mediaId) : undefined;
  const Heading = headingLevel;
  return (
    <li className={`blk-card ${cardItem}`} data-id={dataId}>
      {cover ? (
        <div className="card-media">
          <Picture media={cover} sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" className={cardImage} />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col px-2 pb-2 pt-4 text-left">
        <Heading className="font-display text-lg font-semibold leading-snug text-brand-800">
          <Link href={`/tratamentos/${t.slug}`} className={cardLink}>{t.title}</Link>
        </Heading>
        {t.summary ? <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{t.summary}</p> : null}
        <span aria-hidden="true" className="mt-auto pt-4 text-sm font-semibold text-brand-700 group-hover:text-brand-800">
          Saiba mais <span className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
        </span>
      </div>
    </li>
  );
}

export { normalizeSearch } from "@/lib/search";
