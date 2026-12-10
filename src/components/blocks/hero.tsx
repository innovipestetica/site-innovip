import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { WhatsappIcon } from "@/components/brand/icons";
import { EvaluationLink } from "@/components/site/evaluation-link";
import type { Block } from "@/lib/cms/blocks";
import type { RenderContext, RenderMedia } from "@/lib/cms/render-context";
import { evaluationTarget, type SiteSettings } from "@/lib/cms/settings";
import { CtaButton, ImageLink, Picture, PreviewNote } from "./block-parts";

type HeroBlock = Extract<Block, { type: "hero" }>;

/** "Moema, São Paulo" (bairro e cidade das Configurações; o que houver). */
export function heroPlace(settings: SiteSettings): string | null {
  const a = settings.address;
  const parts = [a?.district, a?.city].filter((p): p is string => !!p && p.trim() !== "");
  return parts.length ? parts.join(", ") : null;
}

export type HeroFact = { icon: "check" | "sparkle" | "pin" | "clock"; text: string };

/**
 * Chips de confiança do destaque: SÓ fatos que existem no site (nada de
 * notas, nº de clientes ou horários inventados).
 * - avaliação individual: há destino de agendamento configurado;
 * - áreas de tratamento: objetivos publicados por área (facial/corporal);
 * - bairro/cidade e o 1º horário das Configurações públicas.
 */
export function heroFacts(ctx: Pick<RenderContext, "settings" | "concerns">): HeroFact[] {
  const facts: HeroFact[] = [];
  if (evaluationTarget(ctx.settings)) facts.push({ icon: "check", text: "Avaliação individual" });
  const areas = new Set(ctx.concerns.map((c) => c.area));
  const area = areas.has("facial") && areas.has("corporal")
    ? "Tratamentos faciais e corporais"
    : areas.has("facial") ? "Tratamentos faciais" : areas.has("corporal") ? "Tratamentos corporais" : null;
  if (area) facts.push({ icon: "sparkle", text: area });
  const place = heroPlace(ctx.settings);
  if (place) facts.push({ icon: "pin", text: place });
  const hours = ctx.settings.hours?.[0];
  if (hours) facts.push({ icon: "clock", text: `${hours.label}: ${hours.value}` });
  return facts;
}

/** Atalhos da "tela do app": categorias publicadas (ou, sem elas, objetivos). */
export function heroShortcuts(ctx: Pick<RenderContext, "categories" | "concerns">, max = 4): { label: string; href: string }[] {
  if (ctx.categories.length) return ctx.categories.slice(0, max).map((c) => ({ label: c.name, href: `/tratamentos/categoria/${c.slug}` }));
  return ctx.concerns.slice(0, max).map((c) => ({ label: c.name, href: `/tratamentos?objetivo=${c.slug}` }));
}

