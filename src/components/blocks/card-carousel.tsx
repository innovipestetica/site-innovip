"use client";

import { useId, useSyncExternalStore, type ReactNode } from "react";
import { useCarousel } from "./use-carousel";
import { ChevronIcon, PauseIcon, carouselControl } from "./carousel-controls";

/**
 * Carrossel de cartões: 3 por vez no computador, 2 no tablet e 1 no celular,
 * avançando um cartão por vez na ordem cadastrada.
 * Acessibilidade (WCAG 2.2.2): ver useCarousel (passagem automática só com
 * `autoplay`, botão de pausar, pausa em hover/foco/aba oculta, nada passa
 * sozinho para quem pede menos movimento). Cartões fora da vista ficam `inert`.
 * Sem JavaScript, aparecem os primeiros cartões (o restante pede JS).
 */
const QUERIES = ["(min-width: 1024px)", "(min-width: 768px)"] as const;

function subscribeWidth(cb: () => void) {
  const mqs = QUERIES.map((q) => window.matchMedia(q));
  mqs.forEach((m) => m.addEventListener("change", cb));
  return () => mqs.forEach((m) => m.removeEventListener("change", cb));
}
const perViewSnapshot = () => (window.matchMedia(QUERIES[0]).matches ? 3 : window.matchMedia(QUERIES[1]).matches ? 2 : 1);

export function CardCarousel({
  items,
  label,
  autoplay,
  intervalSeconds,
  itemLabel = "Item",
}: {
  items: ReactNode[];
  label: string;
  autoplay: boolean;
  intervalSeconds: number;
  /** Ex.: "Etapa", "Imagem" — usado em "Etapa 2 de 6". */
  itemLabel?: string;
}) {
  const count = items.length;
  const perView = Math.min(useSyncExternalStore(subscribeWidth, perViewSnapshot, () => 3), Math.max(count, 1));
  const maxIndex = Math.max(0, count - perView);
  const c = useCarousel({ positions: maxIndex + 1, autoplay, intervalSeconds });
  const current = c.index;
  const regionId = useId();

  if (count === 0) return null;

  return (
    <section aria-roledescription="carrossel" aria-label={label} className="relative" {...c.rootProps}>
      <div className="-mx-2 overflow-hidden py-3">
        {/* div (não ul/li): os itens têm papel "group" de slide, o que quebraria a lista. */}
        <div
          id={regionId}
          aria-live={c.live}
          className={`flex transition-transform duration-500 ease-out motion-reduce:transition-none ${c.movable ? "" : "justify-center"}`}
          style={{ transform: `translateX(-${(current * 100) / perView}%)` }}
        >
          {items.map((item, i) => {
            const visible = i >= current && i < current + perView;
            return (
              <div
                key={i}
                role="group"
                aria-roledescription="item"
                aria-label={`${itemLabel} ${i + 1} de ${count}`}
                aria-hidden={!visible}
                inert={!visible}
                className="flex w-full shrink-0 px-2 md:w-1/2 lg:w-1/3"
              >
                {item}
              </div>
            );
          })}
        </div>
      </div>

      {c.movable ? (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {c.canAutoplay ? (
            <button type="button" className={carouselControl} onClick={c.togglePause}
              aria-label={c.userPaused ? "Continuar a passagem automática" : "Pausar a passagem automática"}>
              <PauseIcon paused={c.userPaused} />
            </button>
          ) : null}
          <button type="button" className={carouselControl} aria-controls={regionId} aria-label="Anterior" onClick={c.prev}>
            <ChevronIcon dir="left" />
          </button>
          <ul className="flex items-center">
            {Array.from({ length: maxIndex + 1 }, (_, i) => (
              <li key={i}>
                <button type="button" aria-controls={regionId} onClick={() => c.go(i)}
                  aria-label={`Mostrar a partir de ${itemLabel.toLowerCase()} ${i + 1}`}
                  aria-current={i === current ? "true" : undefined}
                  className="group flex size-11 items-center justify-center">
                  <span aria-hidden="true" className={`block h-2.5 rounded-full transition-all ${i === current ? "w-6 bg-brand-700" : "w-2.5 bg-brand-300 group-hover:bg-brand-500"}`} />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className={carouselControl} aria-controls={regionId} aria-label="Próximo" onClick={c.next}>
            <ChevronIcon dir="right" />
          </button>
        </div>
      ) : null}
    </section>
  );
}
