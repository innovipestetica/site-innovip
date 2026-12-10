import { formatAddress } from "@/lib/cms/format";
import { Fragment, Suspense, type ReactNode } from "react";
import Link from "next/link";
import { requestNow } from "@/lib/request-time";
import { stepLabelText, type Block } from "@/lib/cms/blocks";
import { blockStyleAttrs } from "@/lib/cms/block-style";
import { publicPath } from "@/lib/cms/content-types";
import { formatCents } from "@/lib/cms/format";
import { activePromotions, type RenderContext, type RenderEntry, type RenderMedia } from "@/lib/cms/render-context";
import { evaluationTarget, phoneHref, whatsappHref } from "@/lib/cms/settings";
import { EvaluationLink } from "@/components/site/evaluation-link";
import { jsonLdString } from "@/lib/seo";
import { RichText } from "./rich-text";
import { BannerCarousel } from "./banner-carousel";
import { Bento, BENTO_MAX } from "./bento";
import { ArrowChip, CtaButton, ImageLink, Picture, PreviewNote } from "./block-parts";
import { CardCarousel } from "./card-carousel";
import { CareFlow, TIMELINE_MAX } from "./care-flow";
import { FeatureIconSvg } from "./flow-icons";
import { HeroSection } from "./hero";
import { AppSectionHeading, SectionHeading } from "./section-heading";
import { YoutubeVideo } from "./youtube-video";

export { Picture } from "./block-parts";

/**
 * Renderização dos blocos (Server Components; JS no cliente só nos carrosséis
 * e no vídeo). Base visual comum de globals.css: .section, .container-site,
 * .title-section, .eyebrow, .card, .card-media, .btn.
 * Seções sem conteúdo aprovado ficam ocultas no modo público.
 */

/**
 * Ritmo vertical: seções "lisas" (sem fundo próprio) seguidas não somam os dois
 * espaçamentos — a de baixo perde o respiro de cima (marcador .blk-flow).
 * Seções com fundo (destaque, faixa de chamada, preço, cor ou imagem do
 * painel) mantêm o respiro completo.
 */
const flow = "blk-flow [.blk-flow+&]:pt-0";
const section = `section container-site ${flow}`;
/** Tipos que renderizam uma seção sem fundo próprio. */
const PLAIN_BLOCKS = new Set<Block["type"]>([
  "rich_text", "image", "notice", "faq_list",
  "treatment_list", "team_list", "testimonial_list", "category_list", "concern_list", "promotion_list", "gallery", "contact",
]);

/**
 * Faixa de fundo (ritmo "app": marfim → branco → verde-claro…). Diferenciais
 * e etapas ganham faixa própria; as bordas do degradê se fundem ao marfim.
 * Cor escolhida no painel substitui o degradê (globals.css).
 */
function Band({ tone, labelledBy, children }: { tone: "white" | "mint"; labelledBy?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={labelledBy} className={tone === "white" ? "band-white" : "band-mint"}>
      <div className="section container-site">{children}</div>
    </section>
  );
}

/** Quantos itens as listas longas mostram de início (se o bloco não tiver `limit`). */
const LIST_LIMIT = 6;

const OBJECT_POSITION = {
  center: "object-center",
  top: "object-top",
  bottom: "object-bottom",
  left: "object-left",
  right: "object-right",
} as const;

function Heading({ text, id }: { text?: string; id?: string }) {
  return <SectionHeading text={text} id={id} />;
}

function resolveEntries(ids: string[], ctx: RenderContext): RenderEntry[] {
  return ids.map((id) => ctx.entries.get(id)).filter((e): e is RenderEntry => !!e && (e.published || ctx.mode === "preview"));
}

/** Imagem de cartão: proporção fixa 4:3 (.card-media); `zoom`: leve zoom no hover (só cartões clicáveis). */
function CardMedia({ media, sizes, className = "", zoom = false, badge }: { media: RenderMedia; sizes: string; className?: string; zoom?: boolean; badge?: string }) {
  const hover = zoom ? "transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none" : "";
  const img = (
    <div className="card-media">
      <Picture media={media} sizes={sizes} className={`${hover} ${className}`.trim()} />
    </div>
  );
  if (!badge) return img;
  // Selo da categoria em vidro escuro sobre a foto (branco ≥ 4.7:1 mesmo sobre foto clara).
  return (
    <div className="relative">
      {img}
      <span className="glass-dark absolute top-3 left-3 max-w-[calc(100%-1.5rem)] truncate rounded-full px-3 py-1 text-xs font-semibold">{badge}</span>
    </div>
  );
}

const CARD_SIZES = "(min-width: 1024px) 352px, (min-width: 640px) 50vw, 85vw";

/**
 * Cartão com imagem (tratamento, promoção, profissional): mesma marcação em
 * todos. Só os clicáveis ganham .card-interactive (hover de elevação); o link
 * cobre o cartão inteiro e recebe o anel de foco.
 */
