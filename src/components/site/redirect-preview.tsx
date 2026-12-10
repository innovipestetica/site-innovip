"use client";

import { useEffect } from "react";

export function RedirectPreview({ target, sourcePath }: { target: string; sourcePath: string }) {
  useEffect(() => {
    const payload = JSON.stringify({
      sourcePath,
      target,
      query: window.location.search,
      referrer: document.referrer || null,
    });
    navigator.sendBeacon("/api/redirect-events", new Blob([payload], { type: "application/json" }));
    window.location.replace(target);
  }, [sourcePath, target]);
  return (
    <main id="conteudo" className="section container-prose grid min-h-[50vh] place-items-center text-center">
      <div role="status">
        <span aria-hidden="true" className="mx-auto mb-4 block size-8 animate-spin rounded-full border-2 border-brand-100 border-t-brand-700" />
        <p className="font-display text-lg font-semibold text-brand-800">Abrindo o destino…</p>
        <p className="mt-2 text-sm text-muted">Se não abrir automaticamente, <a className="inline-flex min-h-11 items-center font-semibold text-brand-800 underline underline-offset-4" href={target}>toque aqui</a>.</p>
      </div>
    </main>
  );
}
