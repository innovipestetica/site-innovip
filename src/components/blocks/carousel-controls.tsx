/** Peças visuais comuns aos carrosséis (sem estado). */

/** Classes dos controles (alvo de 44 px, acima do mínimo de 24 px da WCAG 2.5.8). */
export const carouselControl =
  "inline-flex size-11 items-center justify-center rounded-full border border-line bg-surface-raised text-lg text-brand-800 shadow-[var(--shadow-card)] transition-colors hover:border-brand-300 hover:bg-brand-50";

export function PauseIcon({ paused }: { paused: boolean }) {
  return paused ? (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="size-4" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z" /></svg>
  ) : (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="size-4" fill="currentColor"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg>
  );
}

export function ChevronIcon({ dir }: { dir: "left" | "right" }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d={dir === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
    </svg>
  );
}
