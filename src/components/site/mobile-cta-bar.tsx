import { Suspense } from "react";
import { WhatsappIcon } from "@/components/brand/icons";
import { getNavigation } from "@/lib/cms/navigation";
import { getPublicSettings } from "@/lib/cms/public-data";
import { evaluationTarget } from "@/lib/cms/settings";
import { EvaluationLink } from "./evaluation-link";
import { TabBar } from "./tab-bar";
import { TabBarList, splitCtaLabel, tabBarItems } from "./tab-bar-parts";

/**
 * Celular: barra de abas estilo app (Início + links do menu) com o botão
 * central "Agendar" em destaque (destino das Configurações públicas).
 * - vidro fosco flutuante, respeita a área segura (safe-area) do aparelho;
 * - z-20: abaixo do banner de cookies (z-50), que a cobre enquanto aberto;
 * - o espaçador (altura da barra, com a cor do rodapé) evita que a barra
 *   cubra o fim do rodapé;
 * - aba atual com aria-current (usePathname, dentro de Suspense; o fallback
 *   do servidor mostra as mesmas abas, sem marcação).
 * Some a partir de md (o cabeçalho mostra o menu e o botão).
 */
export async function MobileCtaBar() {
  const [settings, nav] = await Promise.all([getPublicSettings(), getNavigation()]);
  const evaluation = evaluationTarget(settings);
  const tabs = tabBarItems(nav);
  if (!evaluation && tabs.length < 2) return null;

  const label = splitCtaLabel(evaluation?.label ?? "");
  const cta = evaluation ? (
    <EvaluationLink
      target={evaluation}
      location="mobile_bar"
      className="group -mt-5 flex min-h-14 flex-col items-center justify-end gap-1 px-1 text-[0.6875rem] font-semibold text-brand-800"
    >
      <span className="grid size-14 place-items-center rounded-full bg-[linear-gradient(160deg,var(--color-brand-700),var(--color-brand-900))] text-white shadow-[0_12px_24px_-10px_rgb(24_63_53/0.7)] ring-4 ring-white/90 transition-transform duration-200 group-active:scale-90">
        {evaluation.mode === "whatsapp" ? (
          <WhatsappIcon className="size-6" />
        ) : (
          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <path d="M5.5 5.5h13a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1zM4.5 9.5h15M8.5 3.5v3M15.5 3.5v3M12 12.5v4M10 14.5h4" />
          </svg>
        )}
      </span>
      <span>
        {label.short}
        {label.rest ? <span className="sr-only">{label.rest}</span> : null}
      </span>
    </EvaluationLink>
  ) : null;

  return (
    <>
      <div aria-hidden="true" className="h-[calc(5.5rem+env(safe-area-inset-bottom))] bg-brand-900 md:hidden" />
      <nav aria-label="Atalhos" className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
        <div className="glass mx-auto max-w-md rounded-[1.75rem] border-line/60 px-1.5 pt-1 pb-0.5 shadow-[0_-4px_12px_-6px_rgb(24_63_53/0.12),0_18px_40px_-16px_rgb(24_63_53/0.45)]">
          <Suspense fallback={<TabBarList tabs={tabs} cta={cta} pathname={null} />}>
            <TabBar tabs={tabs} cta={cta} />
          </Suspense>
        </div>
      </nav>
    </>
  );
}
