"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { mergeMedia, type MediaOption } from "@/lib/admin/media-types";
import { listMediaLibraryAction } from "@/app/admin/(painel)/midia/actions";

/**
 * Biblioteca de mídia compartilhada pela página: uma imagem enviada pelo
 * diálogo de um campo aparece na hora em TODOS os outros seletores da página
 * (sem recarregar e sem ir à aba Mídia).
 */
type Library = {
  items: MediaOption[];
  /** Acrescenta/atualiza itens (ex.: recém-enviados) no topo. */
  upsert: (items: MediaOption[]) => void;
  /** Busca de novo no servidor (imagens enviadas em outra aba). */
  reload: () => Promise<string | null>;
};

const LibraryContext = createContext<Library | null>(null);

function merge(current: MediaOption[], incoming: MediaOption[]): MediaOption[] {
  const byId = new Map(current.map((m) => [m.id, m]));
  const fresh: MediaOption[] = [];
  for (const m of incoming) {
    if (byId.has(m.id)) byId.set(m.id, mergeMedia(byId.get(m.id)!, m));
    else fresh.push(m);
  }
  return [...fresh, ...current.map((m) => byId.get(m.id)!)];
}

function useLibraryState(initial: MediaOption[]): Library {
  const [items, setItems] = useState(initial);
  const upsert = useCallback((incoming: MediaOption[]) => setItems((cur) => merge(cur, incoming)), []);
  const reload = useCallback(async () => {
    const res = await listMediaLibraryAction();
    if (!res.ok) return res.message;
    setItems(res.data.items);
    return null;
  }, []);
  return useMemo(() => ({ items, upsert, reload }), [items, upsert, reload]);
}

export function MediaLibraryProvider({ initial, children }: { initial: MediaOption[]; children: ReactNode }) {
  const library = useLibraryState(initial);
  return <LibraryContext.Provider value={library}>{children}</LibraryContext.Provider>;
}

/** Garante uma biblioteca: usa a da página ou cria uma só para este trecho. */
export function EnsureMediaLibrary({ initial, children }: { initial: MediaOption[]; children: ReactNode }) {
  const shared = useContext(LibraryContext);
  if (shared) return <>{children}</>;
  return <MediaLibraryProvider initial={initial}>{children}</MediaLibraryProvider>;
}

/**
 * Usa a biblioteca da página, se houver provedor; senão, uma lista local
 * iniciada com `fallback` (formulários soltos, ex.: redirecionamentos).
 */
export function useMediaLibrary(fallback: MediaOption[]): Library {
  const shared = useContext(LibraryContext);
  const local = useLibraryState(fallback);
  return shared ?? local;
}