function FactIcon({ icon }: { icon: HeroFact["icon"] }) {
  const d = {
    check: "M5 12.5l4.2 4.2L19 7",
    sparkle: "M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1L5 10.5l5.1-1.9z",
    pin: "M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
    clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-13v4.5l3 2",
  }[icon];
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

/**
 * Destaque (hero) no estilo "app premium":
 * - esquerda: sobretítulo em pílula, título grande, texto e botões em pílula
 *   (o principal ganha o ícone do WhatsApp quando o destino é o WhatsApp);
 * - direita: moldura de celular (só CSS) com cartões REAIS do site — imagem do
 *   bloco, agendar avaliação, categorias, horário e bairro das Configurações;
 * - abaixo: chips de confiança factuais (heroFacts).
 * Dentro de páginas com título próprio (pageHasTitle) não há "tela de app":
 * a imagem do bloco vai ao lado do texto.
 */
export function HeroSection({ block: b, ctx, first, pageHasTitle }: { block: HeroBlock; ctx: RenderContext; first: boolean; pageHasTitle: boolean }) {
  const media = b.mediaId ? ctx.media.get(b.mediaId) : undefined;
  const Title = first && !pageHasTitle ? "h1" : "h2";
  const city = ctx.settings.address?.city;
  const facts = pageHasTitle ? [] : heroFacts(ctx);
  // A "tela do app" só existe com algum dado real para mostrar.
  const showApp = !pageHasTitle && (!!media || !!evaluationTarget(ctx.settings) || heroShortcuts(ctx).length > 0
    || !!ctx.settings.hours?.length || !!heroPlace(ctx.settings));
  const app = showApp ? <HeroApp ctx={ctx} media={media} imageLink={b.imageLink} priority={first} /> : null;
  const side = app ?? (media ? (
    <div className="mx-auto w-full max-w-xl [&_img]:shadow-[var(--shadow-float)]">
      <ImageLink href={b.imageLink}>
        <Picture media={media} sizes="(min-width: 1024px) 560px, 100vw" priority={first} className="h-auto w-full rounded-[var(--radius-sheet)] object-cover" />
      </ImageLink>
    </div>
  ) : null);

  return (
    <section className="band-mesh relative isolate overflow-hidden">
      <div className={`section container-site grid items-center gap-12 ${side ? "lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-14" : ""}`}>
        <div className={side ? "max-w-2xl" : "mx-auto max-w-3xl text-center"}>
          {!pageHasTitle ? (
            <p className="inline-flex items-center gap-2 rounded-full border border-gold-300/80 bg-white/80 px-3.5 py-1.5 text-[0.8125rem] font-semibold tracking-wide text-gold-700 shadow-[var(--shadow-soft)]">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-gold-500" />
              Clínica de estética{city ? ` · ${city}` : ""}
            </p>
          ) : null}
          <Title className={`title-page text-[clamp(2.25rem,1.45rem+3.2vw,3.75rem)] ${pageHasTitle ? "" : "mt-5"}`}>{b.heading}</Title>
          {b.subheading ? <p className={`lead mt-5 max-w-xl sm:text-lg ${side ? "" : "mx-auto"}`}>{b.subheading}</p> : null}
          {b.primary || b.secondary ? (
            <div className={`mt-8 flex flex-wrap gap-3 ${side ? "" : "justify-center"}`}>
              {b.primary ? <CtaButton action={b.primary} ctx={ctx} size="lg" location="hero" showIcon /> : null}
              {b.secondary ? <CtaButton action={b.secondary} ctx={ctx} variant="secondary" size="lg" location="hero" /> : null}
            </div>
          ) : null}
        </div>
        {side}
        {b.mediaId && !media ? <PreviewNote ctx={ctx}>imagem ainda não disponível.</PreviewNote> : null}
      </div>
      {facts.length ? (
        <div className="container-site -mt-4 pb-12 sm:-mt-8 sm:pb-16">
          <ul aria-label="Sobre a clínica" className="flex flex-wrap gap-2.5">
            {facts.map((f) => (
              <li key={f.icon} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/80 bg-white/80 px-4 text-sm font-medium text-ink shadow-[var(--shadow-soft)]">
                <span className="text-brand-700"><FactIcon icon={f.icon} /></span>
                {f.text}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

/**
 * "Tela do app" dentro de uma moldura de celular desenhada em CSS. Só mostra
 * o que existe: imagem do bloco, agendamento, atalhos, horário e bairro.
 * Sem nenhum desses dados, não aparece (o destaque fica em uma coluna).
 */
function HeroApp({ ctx, media, imageLink, priority }: { ctx: RenderContext; media?: RenderMedia; imageLink?: string; priority: boolean }) {
  const s = ctx.settings;
  const evaluation = evaluationTarget(s);
  const shortcuts = heroShortcuts(ctx);
  const shortcutTitle = ctx.categories.length ? "Tratamentos" : "O que você deseja tratar?";
  const hours = s.hours?.slice(0, 2) ?? [];
  const place = heroPlace(s);
  const name = s.business_name || "Innovip";

  return (
    <div className="relative mx-auto w-full max-w-[18.5rem] sm:max-w-[21rem] lg:mr-4">
      {/* Brilho atrás do aparelho (decorativo). */}
      <span aria-hidden="true" className="absolute -inset-10 -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(229_200_139/0.5),rgb(65_149_125/0.18)_55%,transparent)] blur-2xl" />
      <div role="group" aria-label={`Atalhos — ${name}`}
        className="relative rounded-[2.75rem] bg-[linear-gradient(160deg,var(--color-brand-800),var(--color-brand-900))] p-2.5 shadow-[var(--shadow-float)] ring-1 ring-brand-900/20">
        {/* Botões laterais do aparelho (decorativos). */}
        <span aria-hidden="true" className="absolute top-24 -left-[3px] h-10 w-[3px] rounded-l-full bg-brand-900" />
        <span aria-hidden="true" className="absolute top-28 -right-[3px] h-14 w-[3px] rounded-r-full bg-brand-900" />
        <div className="relative overflow-hidden rounded-[2.25rem] bg-surface">
          <div aria-hidden="true" className="flex justify-center pt-2.5">
            <span className="h-[1.375rem] w-24 rounded-full bg-brand-900" />
          </div>
          <div className="flex flex-col gap-3 px-3.5 pt-3 pb-5">
            <div className="flex items-center gap-2.5 px-1">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white shadow-[var(--shadow-soft)]">
                <Logo size={36} alt="" className="size-9" />
              </span>
              <p className="min-w-0 leading-tight">
                <span className="block truncate font-display text-[0.9375rem] font-bold tracking-tight text-brand-800">{name}</span>
                <span className="block text-xs text-muted">Clínica de estética</span>
              </p>
            </div>

            {media ? (
              <ImageLink href={imageLink}>
                <div className="aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-brand-50">
                  <Picture media={media} sizes="(min-width: 640px) 320px, 280px" priority={priority} className="h-full w-full object-cover" />
                </div>
              </ImageLink>
            ) : null}

            {evaluation ? (
              <div className="on-media rounded-[1.25rem] bg-[linear-gradient(140deg,var(--color-brand-700),var(--color-brand-900))] p-4 text-white shadow-[var(--shadow-soft)]">
                <p className="font-display text-base font-bold tracking-tight">Avaliação individual</p>
                <p className="mt-0.5 text-xs text-white/90">{evaluation.mode === "whatsapp" ? "Agende pelo WhatsApp" : "Agende pelo link"}</p>
                <EvaluationLink target={evaluation} location="hero_app" showIcon className="btn btn-on-dark mt-3 min-h-11 w-full text-sm" />
              </div>
            ) : null}

            {shortcuts.length ? (
              <div className="rounded-[1.25rem] bg-white p-1.5 shadow-[var(--shadow-soft)] max-sm:hidden">
                <p className="px-2.5 pt-1.5 pb-1 text-[0.6875rem] font-semibold tracking-[0.12em] text-gold-700 uppercase">{shortcutTitle}</p>
                <ul>
                  {shortcuts.map((it) => (
                    <li key={it.href}>
                      <Link href={it.href} className="group flex min-h-11 items-center justify-between gap-2 rounded-xl px-2.5 text-sm font-semibold text-brand-800 transition-colors hover:bg-brand-50">
                        <span className="truncate">{it.label}</span>
                        <span aria-hidden="true" className="text-brand-500 transition-transform group-hover:translate-x-0.5">›</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {hours.length || place ? (
              <div className={`grid gap-2 ${hours.length && place ? "grid-cols-2" : ""}`}>
                {hours.length ? (
                  <div className="rounded-[1.125rem] bg-white p-3 shadow-[var(--shadow-soft)]">
                    <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold tracking-[0.1em] text-gold-700 uppercase"><FactIcon icon="clock" />Horários</p>
                    <dl className="mt-1.5 space-y-1 text-xs leading-snug">
                      {hours.map((h, i) => (
                        <div key={i}><dt className="font-semibold text-brand-800">{h.label}</dt><dd className="text-muted">{h.value}</dd></div>
                      ))}
                    </dl>
                  </div>
                ) : null}
                {place ? (
                  <div className="rounded-[1.125rem] bg-white p-3 shadow-[var(--shadow-soft)]">
                    <p className="flex items-center gap-1.5 text-[0.6875rem] font-semibold tracking-[0.1em] text-gold-700 uppercase"><FactIcon icon="pin" />Onde</p>
                    <p className="mt-1.5 text-xs leading-snug font-semibold text-brand-800">{place}</p>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
      {/* Cartão flutuante (decorativo; repete o canal de agendamento). */}
      {evaluation?.mode === "whatsapp" ? (
        <div aria-hidden="true" className="glass absolute -bottom-8 -left-12 hidden items-center gap-2.5 rounded-2xl px-3.5 py-2.5 shadow-[var(--shadow-float)] xl:flex">
          <span className="grid size-8 place-items-center rounded-full bg-brand-700 text-white"><WhatsappIcon className="size-4" /></span>
          <span className="text-xs leading-tight font-semibold text-brand-800">Agendamento<br /><span className="font-medium text-muted">pelo WhatsApp</span></span>
        </div>
      ) : null}
    </div>
  );
}
