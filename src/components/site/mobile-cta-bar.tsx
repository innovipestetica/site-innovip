import { getPublicSettings } from "@/lib/cms/public-data";
import { evaluationTarget } from "@/lib/cms/settings";
import { EvaluationLink } from "./evaluation-link";

/**
 * Celular: botão "Agendar avaliação" sempre à mão no pé da tela.
 * Some a partir de md (o cabeçalho já mostra o botão). Fica em z-20, abaixo
 * do banner de cookies (z-50), que a cobre enquanto estiver aberto.
 * O espaçador (mesma altura da barra, com a cor do rodapé) evita que a barra
 * cubra o fim do rodapé sem deixar uma faixa clara solta no fim da página.
 */
export async function MobileCtaBar() {
  const evaluation = evaluationTarget(await getPublicSettings());
  if (!evaluation) return null;
  return (
    <>
      <div aria-hidden="true" className="h-[calc(4.5rem+env(safe-area-inset-bottom))] bg-brand-900 md:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line/70 bg-surface-raised/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-12px_rgb(24_63_53/0.28)] backdrop-blur-md md:hidden">
        <EvaluationLink
          target={evaluation}
          location="mobile_bar"
          showIcon
          className="btn btn-primary w-full min-h-12 text-base"
        />
      </div>
    </>
  );
}
