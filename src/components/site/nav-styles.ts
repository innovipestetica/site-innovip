/**
 * Estilos e regra de "seção atual" do menu, num módulo comum (sem
 * "use client"): o cabeçalho (servidor) usa a classe no fallback do Suspense
 * e os componentes de cliente usam a mesma classe e a mesma regra.
 */
export const NAV_LINK_CLASS =
  "relative inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-ink transition-[background-color,color,box-shadow] duration-200 hover:bg-white/80 hover:text-brand-800 lg:px-4 " +
  // Seção atual: "aba" branca elevada dentro da pílula do menu (estilo segmented control).
  "aria-[current=page]:bg-white aria-[current=page]:text-brand-800 aria-[current=page]:shadow-[var(--shadow-soft)]";

/** Seção atual: página exata ou subpágina (/tratamentos/x marca "Tratamentos"). */
export function isActivePath(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