function MediaCard({ href, media, mediaClassName, badge, className = "", children }: {
  href?: string | null;
  media?: RenderMedia;
  mediaClassName?: string;
  /** Selo sobre a foto (ex.: categoria do tratamento). */
  badge?: string;
  className?: string;
  children: ReactNode;
}) {
  const inner = (
    <>
      {media ? <CardMedia media={media} sizes={CARD_SIZES} className={mediaClassName} zoom={!!href} badge={badge} /> : null}
      <div className="flex flex-1 flex-col px-2 pt-4 pb-1.5">{children}</div>
    </>
  );
  return (
    <li className={`blk-card card ${href ? "card-interactive " : ""}group flex flex-col p-2.5 text-left ${className}`.trim()}>
      {href ? (
        <Link href={href} className="-m-2.5 flex flex-1 flex-col rounded-[var(--radius-panel)] p-2.5 focus-visible:outline-offset-2">{inner}</Link>
      ) : inner}
    </li>
  );
}

function CardTitle({ children }: { children: ReactNode }) {
  return <h3 className="font-display text-lg leading-snug font-bold tracking-[-0.01em] text-brand-800">{children}</h3>;
}

/** Rodapé do cartão clicável: "Saiba mais" + seta circular. */
function MoreLink() {
  return (
    <span className="mt-auto flex items-center justify-between gap-3 pt-4">
      <span className="blk-accent text-sm font-semibold text-brand-700">Saiba mais</span>
      <ArrowChip />
    </span>
  );
}

/** 1ª categoria publicada do tratamento (para o selo do cartão). */
function entryCategory(entry: RenderEntry, ctx: RenderContext): string | undefined {
  if (!entry.categoryIds?.length) return undefined;
  return ctx.categories.find((c) => entry.categoryIds!.includes(c.id))?.name;
}

export function EntryCard({ entry, ctx, className }: { entry: RenderEntry; ctx: RenderContext; className?: string }) {
  const href = publicPath(entry.type, entry.slug);
  const cover = typeof entry.data.mediaId === "string" ? ctx.media.get(entry.data.mediaId) : undefined;
  return (
    <MediaCard href={href} media={cover} badge={entryCategory(entry, ctx)} className={className}>
      <CardTitle>{entry.title}</CardTitle>
      {entry.summary ? <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">{entry.summary}</p> : null}
      {!entry.published ? <p className="mt-1 text-xs font-semibold text-gold-700">não publicado</p> : null}
      {href ? <MoreLink /> : null}
    </MediaCard>
  );
}

/**
 * Grade com no máximo `limit` itens. O excedente vai num <details> "ver mais"
 * (funciona sem JavaScript).
 */
function LimitedGrid({ items, limit, moreLabel }: { items: ReactNode[]; limit: number; moreLabel?: string }) {
  const first = items.slice(0, limit);
  const rest = items.slice(limit);
  return (
    <>
      <ul className="card-grid [--card-gap:1.5rem]">{first}</ul>
      {rest.length ? (
        <details className="group/more mt-6">
          <summary className="btn btn-secondary mx-auto w-fit cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <span className="group-open/more:hidden">{moreLabel ?? "Ver mais"} ({rest.length})</span>
            <span className="hidden group-open/more:inline">Mostrar menos</span>
          </summary>
          <ul className="card-grid mt-6 [--card-gap:1.5rem]">{rest}</ul>
        </details>
      ) : null}
    </>
  );
}

/** Limite configurado no bloco (se o tipo tiver `limit`), senão LIST_LIMIT. */
function blockLimit(b: Block): number {
  const limit = (b as { limit?: unknown }).limit;
  return typeof limit === "number" && limit >= 1 ? limit : LIST_LIMIT;
}

/** "Ver todos": a categoria, se o bloco filtrar uma (`categoryId`), senão o catálogo. */
function treatmentsHref(b: Block, ctx: RenderContext): { href: string; label: string } {
  const categoryId = (b as { categoryId?: unknown }).categoryId;
  const category = typeof categoryId === "string" ? ctx.categories.find((c) => c.id === categoryId) : undefined;
  return category
    ? { href: `/tratamentos/categoria/${category.slug}`, label: `Ver todos em ${category.name}` }
    : { href: "/tratamentos", label: "Ver todos os tratamentos" };
}

/**
 * `pageHasTitle`: a página já tem o título principal (h1) acima dos blocos
 * (tratamento, promoção, post). Aí um Destaque no início usa h2, para não
 * haver dois h1.
 */
export function RenderBlocks({ blocks, ctx, pageHasTitle = false }: { blocks: Block[]; ctx: RenderContext; pageHasTitle?: boolean }) {
  return (
    <>
      {blocks.map((block, idx) => {
        const content = <RenderBlock block={block} ctx={ctx} first={idx === 0} pageHasTitle={pageHasTitle} />;
        // Cores escolhidas no painel: invólucro com variáveis CSS (globals.css).
        const styled = blockStyleAttrs(block.style);
        const media = block.backdrop?.mediaId ? ctx.media.get(block.backdrop.mediaId) : undefined;
        const backdrop = media && block.backdrop ? { ...block.backdrop, media } : undefined;
        if (!styled && !backdrop) return <Fragment key={block.id}>{content}</Fragment>;
        // Invólucro sem fundo próprio continua no ritmo das seções lisas.
        const plain = PLAIN_BLOCKS.has(block.type) && !backdrop && !(styled && "data-background" in styled);
        const className = [
          styled?.className,
          backdrop ? "blk-backdrop relative isolate flex flex-col justify-center overflow-hidden" : "",
          plain ? "blk-flow [.blk-flow+&>.blk-flow]:pt-0" : "",
        ].filter(Boolean).join(" ");
        return (
          <div
            key={block.id}
            {...styled}
            className={className}
            style={{ ...(styled?.style ?? {}), ...(backdrop?.minHeight ? { minHeight: `${backdrop.minHeight}px` } : {}) }}
          >
            {backdrop ? (
              <>
                {/* Imagem de fundo como <img> (srcset: o navegador baixa só a variante necessária). */}
                <Picture media={backdrop.media} sizes="100vw" priority={idx === 0} alt=""
                  className={`absolute inset-0 -z-10 h-full w-full object-cover ${OBJECT_POSITION[backdrop.position]}`} />
                {/* Sobreposição escura (estilo inline: vence a regra que deixa filhos transparentes). */}
                <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundColor: `rgb(0 0 0 / ${backdrop.overlay / 100})` }} />
              </>
            ) : null}
            {content}
          </div>
        );
      })}
    </>
  );
}

