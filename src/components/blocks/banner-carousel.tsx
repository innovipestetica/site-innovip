"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useCarousel } from "./use-carousel";
import { ChevronIcon, PauseIcon, glassControl } from "./carousel-controls";

/**
 * Carrossel de banners acessível (WCAG 2.2.2 — pausar conteúdo em movimento):
 * - passagem automática, pausa (botão, hover, foco, aba oculta), menos
 *   movimento, teclado e toque: ver useCarousel;
 * - setas e indicadores ("Banner 2 de 4") com alvos de 44 px, num grupo em
 *   vidro fosco abaixo da imagem (não cobrem o texto do banner);
 * - indicador em pílula: a ativa "enche" no tempo da passagem automática;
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
        className="overflow-hidden rounded-[1.25rem] bg-brand-50 shadow-[var(--shadow-float)] ring-1 ring-brand-900/5 transition-[height] duration-500 ease-out motion-reduce:transition-none sm:rounded-[var(--radius-sheet)]"
        style={height ? { height } : undefined}
      >
        <div
          id={regionId}
          aria-live={c.live}
          className="flex items-start transition-transform duration-500 ease-[var(--ease-app)] motion-reduce:transition-none"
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
        // Controles abaixo da imagem, num grupo em vidro: não cobrem o texto do banner.
        <div className="mt-3 flex justify-center">
          <div className="glass inline-flex items-center rounded-full p-0.5 shadow-[var(--shadow-soft)]">
            {c.canAutoplay ? (
              <button
                type="button"
                className={glassControl}
                aria-label={c.userPaused ? "Continuar a passagem dos banners" : "Pausar a passagem dos banners"}
                onClick={c.togglePause}
              >
                <PauseIcon paused={c.userPaused} />
              </button>
            ) : null}
            <button type="button" className={glassControl} aria-controls={regionId} aria-label="Banner anterior" onClick={c.prev}>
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
                    <span aria-hidden="true"
                      className={`relative block h-2 overflow-hidden rounded-full transition-all duration-300 ease-[var(--ease-app)] ${i === index ? "w-7 bg-brand-300" : "w-2 bg-brand-300/80 group-hover:bg-brand-500"}`}>
                      {i === index ? (
                        // Passando sozinho: a pílula enche no intervalo; parado: cheia.
                        <span
                          key={`${index}-${c.running}`}
                          className="absolute inset-0 origin-left rounded-full bg-brand-700"
                          style={c.running ? { animation: `carousel-progress ${intervalSeconds}s linear both` } : undefined}
                        />
                      ) : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className={glassControl} aria-controls={regionId} aria-label="Próximo banner" onClick={c.next}>
              <ChevronIcon dir="right" />
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
