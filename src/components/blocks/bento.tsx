import type { ReactNode } from "react";
import type { RenderMedia } from "@/lib/cms/render-context";
import { Picture } from "./block-parts";

export type BentoItem = {
  key: string;
  title: string;
  text?: string;
  /** Etiqueta ("Etapa 01"), já resolvida; null/undefined = sem etiqueta. */
  label?: string | null;
  media?: RenderMedia;
  /** Ícone (SVG ou imagem) para o "chip" dos cartões menores. */
  icon?: ReactNode;
};

/** Até quantos itens o bento funciona bem (acima disso: grade/carrossel). */
export const BENTO_MAX = 6;

/**
 * Grade "bento" (Server Component, sem JS): 1 cartão grande + cartões menores.
 * O cartão grande usa a foto do 1º item (texto branco sobre um véu verde
 * profundo que garante contraste ≥ 7:1 mesmo sobre foto clara); sem foto,
 * vira um cartão verde em degradê com o ícone.
 * Os menores mostram o ícone (ou uma miniatura da foto) num chip arredondado.
 * Layout por quantidade em globals.css (.bento[data-count]).
 */
export function Bento({ items, ordered = false }: { items: BentoItem[]; ordered?: boolean }) {
  const List = ordered ? "ol" : "ul";
  return (
    <List className="bento" data-count={items.length}>
      {items.map((it, i) => (i === 0 ? <BentoFeature key={it.key} item={it} /> : <BentoTile key={it.key} item={it} index={i} />))}
    </List>
  );
}

function Label({ text, onMedia = false }: { text?: string | null; onMedia?: boolean }) {
  if (!text) return null;
  return onMedia ? (
    <span className="glass-dark mb-3 inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold tracking-[0.08em] uppercase">{text}</span>
  ) : (
    <span className="blk-accent eyebrow mb-1.5 block text-xs">{text}</span>
  );
}

function BentoFeature({ item: it }: { item: BentoItem }) {
  if (it.media) {
    return (
      <li className="blk-card group relative isolate flex min-h-[19rem] flex-col justify-end overflow-hidden rounded-[var(--radius-sheet)] bg-brand-900 shadow-[var(--shadow-float)] lg:min-h-0">
        <Picture media={it.media} sizes="(min-width: 1024px) 560px, 100vw" alt=""
          className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none" />
        {/* Véu: transparente no topo, verde profundo (≥ 78% a partir do meio) atrás do texto: branco ≥ 6:1 sobre foto clara. */}
        <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(24_63_53/0)_15%,rgb(24_63_53/0.78)_45%,rgb(24_63_53/0.94)_70%,rgb(24_63_53/0.97)_100%)]" />
        <div className="on-media p-6 sm:p-8">
          <Label text={it.label} onMedia />
          <h3 className="font-display text-2xl leading-tight font-bold tracking-[-0.02em] sm:text-[1.75rem]">{it.title}</h3>
          {it.text ? <p className="mt-2 max-w-md leading-relaxed">{it.text}</p> : null}
        </div>
      </li>
    );
  }
  return (
    <li className="blk-card cta-card on-media relative isolate flex min-h-[15rem] flex-col justify-end overflow-hidden rounded-[var(--radius-sheet)] p-6 sm:p-8">
      {it.icon ? (
        <span className="mb-auto grid size-14 place-items-center rounded-2xl border border-white/25 bg-white/10 text-gold-300">{it.icon}</span>
      ) : null}
      <div className={it.icon ? "pt-8" : ""}>
        <Label text={it.label} onMedia />
        <h3 className="font-display text-2xl leading-tight font-bold tracking-[-0.02em]">{it.title}</h3>
        {it.text ? <p className="mt-2 max-w-md leading-relaxed">{it.text}</p> : null}
      </div>
    </li>
  );
}

function BentoTile({ item: it, index }: { item: BentoItem; index: number }) {
  const lead = it.icon ? (
    <span className="icon-chip blk-accent">{it.icon}</span>
  ) : it.media ? (
    <span className="block size-14 shrink-0 overflow-hidden rounded-2xl bg-brand-50 shadow-[var(--shadow-soft)] ring-1 ring-gold-300/50">
      <Picture media={it.media} sizes="56px" alt="" className="h-full w-full object-cover" />
    </span>
  ) : it.label ? null : (
    // Sem ícone, foto ou etiqueta: o número do item no chip.
    <span aria-hidden="true" className="icon-chip blk-accent font-display text-sm font-bold">{String(index + 1).padStart(2, "0")}</span>
  );
  return (
    <li className="blk-card card flex gap-4 p-5 lg:flex-col lg:p-6">
      {lead}
      <div className="min-w-0">
        <Label text={it.label} />
        <h3 className="font-display text-lg leading-snug font-bold tracking-[-0.01em] text-brand-800">{it.title}</h3>
        {it.text ? <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted">{it.text}</p> : null}
      </div>
    </li>
  );
}
