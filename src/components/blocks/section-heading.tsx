import Link from "next/link";
import { ArrowChip } from "./block-parts";

/**
 * Cabeçalho padrão das seções de bloco: sobretítulo opcional (.eyebrow),
 * título (.title-section) e um filete dourado. Mesma escala em todo o site.
 */
export function SectionHeading({ text, id, eyebrow, className = "" }: { text?: string; id?: string; eyebrow?: string; className?: string }) {
  if (!text && !eyebrow) return null;
  return (
    <header className={`mx-auto mb-10 max-w-3xl text-center sm:mb-12 ${className}`}>
      {eyebrow ? <p className="blk-accent eyebrow">{eyebrow}</p> : null}
      {text ? <h2 id={id} className={`title-section ${eyebrow ? "mt-3" : ""}`}>{text}</h2> : null}
      <span aria-hidden="true" className="blk-accent-bg mx-auto mt-5 block h-1 w-10 rounded-full bg-gold-300" />
    </header>
  );
}

/**
 * Divide "Ver todos os tratamentos" em parte visível curta ("Ver todos") e o
 * restante, que fica só para leitores de tela no celular (o nome acessível
 * continua completo e começa pelo texto visível).
 */
export function splitMoreLabel(label: string): { short: string; rest: string } {
  const m = /^(ver todos|ver todas)(\s.*)?$/i.exec(label.trim());
  return m ? { short: m[1]!, rest: m[2] ?? "" } : { short: label, rest: "" };
}

/**
 * Cabeçalho de seção estilo loja de apps: título à esquerda e a ação
 * ("Ver todos →") à direita, na mesma linha.
 */
export function AppSectionHeading({ text, id, action }: { text?: string; id?: string; action?: { href: string; label: string } }) {
  if (!text && !action) return null;
  const more = action ? splitMoreLabel(action.label) : null;
  return (
    <header className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
      <div className="min-w-0">
        {text ? <h2 id={id} className="title-section">{text}</h2> : null}
        <span aria-hidden="true" className="blk-accent-bg mt-3 block h-1 w-10 rounded-full bg-gold-300" />
      </div>
      {action && more ? (
        <Link href={action.href} className="group inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-full py-1 pr-1 pl-3 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 hover:text-brand-800 sm:text-[0.9375rem]">
          <span>
            {more.short}
            {more.rest ? <span className="sr-only sm:not-sr-only">{more.rest}</span> : null}
          </span>
          <ArrowChip small />
        </Link>
      ) : null}
    </header>
  );
}
