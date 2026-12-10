"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { clearDraft, readDraft, writeDraft, type LocalDraft } from "@/lib/admin/local-draft";

/**
 * Rascunho encontrado ao ABRIR a página (lido uma vez por montagem). Ao voltar
 * a uma página mantida pelo Next (Activity) ele pode ser relido; quem usa o
 * hook compara com o que está na tela para não oferecer o próprio rascunho.
 */
const firstRead = new Map<string, string | null>();
const noop = () => () => {};

function snapshot(key: string): string | null {
  if (!firstRead.has(key)) {
    const draft = readDraft(key);
    firstRead.set(key, draft ? JSON.stringify(draft) : null);
  }
  return firstRead.get(key) ?? null;
}

/**
 * Guarda automaticamente o que está sendo digitado no navegador (com pausa de
 * ~1 s) e oferece restaurar ao reabrir a página se o navegador fechou antes
 * de salvar.
 */
export function useLocalDraft<T>(key: string, opts: { value: T; dirty: boolean; baseRevision: number }) {
  const raw = useSyncExternalStore(noop, () => snapshot(key), () => null);
  const [dismissed, setDismissed] = useState(false);
  const { value, dirty, baseRevision } = opts;

  // Relê numa próxima montagem (ex.: página reaberta depois de sair sem salvar).
  useEffect(() => () => void firstRead.delete(key), [key]);

  useEffect(() => {
    if (!dirty) return;
    const t = window.setTimeout(() => writeDraft(key, { baseRevision, savedAt: Date.now(), value }), 900);
    return () => window.clearTimeout(t);
  }, [key, value, dirty, baseRevision]);

  const found: LocalDraft<T> | null = !dismissed && raw ? (JSON.parse(raw) as LocalDraft<T>) : null;

  const discard = useCallback(() => {
    clearDraft(key);
    firstRead.set(key, null);
    setDismissed(true);
  }, [key]);

  return {
    /** Rascunho de uma sessão anterior (até ser restaurado ou descartado). */
    found,
    /** Esconde o aviso sem apagar (ex.: depois de restaurar). */
    dismiss: () => {
      firstRead.set(key, null);
      setDismissed(true);
    },
    /** Apaga o rascunho local (ao salvar ou descartar). */
    discard,
  };
}
