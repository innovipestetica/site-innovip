import { FlowIcon, type FlowIconName } from "./flow-icons";
import { SectionHeading } from "./section-heading";

type Item = { key: string; /** Sem ícone: o número da etapa vai no círculo. */ icon?: FlowIconName; title: string; text?: string; /** "Etapa 01" já resolvido (null = sem etiqueta). */ label: string | null };

// Classes completas (o Tailwind só gera o que aparece literalmente no código).
const MD_COLS: Record<number, string> = { 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-4" };
const LG_COLS: Record<number, string> = { 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5", 6: "lg:grid-cols-6" };

/**
 * "Fluxo do atendimento" no estilo onboarding de app (Server Component, sem JS):
 * - celular: etapas empilhadas, ícone num chip à esquerda e uma linha de
 *   progresso vertical (dourado → verde) ligando os chips;
 * - a partir de md: etapas lado a lado, ligadas por uma linha horizontal
 *   (com 5–6 etapas: 3 por linha no tablet, todas no computador).
 * Cada etapa tem uma pílula numerada ("Etapa 01" ou só "01").
 * As linhas são decorativas (aria-hidden); a ordem vem da própria lista <ol>.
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
          // Linha horizontal: some no fim de cada linha do tablet quando há quebra (5–6 etapas).
          const rowEndOnMd = mdCols < n && (i + 1) % mdCols === 0;
          const hLine = last ? null : rowEndOnMd ? "hidden lg:block" : "hidden md:block";
          const number = String(i + 1).padStart(2, "0");
          return (
            <li key={it.key} className="relative flex gap-4 pb-6 last:pb-0 md:flex-col md:items-stretch md:gap-0 md:px-2.5 md:pb-0 lg:px-3">
              {!last ? (
                <span aria-hidden="true" className="absolute top-16 bottom-1 left-[calc(1.75rem-1px)] w-0.5 rounded-full bg-[linear-gradient(180deg,var(--color-gold-300),var(--color-brand-300))] md:hidden" />
              ) : null}
              {hLine ? (
                <span aria-hidden="true"
                  className={`${hLine} absolute top-[calc(1.75rem-1px)] right-[calc(2.5rem-50%)] left-[calc(50%+2.5rem)] h-0.5 rounded-full bg-[linear-gradient(90deg,var(--color-gold-300),var(--color-brand-300))]`} />
              ) : null}
              <div data-flow-icon className="icon-chip blk-accent relative z-10 size-14 rounded-[1.125rem] md:mx-auto">
                {it.icon ? (
                  <FlowIcon name={it.icon} className="size-7" />
                ) : (
                  <span aria-hidden="true" className="font-display text-lg font-bold">{i + 1}</span>
                )}
              </div>
              <div data-flow-card className="blk-card card flex-1 px-5 py-4 md:mt-5 md:w-full md:px-4 md:py-5 md:text-center lg:px-5">
                {it.label || it.icon ? (
                  <p className="mb-2">
                    <span className="inline-flex rounded-full bg-brand-700 px-2.5 py-0.5 text-xs font-bold tracking-[0.06em] text-white">
                      {it.label ?? <span aria-hidden="true">{number}</span>}
                    </span>
                  </p>
                ) : null}
                <h3 className="font-display text-lg leading-snug font-bold tracking-[-0.01em] text-brand-800">{it.title}</h3>
                {it.text ? <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{it.text}</p> : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
