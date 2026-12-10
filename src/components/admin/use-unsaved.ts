"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent } from "react";
import { confirmDialog } from "./dialog";

/**
 * Proteção contra perder o que foi digitado:
 * - fechar/recarregar a aba: aviso nativo do navegador (beforeunload);
 * - clicar num link interno do painel: confirmação dentro da página.
 */
export function useUnsavedChangesGuard(dirty: boolean, opts: { hasLocalDraft?: boolean } = {}) {
  const extra = opts.hasLocalDraft ? " O que não foi salvo fica guardado só como rascunho local neste navegador." : "";
  const router = useRouter();
  const navigate = useEffectEvent((href: string) => router.push(href));

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      e.preventDefault();
      e.stopPropagation();
      void confirmDialog(`Há alterações não salvas nesta página. Sair mesmo assim?${extra}`, {
        confirmLabel: "Sair sem salvar",
        cancelLabel: "Continuar editando",
        danger: true,
      }).then((leave) => {
        if (leave) navigate(`${url.pathname}${url.search}${url.hash}`);
      });
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, extra]);
}

/** Ctrl+S / Cmd+S salva (em vez de "salvar página" do navegador). */
export function useSaveShortcut(onSave: () => void) {
  const save = useEffectEvent(onSave);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
