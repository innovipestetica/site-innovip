/**
 * Rascunho local do editor (localStorage), para recuperar o que foi digitado
 * se o navegador fechar antes de salvar. Fica SÓ neste navegador; nunca vai
 * para o servidor sem a pessoa clicar em Salvar. Removido ao salvar.
 */

const PREFIX = "innovip:painel:rascunho:";
/** Rascunhos mais velhos que isso são descartados. */
export const DRAFT_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

export type LocalDraft<T> = {
  /** Revisão do servidor sobre a qual o rascunho foi feito. */
  baseRevision: number;
  savedAt: number;
  value: T;
};

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function storage(custom?: StorageLike): StorageLike | null {
  if (custom) return custom;
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    // Modo privado/políticas do navegador: sem rascunho local.
    return null;
  }
}

export function draftKey(scope: string, id: string): string {
  return `${PREFIX}${scope}:${id}`;
}

export function readDraft<T>(key: string, now = Date.now(), custom?: StorageLike): LocalDraft<T> | null {
  const s = storage(custom);
  if (!s) return null;
  try {
    const raw = s.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalDraft<T>>;
    if (typeof parsed.savedAt !== "number" || typeof parsed.baseRevision !== "number" || parsed.value === undefined) {
      s.removeItem(key);
      return null;
    }
    if (now - parsed.savedAt > DRAFT_MAX_AGE_MS) {
      s.removeItem(key);
      return null;
    }
    return parsed as LocalDraft<T>;
  } catch {
    return null;
  }
}

export function writeDraft<T>(key: string, draft: LocalDraft<T>, custom?: StorageLike): boolean {
  const s = storage(custom);
  if (!s) return false;
  try {
    s.setItem(key, JSON.stringify(draft));
    return true;
  } catch {
    // Cota cheia: segue sem rascunho local.
    return false;
  }
}

export function clearDraft(key: string, custom?: StorageLike): void {
  try {
    storage(custom)?.removeItem(key);
  } catch {
    // ignora
  }
}