function RenderBlock({ block: b, ctx, first, pageHasTitle }: { block: Block; ctx: RenderContext; first: boolean; pageHasTitle: boolean }) {
  const headingId = `bloco-${b.id}`;
  switch (b.type) {
    case "hero":
      return <HeroSection block={b} ctx={ctx} first={first} pageHasTitle={pageHasTitle} />;
    case "banner_carousel": {
      // Só banners com imagem aprovada (no site); na prévia, avisa o que falta.
      const slides = b.slides.flatMap((slide, i) => {
        const desktop = ctx.media.get(slide.mediaId);
        if (!desktop) return [];
        const mobile = slide.mobile?.mediaId ? ctx.media.get(slide.mobile.mediaId) : undefined;
        return [<BannerSlide key={slide.key} desktop={desktop} mobile={mobile} slide={slide} ctx={ctx} priority={first && i === 0} />];
      });
      const missing = b.slides.length - slides.length;
      return (
        <>
          {missing ? <PreviewNote ctx={ctx}>{missing} banner(s) com imagem fora do site ficam ocultos.</PreviewNote> : null}
          {slides.length ? (
            // Cartões de destaque: recuados das bordas também no celular (cara de app).
            <div className="container-site pt-4 pb-2 sm:pt-6">
              <BannerCarousel
                slides={slides}
                label={b.label || "Destaques"}
                autoplay={b.autoplay}
                intervalSeconds={b.intervalSeconds}
              />
            </div>
          ) : null}
        </>
      );
    }
    case "rich_text":
      if (b.youtubeUrl) {
        return (
          <section aria-labelledby={b.heading ? headingId : undefined} className={section}>
            <Heading text={b.heading} id={headingId} />
            <YoutubeVideo url={b.youtubeUrl} title={b.heading} aspect={b.youtubeAspect} />
          </section>
        );
      }
      return (
        <section aria-labelledby={b.heading ? headingId : undefined} className={section}>
          <Heading text={b.heading} id={headingId} />
          {/* Coluna de leitura (~70 caracteres), alinhada à esquerda. */}
          <div className="mx-auto max-w-[44rem]"><RichText doc={b.body} /></div>
        </section>
      );
    case "image": {
      const media = ctx.media.get(b.mediaId);
      if (!media) return <PreviewNote ctx={ctx}>imagem ainda não disponível.</PreviewNote>;
      return (
        <figure className={section}>
          <ImageLink href={b.link}><Picture media={media} sizes="(min-width: 1152px) 1120px, 100vw" priority={first} /></ImageLink>
          {b.caption ? <figcaption className="mt-3 text-center text-sm text-muted">{b.caption}</figcaption> : null}
        </figure>
      );
    }
    case "cta":
      if (b.variant === "discount") {
        const benefits = (b.pricingBenefits || "").split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
        const offerImageId = b.mediaId ?? b.discountImageId;
        const offerImage = offerImageId ? ctx.media.get(offerImageId) : undefined;
        // Tokens da campanha (globals.css): ivory, night, vip-500/700/900, shadow-card.
        // Contraste: night sobre branco ~19:1; muted 6:1; vip-700 sobre branco 5.3:1;
        // branco sobre o degradê vip-700 → night ≥ 5.3:1; gold-100 sobre vip-700 ≥ 4.8:1.
        return (
          <section className="section bg-ivory px-4 text-night">
            <div className="mx-auto max-w-6xl overflow-hidden rounded-[1.75rem] border border-vip-900/15 bg-surface-raised shadow-card lg:grid lg:grid-cols-[1.65fr_1fr]">
              <div className="relative overflow-hidden p-8 sm:p-12 lg:min-h-[34rem] lg:p-14">
                {offerImage ? (
                  <Picture media={offerImage} sizes="(min-width: 1024px) 34vw, 1px" alt={offerImage.alt || ""}
                    className="absolute inset-y-0 right-0 hidden h-full w-[48%] object-cover lg:block" />
                ) : null}
                <div className="relative z-10 max-w-xl lg:max-w-[55%]">
                  {b.pricingEyebrow ? <p className="eyebrow flex items-center gap-4 text-vip-700 after:h-px after:w-16 after:bg-vip-500/40">{b.pricingEyebrow}</p> : null}
                  <h2 className="mt-8 font-display text-4xl leading-[1.05] font-bold tracking-[-0.03em] sm:text-5xl">{b.heading}</h2>
                  {b.text ? <p className="mt-6 text-base leading-relaxed text-muted sm:text-lg">{b.text}</p> : null}
                  {benefits.length ? (
                    <ul className="mt-8 space-y-3.5 text-base sm:text-lg">
                      {benefits.map((benefit) => (
                        <li key={benefit} className="flex items-start gap-3">
                          <CheckBullet tone="solid" />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
              <div className="relative flex flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_top_right,var(--color-vip-700)_0%,var(--color-vip-900)_45%,var(--color-night)_100%)] p-8 text-center text-white sm:p-12">
                {b.discountBadge ? <p className="rounded-full border border-gold-300/70 px-5 py-2 text-xs font-bold tracking-[0.14em] text-gold-100 uppercase">{b.discountBadge}</p> : null}
                {b.discountLabel ? (
                  <p className="mt-10 flex items-center justify-center gap-4 text-xs font-bold tracking-[0.24em] text-white uppercase before:h-px before:w-8 before:bg-white/50 after:h-px after:w-8 after:bg-white/50">
                    {b.discountLabel}
                  </p>
                ) : null}
                {b.discountPercent ? <p className="mt-6 font-display text-[6rem] leading-[0.85] font-bold tracking-[-0.05em] text-white sm:text-[7.5rem]">{b.discountPercent}</p> : null}
                {b.discountSuffix ? <p className="mt-5 font-display text-2xl font-semibold tracking-[0.14em] uppercase sm:text-3xl">{b.discountSuffix}</p> : null}
                {b.urgency ? <p className="mt-4 text-lg text-gold-100">{b.urgency}</p> : null}
                <div className="mt-9"><CtaButton action={b.action} ctx={ctx} variant="onDark" size="lg" location="discount" /></div>
              </div>
            </div>
          </section>
        );
      }
      if (b.variant === "pricing") {
        const benefits = (b.pricingBenefits || b.text || "").split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
        return (
          <section className="section bg-ivory px-4 text-night">
            <div className="mx-auto max-w-5xl">
              {b.pricingEyebrow ? (
                <p className="eyebrow mb-8 flex items-center justify-center gap-4 text-center text-vip-700 before:h-px before:w-12 before:bg-vip-500/40 after:h-px after:w-12 after:bg-vip-500/40">
                  {b.pricingEyebrow}
                </p>
              ) : null}
              <div className="grid overflow-hidden rounded-[1.75rem] border border-vip-500/20 bg-surface-raised shadow-card md:grid-cols-2">
                <div className="p-8 sm:p-12">
                  <h2 className="font-display text-3xl leading-tight font-bold tracking-[-0.02em] sm:text-4xl">{b.heading}</h2>
                  {benefits.length ? (
                    <ul className="mt-8 space-y-3.5 text-base text-muted sm:text-lg">
                      {benefits.map((benefit) => (
                        <li key={benefit} className="flex items-start gap-3"><CheckBullet tone="soft" /><span>{benefit}</span></li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                <div className="flex flex-col justify-center border-t border-vip-500/15 bg-ivory/60 p-8 sm:p-12 md:border-t-0 md:border-l">
                  {b.oldPrice ? <p className="text-xl text-muted line-through sm:text-2xl"><span className="sr-only">De </span>{b.oldPrice}</p> : null}
                  {b.price ? <p className="mt-2 font-display text-5xl leading-none font-bold tracking-[-0.03em] text-vip-700 sm:text-6xl">{b.oldPrice ? <span className="sr-only">Por </span> : null}{b.price}</p> : null}
                  {b.installment ? <p className="mt-4 text-xl text-vip-900 sm:text-2xl">{b.installment}</p> : null}
                  {b.urgency ? <p className="mt-6 flex items-center gap-2 text-sm font-medium text-vip-900"><span aria-hidden="true">◷</span>{b.urgency}</p> : null}
                  <div className="mt-8"><CtaButton action={b.action} ctx={ctx} size="lg" location="pricing" /></div>
                </div>
              </div>
            </div>
          </section>
        );
      }
      // Cartão grande em degradê verde profundo com brilho sutil (globals.css: .cta-card).
      return (
        <section className="section-tight container-site">
          <div className="cta-card on-media relative isolate overflow-hidden rounded-[var(--radius-sheet)] px-6 py-12 text-center text-white sm:px-12 sm:py-16">
            {/* Anéis decorativos. */}
            <span aria-hidden="true" className="absolute -top-24 -right-20 -z-10 size-72 rounded-full border border-white/10" />
            <span aria-hidden="true" className="absolute -top-10 -right-6 -z-10 size-44 rounded-full border border-gold-300/20" />
            <span aria-hidden="true" className="absolute -bottom-28 -left-16 -z-10 size-72 rounded-full bg-white/[0.04]" />
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-4">
              <span aria-hidden="true" className="h-1 w-10 rounded-full bg-gold-300" />
              <h2 className="title-section text-white">{b.heading}</h2>
              {b.text ? <p className="lead text-white/90">{b.text}</p> : null}
              <div className="mt-3"><CtaButton action={b.action} ctx={ctx} variant="onDark" size="lg" location="cta" showIcon /></div>
            </div>
          </div>
        </section>
      );
    case "features": {
      const items = b.items.map((it, i) => {
        const iconMedia = it.iconMediaId ? ctx.media.get(it.iconMediaId) : undefined;
        const icon = iconMedia ? (
          <Picture media={iconMedia} sizes="32px" alt="" className="size-7 object-contain" />
        ) : it.icon ? (
          <FeatureIconSvg name={it.icon} className="size-6" />
        ) : undefined;
        return { key: String(i), title: it.title, text: it.text, icon };
      });
      return (
        <Band tone="white" labelledBy={b.heading ? headingId : undefined}>
          <Heading text={b.heading} id={headingId} />
          {items.length <= BENTO_MAX ? (
            <Bento items={items} />
          ) : (
            // Muitos itens: grade uniforme de cartões com ícone em chip.
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((it) => (
                <li key={it.key} className="blk-card card flex gap-4 p-5">
                  {it.icon ? <span className="icon-chip blk-accent">{it.icon}</span> : null}
                  <div className="min-w-0">
                    <h3 className="font-display text-lg leading-snug font-bold text-brand-800">{it.title}</h3>
                    {it.text ? <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted">{it.text}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Band>
      );
    }
    case "steps":
      if (b.items.length <= TIMELINE_MAX) {
        // Mesma linha do tempo do fluxo do atendimento (número no círculo).
        return (
          <Band tone="mint" labelledBy={b.heading ? headingId : undefined}>
            <CareFlow heading={b.heading} headingId={headingId}
              items={b.items.map((it, i) => ({ key: String(i), title: it.title, text: it.text, label: stepLabelText(b, it, i, false) }))} />
          </Band>
        );
      }
      return (
        <Band tone="mint" labelledBy={b.heading ? headingId : undefined}>
          <Heading text={b.heading} id={headingId} />
          <ol className="card-grid [--card-gap:1.25rem]">
            {b.items.map((it, i) => (
              <li key={i} className="blk-card card flex gap-4 p-5">
                <span aria-hidden="true" className="icon-chip blk-accent font-display text-sm font-bold">{String(i + 1).padStart(2, "0")}</span>
                <div className="min-w-0">
                  {stepLabelText(b, it, i, false) ? <p className="blk-accent eyebrow text-xs">{stepLabelText(b, it, i, false)}</p> : null}
                  <h3 className="mt-1 font-display text-lg leading-snug font-bold text-brand-800">{it.title}</h3>
                  {it.text ? <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted">{it.text}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        </Band>
      );
    case "care_flow":
      return (
        <Band tone="mint" labelledBy={b.heading ? headingId : undefined}>
          <CareFlow eyebrow={b.eyebrow} heading={b.heading} headingId={headingId}
            items={b.items.map((it, i) => ({ ...it, label: stepLabelText(b, it, i) }))} />
        </Band>
      );
    case "steps_carousel":
      // Até 6 itens: bento (sem JS, tudo visível). Mais que isso: carrossel.
      if (b.items.length <= BENTO_MAX) {
        return (
          <Band tone="white" labelledBy={b.heading ? headingId : undefined}>
            <Heading text={b.heading} id={headingId} />
            <Bento ordered={b.showLabel !== false}
              items={b.items.map((it, i) => ({
                key: it.key,
                title: it.title,
                text: it.text,
                label: stepLabelText(b, it, i),
                media: it.mediaId ? ctx.media.get(it.mediaId) : undefined,
              }))} />
          </Band>
        );
      }
      return (
        <Band tone="white" labelledBy={b.heading ? headingId : undefined}>
          <Heading text={b.heading} id={headingId} />
          <CardCarousel
            label={b.heading || "Passo a passo"}
            itemLabel="Etapa"
            autoplay={b.autoplay}
            intervalSeconds={b.intervalSeconds}
            items={b.items.map((it, i) => {
              const media = it.mediaId ? ctx.media.get(it.mediaId) : undefined;
              return (
                <article key={it.key} className="blk-card card flex w-full flex-col p-2.5">
                  {media ? <CardMedia media={media} sizes="(min-width: 1024px) 352px, (min-width: 768px) 50vw, 100vw" /> : null}
                  <div className="flex flex-1 flex-col px-2 pt-4 pb-2">
                    {stepLabelText(b, it, i) ? <p className="blk-accent eyebrow text-xs">{stepLabelText(b, it, i)}</p> : null}
                    <h3 className="mt-1.5 font-display text-lg leading-snug font-bold text-brand-800">{it.title}</h3>
                    {it.text ? <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{it.text}</p> : null}
                  </div>
                </article>
              );
            })}
          />
        </Band>
      );
    case "notice":
      return (
        <div className={`section-tight container-site ${flow}`}>
          <p role="note" className={`mx-auto max-w-3xl rounded-[var(--radius-card)] border-l-4 px-6 py-5 text-center leading-relaxed sm:text-left ${b.tone === "important" ? "border-gold-700 bg-gold-100" : "border-brand-500 bg-brand-50"}`}>
            {b.text}
          </p>
        </div>
      );
    case "faq_list": {
      const faqs = resolveEntries(b.entryIds, ctx);
      if (faqs.length === 0) return <PreviewNote ctx={ctx}>nenhuma FAQ publicada selecionada.</PreviewNote>;
      const answer = (f: RenderEntry) => String(f.data.answer ?? "").trim();
      // Dados estruturados só com o que está publicado (nunca na prévia).
      const published = ctx.mode === "public" ? faqs.filter((f) => f.published && answer(f)) : [];
      return (
        <section aria-labelledby={headingId} className={section}>
          <Heading text={b.heading ?? "Perguntas frequentes"} id={headingId} />
          {/* Lista única estilo "ajustes" de app: um cartão, linhas com divisórias e chevron que gira. */}
          <div className="blk-card card mx-auto max-w-3xl divide-y divide-line/80 overflow-hidden">
            {faqs.map((f) => (
              <details key={f.id} className="group/faq">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-brand-800 transition-colors hover:bg-brand-50/70 focus-visible:outline-offset-[-3px] sm:px-6 [&::-webkit-details-marker]:hidden">
                  <span>{f.title}</span>
                  <span aria-hidden="true" className="blk-accent grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700 transition-[transform,background-color] duration-200 group-open/faq:rotate-180 group-open/faq:bg-brand-100 motion-reduce:transition-none">
                    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" focusable="false"><path d="M6 9l6 6 6-6" /></svg>
                  </span>
                </summary>
                <div className="px-5 pb-5 sm:px-6">
                  <p className="leading-relaxed whitespace-pre-line text-muted">{answer(f)}</p>
                  {!f.published ? <p className="mt-2 text-xs font-semibold text-gold-700">não publicado</p> : null}
                </div>
              </details>
            ))}
          </div>
          {published.length ? (
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{
                __html: jsonLdString({
                  "@context": "https://schema.org",
                  "@type": "FAQPage",
                  mainEntity: published.map((f) => ({
                    "@type": "Question",
                    name: f.title,
                    acceptedAnswer: { "@type": "Answer", text: answer(f) },
                  })),
                }),
              }}
            />
          ) : null}
        </section>
      );
    }
    case "treatment_list":
    case "team_list":
    case "testimonial_list": {
      const items = resolveEntries(b.entryIds, ctx);
      if (items.length === 0) return <PreviewNote ctx={ctx}>nenhum item publicado selecionado.</PreviewNote>;
      const cards = items.map((e) => {
        if (b.type === "testimonial_list") {
          return (
            <li key={e.id} className="blk-card card flex flex-col px-6 py-7 text-center">
              <figure className="flex flex-1 flex-col">
                <span aria-hidden="true" className="blk-accent font-display text-5xl leading-none text-gold-500">“</span>
                <blockquote className="mt-1 flex-1 leading-relaxed text-ink">
                  <p>{String(e.data.quote ?? "")}</p>
                </blockquote>
                {e.data.author_display ? (
                  <figcaption className="mt-5 border-t border-line pt-4 text-sm font-semibold text-brand-800">{String(e.data.author_display)}</figcaption>
                ) : null}
              </figure>
            </li>
          );
        }
        if (b.type === "team_list") {
          const photo = typeof e.data.mediaId === "string" ? ctx.media.get(e.data.mediaId) : undefined;
          return (
            <MediaCard key={e.id} media={photo} mediaClassName="object-[50%_20%]">
              <CardTitle>{e.title}</CardTitle>
              {e.data.role ? <p className="mt-1 text-sm text-muted">{String(e.data.role)}</p> : null}
              {e.data.registration ? <p className="mt-1 text-xs tracking-wide text-muted">{String(e.data.registration)}</p> : null}
            </MediaCard>
          );
        }
        return <EntryCard key={e.id} entry={e} ctx={ctx} />;
      });
      if (b.type === "treatment_list") {
        // Estilo loja de apps: título à esquerda e "Ver todos" à direita; no
        // celular, trilho horizontal com encaixe (~1,2 cartão); no computador,
        // grade de 3. No máximo 6 cartões; o catálogo completo a um clique.
        return (
          <section aria-labelledby={b.heading ? headingId : undefined} className={section}>
            <AppSectionHeading text={b.heading} id={headingId} action={treatmentsHref(b, ctx)} />
            <ul className="rail -mx-4 px-4 pt-1 pb-5 md:mx-0 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:p-0 lg:grid-cols-3">
              {items.slice(0, blockLimit(b)).map((e) => (
                <EntryCard key={e.id} entry={e} ctx={ctx} className="w-[80%] max-w-[22rem] md:w-auto md:max-w-none" />
              ))}
            </ul>
          </section>
        );
      }
      return (
        <section aria-labelledby={b.heading ? headingId : undefined} className={section}>
          <Heading text={b.heading} id={headingId} />
          <LimitedGrid items={cards} limit={blockLimit(b)}
            moreLabel={b.type === "team_list" ? "Ver mais profissionais" : "Ver mais depoimentos"} />
          {b.type === "testimonial_list" ? (
            <p className="mt-6 text-center text-sm text-muted">Resultados variam de pessoa para pessoa.</p>
          ) : null}
        </section>
      );
    }
    case "category_list":
    case "concern_list": {
      const items = b.type === "category_list"
        ? ctx.categories
        : ctx.concerns.filter((c) => !b.area || c.area === b.area);
      if (items.length === 0) return <PreviewNote ctx={ctx}>nenhum item publicado em Categorias e objetivos.</PreviewNote>;
      const base = b.type === "category_list" ? "/tratamentos/categoria/" : "/tratamentos?objetivo=";
      return (
        <section aria-labelledby={headingId} className={section}>
          <Heading text={b.heading ?? (b.type === "concern_list" ? "O que você deseja tratar?" : "Categorias")} id={headingId} />
          {/* Chips de filtro: no celular, trilho de 2 linhas com encaixe e bordas
              esmaecidas; a partir de md, quebram em linhas centralizadas. */}
          <ul className="rail rail-fade -mx-4 grid auto-cols-max grid-flow-col grid-rows-2 gap-2.5 px-4 py-1.5 md:mx-auto md:flex md:max-w-4xl md:flex-wrap md:justify-center md:gap-3 md:overflow-visible md:p-0">
            {items.map((t) => (
              <li key={t.id}>
                <Link href={`${base}${t.slug}`} className="chip group">
                  <span aria-hidden="true" className="blk-accent-bg size-1.5 rounded-full bg-gold-500 transition-colors group-hover:bg-brand-700" />
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      );
    }
    case "promotion_list":
      return (
        // Vigência calculada na hora da requisição (fora do cache).
        <Suspense fallback={null}>
          <ActivePromotionList heading={b.heading} limit={b.limit} headingId={headingId} ctx={ctx} />
        </Suspense>
      );
    case "gallery": {
      const items = b.mediaIds.map((id) => ctx.media.get(id)).filter((m): m is RenderMedia => !!m);
      if (items.length === 0) return <PreviewNote ctx={ctx}>imagens ainda não disponíveis.</PreviewNote>;
      return (
        <section aria-labelledby={b.heading ? headingId : undefined} className={section}>
          <Heading text={b.heading} id={headingId} />
          {b.layout === "carousel" ? (
            <CardCarousel
              label={b.heading || "Galeria de imagens"}
              itemLabel="Imagem"
              autoplay={b.autoplay}
              intervalSeconds={b.intervalSeconds}
              items={items.map((m) => (
                <ImageLink key={m.id} href={b.links?.[m.id]} className="w-full">
                  <Picture media={m} sizes="(min-width: 1024px) 352px, (min-width: 768px) 50vw, 100vw" />
                </ImageLink>
              ))}
            />
          ) : (
            <ul className="card-grid [--card-gap:1rem]">
              {items.map((m) => (
                <li key={m.id}>
                  <ImageLink href={b.links?.[m.id]}><Picture media={m} sizes="(min-width: 1024px) 352px, (min-width: 640px) 50vw, 100vw" /></ImageLink>
                </li>
              ))}
            </ul>
          )}
        </section>
      );
    }
    case "contact": {
      const s = ctx.settings;
      const wa = whatsappHref(s);
      const tel = phoneHref(s);
      const addressText = formatAddress(s.address, " · ");
      const nothing = !wa && !tel && !addressText && !s.email && !s.hours?.length;
      if (nothing) return <PreviewNote ctx={ctx}>bloco de contato oculto até preencher Configurações públicas.</PreviewNote>;
      const link = "inline-flex min-h-11 items-center font-semibold text-brand-800 underline decoration-gold-500 decoration-2 underline-offset-4 hover:decoration-brand-700";
      return (
        <section aria-labelledby={headingId} className={section}>
          <Heading text={b.heading ?? "Contato"} id={headingId} />
          <div className={`mx-auto grid max-w-4xl gap-6 ${s.hours?.length ? "md:grid-cols-2" : ""}`}>
            <ul className="blk-card card flex flex-col items-center justify-center gap-1 px-6 py-6 text-center">
              {wa ? <li><a href={wa} target="_blank" rel="noopener noreferrer" data-cta="whatsapp" className={link}>WhatsApp<span className="sr-only"> (abre em nova aba)</span></a></li> : null}
              {tel ? <li><a href={tel} className={link}>Telefone</a></li> : null}
              {s.email ? <li><a href={`mailto:${s.email}`} className={link}>{s.email}</a></li> : null}
              {addressText ? <li className="mt-2 leading-relaxed text-ink">{addressText}</li> : null}
              {b.showMap && s.map_url ? (
                <li><a href={s.map_url} target="_blank" rel="noopener noreferrer" className={link}>Ver no mapa<span className="sr-only"> (abre em nova aba)</span></a></li>
              ) : null}
            </ul>
            {s.hours?.length ? (
              <div className="blk-card card flex justify-center px-6 py-6">
                <dl className="grid grid-cols-[auto_auto] content-center gap-x-6 gap-y-2 text-left text-sm">
                  {s.hours.map((h, i) => (
                    <div key={i} className="contents"><dt className="font-semibold text-brand-800">{h.label}</dt><dd className="text-ink">{h.value}</dd></div>
                  ))}
                </dl>
              </div>
            ) : null}
          </div>
          {b.showForm ? (
            <p className="mt-10 text-center">
              <EvaluationLink target={evaluationTarget(s)} location="contact_block" className="btn btn-primary btn-lg">
                Solicitar contato
              </EvaluationLink>
            </p>
          ) : null}
        </section>
      );
    }
  }
}

/** Marcador de lista de benefícios (✓). Decorativo: o texto vem ao lado. */
function CheckBullet({ tone }: { tone: "solid" | "soft" }) {
  return (
    <span aria-hidden="true"
      className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-sm font-bold ${tone === "solid" ? "bg-vip-900 text-white" : "bg-vip-500/10 text-vip-700"}`}>
      ✓
    </span>
  );
}

async function ActivePromotionList(props: { heading?: string; limit: number; headingId: string; ctx: RenderContext }) {
  const promos = activePromotions(props.ctx.promotions, await requestNow()).slice(0, props.limit);
  if (promos.length === 0) return <PreviewNote ctx={props.ctx}>nenhuma promoção vigente agora (seção fica oculta).</PreviewNote>;
  return (
    <section aria-labelledby={props.headingId} className={section}>
      <Heading text={props.heading ?? "Promoções"} id={props.headingId} />
      <ul className="card-grid [--card-gap:1.5rem]">
        {promos.map((p) => <PromotionCard key={p.entry.id} promotion={p} ctx={props.ctx} />)}
      </ul>
    </section>
  );
}

export function PromotionCard({ promotion: p, ctx }: { promotion: RenderContext["promotions"][number]; ctx: RenderContext }) {
  const cover = typeof p.entry.data.mediaId === "string" ? ctx.media.get(p.entry.data.mediaId) : undefined;
  return (
    <MediaCard href={`/promocoes/${p.entry.slug}`} media={cover}>
      <CardTitle>{p.entry.title}</CardTitle>
      {p.entry.summary ? <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{p.entry.summary}</p> : null}
      {p.priceCents !== null ? (
        <p className="mt-3 font-display text-xl font-bold text-brand-800">
          {p.originalPriceCents !== null ? <s className="mr-2 text-sm font-normal text-muted"><span className="sr-only">De </span>{formatCents(p.originalPriceCents)}</s> : null}
          {p.originalPriceCents !== null ? <span className="sr-only">Por </span> : null}
          {formatCents(p.priceCents)}
        </p>
      ) : null}
      <p className="mt-1 text-xs text-muted">Consulte as condições.</p>
      <MoreLink />
    </MediaCard>
  );
}

type CarouselSlide = Extract<Block, { type: "banner_carousel" }>["slides"][number];

/** Um banner: imagem (com versão de celular) + painel de texto centralizado. */
function BannerSlide({
  desktop,
  mobile,
  slide,
  ctx,
  priority,
}: {
  desktop: RenderMedia;
  mobile?: RenderMedia;
  slide: CarouselSlide;
  ctx: RenderContext;
  priority: boolean;
}) {
  const largest = desktop.sources.at(-1)!;
  const hasText = !!(slide.title || slide.text || slide.action);
  const wholeSlide = slide.link && !slide.action;
  const picture = (
    <picture>
      {mobile ? (
        <source
          media="(max-width: 767px)"
          srcSet={mobile.sources.map((s) => `${s.url} ${s.width}w`).join(", ")}
          sizes="100vw"
          width={mobile.width ?? undefined}
          height={mobile.height ?? undefined}
        />
      ) : null}
      {/* Variantes já otimizadas no upload (dentro de <picture>, o lint não exige next/image). */}
      <img
        src={largest.url}
        srcSet={desktop.sources.map((s) => `${s.url} ${s.width}w`).join(", ")}
        sizes="(min-width: 1152px) 1120px, calc(100vw - 2rem)"
        alt={desktop.alt}
        width={desktop.width ?? undefined}
        height={desktop.height ?? undefined}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        className="h-auto w-full object-cover"
      />
    </picture>
  );
  const content = (
    <>
      {wholeSlide ? picture : <ImageLink href={slide.link}>{picture}</ImageLink>}
      {hasText ? (
        // Computador: painel centralizado sobre a imagem. Celular: sobre a parte
        // de baixo só quando há imagem própria (alta); com a imagem larga, o
        // painel vai abaixo para não cobri-la. Fundo quase opaco = contraste AA.
        <div
          className={`flex justify-center p-3 md:absolute md:inset-0 md:items-center md:p-6 ${
            mobile ? "absolute inset-x-0 bottom-0" : "bg-brand-900"
          }`}
        >
          <div className="on-media w-full max-w-xl rounded-[1.25rem] bg-brand-900/90 p-4 text-center text-white shadow-[var(--shadow-float)] backdrop-blur-sm md:p-6">
            {slide.title ? <p className="font-display text-xl font-bold sm:text-3xl">{slide.title}</p> : null}
            {slide.text ? <p className="mt-1 text-sm text-white/90 sm:mt-2 sm:text-base">{slide.text}</p> : null}
            {slide.action ? (
              <div className="mt-3 flex justify-center sm:mt-4">
                <CtaButton action={slide.action} ctx={ctx} variant="onDark" location="banner" />
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
  // Sem botão, o banner inteiro é o link; com botão, só a imagem (link dentro de link é inválido).
  return wholeSlide ? (
    <ImageLink href={slide.link} className="relative">{content}</ImageLink>
  ) : (
    <div className="relative">{content}</div>
  );
}
