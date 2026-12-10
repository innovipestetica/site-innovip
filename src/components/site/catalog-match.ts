import { normalizeSearch } from "@/lib/search";

/** Só o necessário para filtrar: os cards são renderizados uma vez no servidor. */
export type CatalogItem = {
  id: string;
  /** Título + resumo já normalizados (sem acento, minúsculas). */
  text: string;
  categories: string[];
  concerns: string[];
};

export type CatalogValues = { q: string; objetivo: string; categoria: string };

/** Itens que passam pelos filtros (mesma regra no servidor e no navegador). */
export function matchCatalog(items: CatalogItem[], values: CatalogValues): CatalogItem[] {
  const q = normalizeSearch(values.q.trim());
  return items.filter(
    (t) =>
      (!values.objetivo || t.concerns.includes(values.objetivo)) &&
      (!values.categoria || t.categories.includes(values.categoria)) &&
      (!q || t.text.includes(q)),
  );
}

/**
 * CSS que esconde os cards fora do filtro na lista renderizada no servidor
 * (`#listId > [data-id]`). Funciona também sem JavaScript: o servidor manda
 * o mesmo <style> calculado a partir do endereço.
 */
export function hiddenCss(listId: string, items: CatalogItem[], visible: CatalogItem[]): string {
  if (visible.length === items.length) return "";
  const shown = new Set(visible.map((v) => v.id));
  const selectors = items
    .filter((i) => !shown.has(i.id) && /^[\w-]+$/.test(i.id))
    .map((i) => `#${listId}>[data-id="${i.id}"]`);
  return selectors.length ? `${selectors.join(",")}{display:none}` : "";
}

