"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useCarousel } from "./use-carousel";
import { ChevronIcon, PauseIcon, carouselControl } from "./carousel-controls";

/**
 * Carrossel de banners acessível (WCAG 2.2.2 — pausar conteúdo em movimento):
 * - passagem automática, pausa (botão, hover, foco, aba oculta), menos
 *   movimento, teclado e toque: ver useCarousel;
 * - setas e indicadores ("Banner 2 de 4") com alvos de 44 px;
 * - banners fora da tela ficam `inert` e ocultos para leitores de tela;
 * - sem JavaScript, o primeiro banner aparece (HTML do servidor).
 */
export function BannerCarousel({
  slides,
  label,
  autoplay,
  intervalSeconds,
}: {
  slides: ReactNode[];
  label: string;
  autoplay: boolean;
  intervalSeconds: number;
}) {
  const count = slides.length;
  const c = useCarousel({ positions: count, autoplay, intervalSeconds });
  const index = c.index;
  const regionId = useId();
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  // Altura do banner visível (banners com formatos diferentes não deixam espaço vazio).
  const [height, setHeight] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = slideRefs.current[index];
    if (!el) return;
    const update = () => setHeight(el.offsetHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [index]);

  if (count === 0) return null;

  return (
    <section aria-roledescription="carrossel" aria-label={label} className="relative w-full" {...c.rootProps}>
      <div
        className="overflow-hidden transition-[height] duration-500 ease-out motion-reduce:transition-none sm:rounded-[var(--radius-card)] sm:shadow-[var(--shadow-card)]"
        style={height ? { height } : undefined}
      >
        <div
          id={regionId}
          aria-live={c.live}
          className="flex items-start transition-transform duration-500 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {slides.map((slide, i) => (
            <div
              key={i}
              ref={(el) => {
                slideRefs.current[i] = el;
              }}
              role="group"
              aria-roledescription="banner"
              aria-label={`${i + 1} de ${count}`}
              aria-hidden={i !== index}
              inert={i !== index}
              className="w-full shrink-0"
            >
              {slide}
            </div>
          ))}
        </div>
      </div>

      {c.movable ? (
        // Controles abaixo da imagem: não cobrem o texto do banner.
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 px-3">
          {c.canAutoplay ? (
            <button
              type="button"
              className={carouselControl}
              aria-label={c.userPaused ? "Continuar a passagem dos banners" : "Pausar a passagem dos banners"}
              onClick={c.togglePause}
            >
              <PauseIcon paused={c.userPaused} />
            </button>
          ) : null}
          <button type="button" className={carouselControl} aria-controls={regionId} aria-label="Banner anterior" onClick={c.prev}>
            <ChevronIcon dir="left" />
          </button>
          <ul className="flex items-center">
            {slides.map((_, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-controls={regionId}
                  aria-label={`Mostrar banner ${i + 1} de ${count}`}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => c.go(i)}
                  className="group flex size-11 items-center justify-center"
                >
                  <span aria-hidden="true" className={`block h-2.5 rounded-full transition-all ${i === index ? "w-6 bg-brand-700" : "w-2.5 bg-brand-300 group-hover:bg-brand-500"}`} />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className={carouselControl} aria-controls={regionId} aria-label="Próximo banner" onClick={c.next}>
            <ChevronIcon dir="right" />
          </button>
        </div>
      ) : null}
    </section>
  );
}
