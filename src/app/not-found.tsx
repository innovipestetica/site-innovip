import Link from "next/link";
import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = {
  title: "Página não encontrada",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main
      id="conteudo"
      className="section container-prose flex flex-1 flex-col items-center justify-center text-center"
      data-page-type="not_found"
      data-page-sensitive="false"
    >
      <Link href="/" aria-label="Innovip — página inicial" className="rounded-full">
        <Logo size={88} alt="" />
      </Link>
      <p className="eyebrow mt-6">Erro 404</p>
      <h1 className="title-page mt-3">Não encontramos esta página</h1>
      <p className="lead mt-4 max-w-md">
        O endereço pode ter mudado ou a página não está mais disponível. Veja nossos tratamentos ou fale com a equipe.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/tratamentos" className="btn btn-primary">Ver tratamentos</Link>
        {/* /agendar-avaliacao redireciona para o destino das Configurações. */}
        <Link href="/agendar-avaliacao" prefetch={false} className="btn btn-secondary" data-cta="evaluation" data-cta-target="link" data-cta-location="not_found">
          Agendar avaliação
        </Link>
      </div>
      <Link href="/" className="mt-6 inline-flex min-h-11 items-center text-sm font-semibold text-brand-800 underline underline-offset-4 hover:text-brand-700">
        Ir para a página inicial
      </Link>
    </main>
  );
}
