import { WhatsappIcon } from "@/components/brand/icons";
import type { EvaluationTarget } from "@/lib/cms/settings";

/**
 * Botão/link de "Agendar avaliação" com o destino das Configurações
 * públicas (WhatsApp ou link externo), em nova aba com rel="noopener noreferrer".
 * Sem destino configurado não renderiza nada (nada de link quebrado).
 * `showIcon`: mostra o ícone do WhatsApp quando o destino é o WhatsApp.
 */
export function EvaluationLink({
  target,
  className,
  location,
  children,
  showIcon = false,
}: {
  target: EvaluationTarget | null;
  className?: string;
  location: string;
  children?: React.ReactNode;
  showIcon?: boolean;
}) {
  if (!target) return null;
  const label = children ?? target.label;
  return (
    <a
      href={target.href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      data-cta="evaluation"
      data-cta-target={target.mode}
      data-cta-location={location}
    >
      {showIcon && target.mode === "whatsapp" ? <WhatsappIcon className="size-5 shrink-0" /> : null}
      {label}
      <span className="sr-only"> (abre em nova aba)</span>
    </a>
  );
}
