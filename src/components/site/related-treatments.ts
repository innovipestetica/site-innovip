type Treatmentish = { id: string; treatment?: { categoryIds: string[] } };

/**
 * Até `limit` outros tratamentos: primeiro os que compartilham categoria com
 * o atual, depois os demais publicados (mantendo a ordem do catálogo).
 */
export function pickRelatedTreatments<T extends Treatmentish>(current: Treatmentish, all: T[], limit = 3): T[] {
  const cats = new Set(current.treatment?.categoryIds ?? []);
  const others = all.filter((t) => t.id !== current.id);
  const same = others.filter((t) => t.treatment?.categoryIds.some((c) => cats.has(c)));
  const rest = others.filter((t) => !same.includes(t));
  return [...same, ...rest].slice(0, limit);
}
