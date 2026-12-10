"use client";

import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, type ReactNode } from "react";

/**
 * Diálogo modal do painel com <dialog>.showModal(): o navegador prende o foco
 * dentro dele e torna o resto da página inerte; Esc fecha; o foco volta ao
 * elemento que abriu. Clique fora (no fundo escurecido) também fecha.
 * O conteúdo só é montado enquanto aberto.
 */
export function Modal(props: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
  /** Elemento que recebe o foco ao abrir (padrão: primeiro campo/botão). */
  initialFocusSelector?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const descId = useId();
  const onClose = useEffectEvent(() => props.onClose());
  const focusSelector = props.initialFocusSelector;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (props.open && !dialog.open) {
      opener.current = document.activeElement as HTMLElement | null;
      dialog.showModal();
      const target = focusSelector ? dialog.querySelector<HTMLElement>(focusSelector) : null;
      target?.focus();
    } else if (!props.open && dialog.open) {
      dialog.close();
    }
  }, [props.open, focusSelector]);

  // Página escondida pelo Next (Activity, ao navegar): fecha o diálogo, senão
  // ele continuaria "modal" e deixaria o resto do painel inerte.
  useLayoutEffect(() => {
    const dialog = ref.current;
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const handleClose = () => {
      onClose();
      const back = opener.current;
      opener.current = null;
      if (back && back.isConnected) back.focus();
    };
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, []);

  const width = { sm: "w-[min(94vw,28rem)]", md: "w-[min(94vw,40rem)]", lg: "w-[min(96vw,64rem)]" }[props.size ?? "md"];

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={props.description ? descId : undefined}
      onClick={(e) => {
        // Clique no fundo (fora da caixa) fecha.
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      className={`m-auto max-h-[92vh] ${width} overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface-raised p-0 text-ink shadow-2xl backdrop:bg-black/45`}
    >
      {props.open ? (
        <div className="flex max-h-[92vh] flex-col">
          <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <h2 id={titleId} className="text-lg font-semibold text-brand-800">{props.title}</h2>
              {props.description ? <div id={descId} className="mt-0.5 text-sm text-muted">{props.description}</div> : null}
            </div>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="-mr-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius-control)] text-xl text-muted hover:bg-brand-50 hover:text-ink"
              aria-label="Fechar"
            >
              <span aria-hidden="true">×</span>
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{props.children}</div>
          {props.footer ? (
            <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface px-5 py-3">{props.footer}</footer>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}
