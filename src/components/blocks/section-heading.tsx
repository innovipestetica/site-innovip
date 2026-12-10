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
      <span aria-hidden="true" className="blk-accent-bg mx-auto mt-5 block h-0.5 w-12 rounded-full bg-gold-500" />
    </header>
  );
}
