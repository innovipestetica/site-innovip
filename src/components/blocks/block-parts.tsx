import type { ReactNode } from "react";
import Link from "next/link";
import { WhatsappIcon } from "@/components/brand/icons";
import type { CtaAction } from "@/lib/cms/blocks";
import type { RenderContext, RenderMedia } from "@/lib/cms/render-context";
import { evaluationTarget, whatsappHref } from "@/lib/cms/settings";

/**
 * Peças comuns dos blocos (Server Components): imagem responsiva, imagem
 * clicável, aviso de prévia e botão de ação. Ficam num módulo próprio para
 * que blocos em arquivos separados (hero, bento…) usem a mesma marcação.
 */

export function PreviewNote({ ctx, children }: { ctx: RenderContext; children: ReactNode }) {
  if (ctx.mode !== "preview") return null;
  return (
    <p className="mx-auto my-2 max-w-[70rem] rounded-lg border border-dashed border-gold-700 bg-gold-100 px-4 py-2 text-sm text-gold-700">
      Prévia: {children}
    </p>
  );
}

export function Picture({ media, sizes, priority, alt, className = "h-auto w-full rounded-[var(--radius-panel)] object-cover" }: {
  media: RenderMedia;
  sizes: string;
  priority?: boolean;
  /** Substitui o texto alternativo da mídia ("" = decorativa). */
  alt?: string;
  className?: string;
}) {
  const largest = media.sources.at(-1);
  if (!largest) return null;
  return (
    // Variantes já otimizadas no upload; srcset evita baixar mais que o necessário.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={largest.url}
      srcSet={media.sources.map((s) => `${s.url} ${s.width}w`).join(", ")}
      sizes={sizes}
      alt={alt ?? media.alt}
      width={media.width ?? undefined}
      height={media.height ?? undefined}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={className}
    />
  );
}

/**
 * Imagem clicável (link opcional definido no painel). O nome do link vem do
 * texto alternativo da imagem; externos abrem em nova aba e avisam o leitor de tela.
 */
export function ImageLink({ href, children, className = "" }: { href?: string; children: ReactNode; className?: string }) {
  if (!href) return <>{children}</>;
  const cls = `block rounded-[var(--radius-panel)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700 ${className}`;
  return href.startsWith("https://") ? (
    <a href={href} className={cls} target="_blank" rel="noopener noreferrer" data-image-link="">
      {children}<span className="sr-only"> (abre em nova aba)</span>
    </a>
  ) : href.startsWith("/") ? (
    <Link href={href} className={cls} data-image-link="">{children}</Link>
  ) : (
    <a href={href} className={cls} data-image-link="">{children}</a>
  );
}

export function ctaHref(action: CtaAction, ctx: RenderContext): string | null {
  switch (action.kind) {
    case "evaluation":
      return evaluationTarget(ctx.settings)?.href ?? null;
    case "whatsapp":
      return whatsappHref(ctx.settings);
    case "link":
      return action.href;
  }
}

/** O botão leva ao WhatsApp (direto ou pelo destino do agendamento)? */
export function ctaGoesToWhatsapp(action: CtaAction, ctx: RenderContext): boolean {
  if (action.kind === "whatsapp") return true;
  return action.kind === "evaluation" && evaluationTarget(ctx.settings)?.mode === "whatsapp";
}

export function CtaButton({ action, ctx, variant = "primary", size, location, showIcon = false, className = "" }: {
  action: CtaAction;
  ctx: RenderContext;
  /** onDark: fundo claro sobre faixas escuras (brand-800 sobre branco 7.8:1). */
  variant?: "primary" | "secondary" | "onDark";
  size?: "lg";
  location?: string;
  /** Ícone do WhatsApp quando o destino é o WhatsApp. */
  showIcon?: boolean;
  className?: string;
}) {
  const href = ctaHref(action, ctx);
  if (!href) {
    return <PreviewNote ctx={ctx}>botão “{action.label}” oculto — configure o WhatsApp ou o destino do agendamento em Configurações públicas.</PreviewNote>;
  }
  const cls = `btn ${size === "lg" ? "btn-lg " : ""}${variant === "primary" ? "btn-primary" : variant === "onDark" ? "btn-on-dark" : "btn-secondary"}${className ? ` ${className}` : ""}`;
  const external = href.startsWith("https://");
  const target = action.kind === "evaluation" ? evaluationTarget(ctx.settings)?.mode : undefined;
  const icon = showIcon && ctaGoesToWhatsapp(action, ctx) ? <WhatsappIcon className="size-5 shrink-0" /> : null;
  return external ? (
    <a href={href} className={cls} target="_blank" rel="noopener noreferrer" data-cta={action.kind} data-cta-target={target} data-cta-location={location}>
      {icon}{action.label}<span className="sr-only"> (abre em nova aba)</span>
    </a>
  ) : (
    <Link href={href} className={cls} data-cta={action.kind} data-cta-target={target} data-cta-location={location}>{icon}{action.label}</Link>
  );
}

/** Seta dentro de um círculo (cartões clicáveis, "ver todos"). Decorativa. */
export function ArrowChip({ small = false }: { small?: boolean }) {
  return (
    <span aria-hidden="true"
      className={`grid ${small ? "size-8" : "size-9"} shrink-0 place-items-center rounded-full bg-brand-50 text-brand-800 ring-1 ring-brand-100 transition-[transform,background-color,color] duration-200 ease-[var(--ease-app)] group-hover:translate-x-0.5 group-hover:bg-brand-700 group-hover:text-white`}>
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" focusable="false">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </span>
  );
}
