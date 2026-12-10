import { FlowIcon, type FlowIconName } from "./flow-icons";
import { SectionHeading } from "./section-heading";

type Item = { key: string; /** Sem ícone: o número da etapa vai no círculo. */ icon?: FlowIconName; title: string; text?: string; /** "Etapa 01" já resolvido (null = sem etiqueta). */ label: string | null };

// Classes completas (o Tailwind só gera o que aparece literalmente no código).
const MD_COLS: Record<number, string> = { 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-4" };
const LG_COLS: Record<number, string> = { 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5", 6: "lg:grid-cols-6" };

/**
 * "Fluxo do atendimento" como linha do tempo (Server Component, sem JS):
 * - celular: etapas empilhadas, ícone numerado à esquerda e um fio dourado
 *   vertical ligando os ícones;
 * - a partir de md: etapas lado a lado, ligadas por um fio horizontal com
 *   ponta de seta (com 5–6 etapas: 3 por linha no tablet, todas no computador).
 * O fio é decorativo (aria-hidden); a ordem vem da própria lista <ol>.
 */
/** Até 6 etapas cabem na linha do tempo (bloco "steps" com mais usa grade). */
export const TIMELINE_MAX = 6;

export function CareFlow({ eyebrow, heading, headingId, items }: { eyebrow?: string; heading?: string; headingId: string; items: Item[] }) {
  const n = items.length;
  const mdCols = n <= 4 ? n : 3;
  return (
    <div>
      <SectionHeading eyebrow={eyebrow} text={heading} id={headingId} />
      <ol className={`grid grid-cols-1 md:gap-y-12 ${MD_COLS[mdCols] ?? "md:grid-cols-3"} ${LG_COLS[n] ?? "lg:grid-cols-4"}`}>
        {items.map((it, i) => {
          const last = i === n - 1;
          // Fio horizontal: some no fim de cada linha do tablet quando há quebra (5–6 etapas).
          const rowEndOnMd = mdCols < n && (i + 1) % mdCols === 0;
          const hLine = last ? null : rowEndOnMd ? "hidden lg:block" : "hidden md:block";
          return (
            <li key={it.key} className="relative flex gap-5 pb-8 last:pb-0 md:flex-col md:items-center md:gap-0 md:px-2.5 md:pb-0 md:text-center lg:px-3">
              {!last ? (
                <span aria-hidden="true" className="blk-accent-bg absolute top-16 bottom-2 left-[calc(1.75rem-0.5px)] w-px bg-gold-300 md:hidden" />
              ) : null}
              {hLine ? (
                <span aria-hidden="true"
                  className={`${hLine} blk-accent-bg absolute top-8 right-[calc(2.75rem-50%)] left-[calc(50%+2.75rem)] h-px bg-gold-300`}>
                  <span className="absolute -top-[3px] right-0 block size-[7px] rotate-45 border-t border-r border-gold-500" />
                </span>
              ) : null}
              <div data-flow-icon
                className="relative z-10 flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-gold-300 bg-brand-50 text-brand-800 shadow-[var(--shadow-card)] md:size-16">
                {it.icon ? (
                  <>
                    <FlowIcon name={it.icon} className="size-7" />
                    <span aria-hidden="true"
                      className="blk-accent-bg absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full bg-gold-700 text-[0.6875rem] font-bold text-white ring-2 ring-surface">
                      {i + 1}
                    </span>
                  </>
                ) : (
                  <span aria-hidden="true" className="font-display text-xl font-bold">{i + 1}</span>
                )}
              </div>
              <div data-flow-card className="blk-card card flex-1 px-5 py-4 md:mt-6 md:w-full md:px-4 md:py-5 lg:px-5">
                {it.label ? <p className="blk-accent eyebrow text-xs">{it.label}</p> : null}
                <h3 className={`${it.label ? "mt-1.5" : ""} font-display text-lg leading-snug font-bold text-brand-800`}>{it.title}</h3>
                {it.text ? <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{it.text}</p> : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
