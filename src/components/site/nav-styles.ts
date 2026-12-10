/**
 * Estilos e regra de "seção atual" do menu, num módulo comum (sem
 * "use client"): o cabeçalho (servidor) usa a classe no fallback do Suspense
 * e os componentes de cliente usam a mesma classe e a mesma regra.
 */
export const NAV_LINK_CLASS =
  "relative inline-flex min-h-11 items-center rounded-[var(--radius-control)] px-2.5 text-sm font-semibold text-ink transition-colors hover:bg-brand-50 hover:text-brand-800 lg:px-3 " +
  // Seção atual: texto verde e um traço dourado sob o rótulo.
  "aria-[current=page]:text-brand-800 after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:rounded-full after:bg-gold-500 after:opacity-0 after:transition-opacity aria-[current=page]:after:opacity-100";

/** Seção atual: página exata ou subpágina (/tratamentos/x marca "Tratamentos"). */
export function isActivePath(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
