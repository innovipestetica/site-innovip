"use client";

import Link from "next/link";
import { useEffect } from "react";

// Nunca exibe a mensagem técnica ou o stack trace ao visitante.
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Só o código (digest) vai ao console/logs; nada técnico aparece ao visitante.
  useEffect(() => {
    console.error("Erro na página", error.digest ?? error.name);
  }, [error]);
  return (
    <main
      id="conteudo"
      className="section container-prose flex flex-1 flex-col items-center justify-center text-center"
    >
      <p className="eyebrow">Erro inesperado</p>
      <h1 className="title-page mt-3">Algo deu errado por aqui</h1>
      <p className="lead mt-4 max-w-md">
        Tente novamente em instantes. Se o problema continuar, volte à página
        inicial ou fale com a equipe.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn btn-primary">
          Tentar novamente
        </button>
        <Link href="/tratamentos" className="btn btn-secondary">
          Ver tratamentos
        </Link>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-x-6 text-sm font-semibold text-brand-800">
        <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-brand-700">
          Página inicial
        </Link>
        <Link href="/agendar-avaliacao" prefetch={false} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-brand-700"
          data-cta="evaluation" data-cta-target="link" data-cta-location="error_page">
          Agendar avaliação
        </Link>
      </div>
    </main>
  );
}
