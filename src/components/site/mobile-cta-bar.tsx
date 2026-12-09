import { getPublicSettings } from "@/lib/cms/public-data";
import { evaluationTarget } from "@/lib/cms/settings";
import { EvaluationLink } from "./evaluation-link";

/**
 * Celular: botão "Agendar avaliação" sempre à mão no pé da tela.
 * Some a partir de md (o cabeçalho já mostra o botão). O espaçador evita
 * que a barra cubra o fim do rodapé.
 */
export async function MobileCtaBar() {
  const evaluation = evaluationTarget(await getPublicSettings());
  if (!evaluation) return null;
  return (
    <>
      <div aria-hidden="true" className="h-20 md:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface-raised/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        <EvaluationLink
          target={evaluation}
          location="mobile_bar"
          className="flex min-h-12 w-full items-center justify-center rounded-[var(--radius-control)] bg-brand-700 px-4 font-semibold text-white shadow-sm hover:bg-brand-800"
        />
      </div>
    </>
  );
}
