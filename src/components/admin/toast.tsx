"use client";

import { useSyncExternalStore } from "react";

/**
 * Avisos rápidos do painel ("Salvo", "Imagem enviada"). Ficam no layout,
 * fora dos formulários: não somem quando a página é atualizada após salvar.
 * Lidos por leitores de tela (aria-live). Erros continuam também junto
 * ao campo/formulário; o aviso é um reforço.
 */

export type ToastTone = "success" | "error" | "info";
type Toast = { id: number; tone: ToastTone; text: string };

let toasts: Toast[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const EMPTY: Toast[] = [];

function emit() {
  for (const l of listeners) l();
}

export function toast(text: string, tone: ToastTone = "success", ms = tone === "error" ? 7000 : 3500) {
  const id = ++seq;
  toasts = [...toasts.slice(-3), { id, tone, text }];
  emit();
  window.setTimeout(() => dismiss(id), ms);
}

function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

const STYLE: Record<ToastTone, string> = {
  success: "border-success/30 bg-success-bg text-success",
  error: "border-danger/30 bg-danger-bg text-danger",
  info: "border-brand-300 bg-brand-50 text-brand-900",
};

export function Toaster() {
  const list = useSyncExternalStore(subscribe, () => toasts, () => EMPTY);
  const polite = list.filter((t) => t.tone !== "error");
  const urgent = list.filter((t) => t.tone === "error");
  const render = (items: Toast[]) =>
    items.map((t) => (
      <div key={t.id} className={`pointer-events-auto flex items-start gap-3 rounded-[var(--radius-control)] border px-4 py-3 text-sm font-semibold shadow-lg ${STYLE[t.tone]}`}>
        <span className="flex-1">{t.text}</span>
        <button type="button" onClick={() => dismiss(t.id)} className="-my-1 -mr-2 min-h-8 min-w-8 rounded opacity-70 hover:opacity-100" aria-label="Fechar aviso">
          <span aria-hidden="true">×</span>
        </button>
      </div>
    ));
  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-3 z-50 flex flex-col items-end gap-2 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-96">
      <div aria-live="polite" role="status" className="flex w-full flex-col gap-2">{render(polite)}</div>
      <div aria-live="assertive" role="alert" className="flex w-full flex-col gap-2">{render(urgent)}</div>
    </div>
  );
}
