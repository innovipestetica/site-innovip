"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FocusEvent, type KeyboardEvent, type TouchEvent } from "react";

/**
 * Estado comum dos carrosséis (banners, cartões e imagem única).
 * Acessibilidade (WCAG 2.2.2 — pausar conteúdo em movimento):
 * - passa sozinho só se `autoplay` e se o sistema NÃO pede menos movimento
 *   (no servidor e antes da hidratação, considera "menos movimento": parado);
 * - pausa em hover, foco dentro do carrossel e aba oculta;
 * - `userPaused`/`togglePause` alimentam o botão visível de pausar/continuar;
 * - setas do teclado (← →) e deslizar no toque (50 px).
 *
 * `positions` = quantas posições existem (banners: nº de banners; cartões:
 * nº de "páginas" possíveis). O índice volta ao início/fim nas pontas.
 */
const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeReducedMotion = (cb: () => void) => {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const reducedMotionSnapshot = () => window.matchMedia(REDUCED).matches;
const subscribeVisibility = (cb: () => void) => {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
};

const SWIPE_PX = 50;

export function useCarousel({ positions, autoplay, intervalSeconds }: { positions: number; autoplay: boolean; intervalSeconds: number }) {
  const [rawIndex, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, reducedMotionSnapshot, () => true);
  const hidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, () => true);
  const touchStart = useRef<number | null>(null);

  const count = Math.max(positions, 1);
  // Se o nº de posições diminuir (ex.: tela maior mostra mais cartões), não passa do fim.
  const index = Math.min(rawIndex, count - 1);
  const movable = positions > 1;
  const go = useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);

  /** Mostrar o botão de pausa: há passagem automática configurada e permitida. */
  const canAutoplay = autoplay && movable && !reducedMotion;
  const playing = canAutoplay && !userPaused;
  /** Passando agora (fora de hover/foco/aba oculta). */
  const running = playing && !hovering && !focusWithin && !hidden;

  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => go(index + 1), intervalSeconds * 1000);
    return () => window.clearTimeout(t);
  }, [running, index, intervalSeconds, go]);

  const rootProps = {
    onMouseEnter: () => setHovering(true),
    onMouseLeave: () => setHovering(false),
    onFocus: () => setFocusWithin(true),
    onBlur: (e: FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusWithin(false);
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (!movable) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
    },
    onTouchStart: (e: TouchEvent<HTMLElement>) => { touchStart.current = e.touches[0]?.clientX ?? null; },
    onTouchEnd: (e: TouchEvent<HTMLElement>) => {
      const start = touchStart.current;
      const end = e.changedTouches[0]?.clientX;
      touchStart.current = null;
      if (start === null || end === undefined || !movable) return;
      if (end - start > SWIPE_PX) go(index - 1);
      else if (start - end > SWIPE_PX) go(index + 1);
    },
  };

  return {
    index,
    go,
    next: () => go(index + 1),
    prev: () => go(index - 1),
    movable,
    canAutoplay,
    userPaused,
    togglePause: () => setUserPaused((v) => !v),
    running,
    /** Mudanças automáticas não são anunciadas; manuais, sim. */
    live: (running ? "off" : "polite") as "off" | "polite",
    rootProps,
  };
}
