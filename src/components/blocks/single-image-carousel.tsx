"use client";

import { useId } from "react";
import { useCarousel } from "./use-carousel";
import { ChevronIcon, PauseIcon } from "./carousel-controls";

export type SingleImageSlide = {
  url: string;
  srcSet?: string;
  alt: string;
  width?: number;
  height?: number;
};

/**
 * Uma imagem por vez (página da campanha). Mesmas regras dos outros
 * carrosséis (useCarousel): pausa em hover/foco/aba oculta, nada passa
 * sozinho com "reduzir movimento", botão de pausar, teclado e toque.
 * Estrutura: <img>, as duas setas como filhos diretos (estilizadas também
 * pelo `className` de quem usa) e uma barra <ul> com pausa e indicadores.
 */
export function SingleImageCarousel({
  slides,
  autoplay = true,
  intervalSeconds = 5,
  className,
}: {
  slides: SingleImageSlide[];
  autoplay?: boolean;
  intervalSeconds?: number;
  className?: string;
}) {
  const c = useCarousel({ positions: slides.length, autoplay, intervalSeconds });
  const imageId = useId();
  if (!slides.length) return null;
  const slide = slides[c.index] ?? slides[0]!;
  const arrow =
    "absolute top-[calc(50%-1.375rem)] z-10 grid size-11 place-items-center rounded-full border border-white/40 bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/70";
  const pill = "grid size-11 place-items-center rounded-full text-white";

  return (
    <div
      className={`relative overflow-hidden ${className ?? ""}`}
      role="region"
      aria-roledescription="carrossel"
      aria-label="Imagens"
      {...c.rootProps}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img id={imageId} src={slide.url} srcSet={slide.srcSet} sizes="(max-width: 760px) calc(100vw - 40px), 520px" alt={slide.alt}
        width={slide.width} height={slide.height} loading="lazy" decoding="async"
        className="h-full w-full object-cover" />
      {c.movable ? (
        <>
          <p className="sr-only" aria-live={c.live}>{`Imagem ${c.index + 1} de ${slides.length}`}</p>
          <button type="button" className={`${arrow} left-3`} aria-controls={imageId} aria-label="Imagem anterior" onClick={c.prev}>
            <ChevronIcon dir="left" />
          </button>
          <button type="button" className={`${arrow} right-3`} aria-controls={imageId} aria-label="Próxima imagem" onClick={c.next}>
            <ChevronIcon dir="right" />
          </button>
          {/* <ul>, não <div>: alvos de 44 px (o CSS antigo da campanha reduzia "> div button" a 8 px). */}
          <ul className="absolute inset-x-0 bottom-2 z-10 flex items-center justify-center" aria-label="Escolher imagem">
            {c.canAutoplay ? (
              <li className="mr-1">
                <button type="button" className={`${pill} bg-black/55 backdrop-blur-sm hover:bg-black/70`} onClick={c.togglePause}
                  aria-label={c.userPaused ? "Continuar a passagem das imagens" : "Pausar a passagem das imagens"}>
                  <PauseIcon paused={c.userPaused} />
                </button>
              </li>
            ) : null}
            {slides.map((item, i) => (
              <li key={`${item.url}-${i}`}>
                <button type="button" className={`group ${pill}`} aria-controls={imageId} aria-label={`Ver imagem ${i + 1} de ${slides.length}`}
                  aria-current={i === c.index ? "true" : undefined} onClick={() => c.go(i)}>
                  <span aria-hidden="true"
                    className={`block h-2.5 rounded-full shadow-[0_0_0_1px_rgb(0_0_0/0.35)] transition-all ${i === c.index ? "w-6 bg-white" : "w-2.5 bg-white/60 group-hover:bg-white/85"}`} />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
