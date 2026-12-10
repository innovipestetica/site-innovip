"use client";

import { useEffect, useRef, useState } from "react";

export function youtubeId(value: string): string | null {
  const trimmed = value.trim();
  let id: string | null = null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.hostname === "youtu.be") id = url.pathname.split("/").filter(Boolean)[0] ?? null;
    else if (url.hostname === "youtube.com" || url.hostname.endsWith(".youtube.com")) {
      if (url.pathname === "/watch") id = url.searchParams.get("v");
      else {
        const parts = url.pathname.split("/").filter(Boolean);
        if (["embed", "shorts", "live"].includes(parts[0] ?? "")) id = parts[1] ?? null;
      }
    }
  } catch {
    return null;
  }
  return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
}

/**
 * Vídeo do YouTube em "fachada": até a pessoa pedir, só a miniatura e um
 * botão de reproduzir (nenhum script, cookie ou iframe do YouTube). No
 * clique, cria o player (youtube-nocookie) já tocando, com som e com os
 * controles do próprio YouTube (pausar, volume, tela cheia).
 * Sem JavaScript, o botão é um link para o vídeo no YouTube.
 */
export function YoutubeVideo({ url, title, aspect = "16:9" }: {
  url: string;
  title?: string;
  aspect?: "16:9" | "9:16" | "1:1";
}) {
  const id = youtubeId(url);
  const [active, setActive] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Leva o foco ao player criado (quem usa teclado continua de onde estava).
  useEffect(() => {
    if (active) iframeRef.current?.focus();
  }, [active]);

  if (!id) return null;
  const label = title || "Vídeo do YouTube";
  const ratio = aspect === "9:16" ? "aspect-[9/16] max-w-md" : aspect === "1:1" ? "aspect-square max-w-2xl" : "aspect-video max-w-5xl";
  const wrapper = `relative mx-auto w-full overflow-hidden rounded-[var(--radius-card)] bg-night shadow-[var(--shadow-card)] ${ratio}`;

  if (active) {
    const params = new URLSearchParams({ rel: "0", playsinline: "1", autoplay: "1" });
    return (
      <div className={wrapper}>
        <iframe ref={iframeRef} className="absolute inset-0 h-full w-full" src={`https://www.youtube-nocookie.com/embed/${id}?${params}`}
          title={label} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      </div>
    );
  }

  return (
    <div className={wrapper}>
      {/* Miniatura pública do YouTube (fora da biblioteca de mídia). */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" width={480} height={360} loading="lazy" decoding="async"
        className="absolute inset-0 h-full w-full object-cover" />
      <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-night/70 via-night/10 to-night/20" />
      <a
        href={`https://www.youtube.com/watch?v=${id}`}
        onClick={(e) => {
          e.preventDefault();
          setActive(true);
        }}
        aria-label={`Reproduzir vídeo: ${label}`}
        className="group absolute inset-0 flex flex-col items-center justify-center gap-3 text-white focus-visible:outline-4 focus-visible:outline-offset-[-4px] focus-visible:outline-white"
      >
        <span aria-hidden="true"
          className="grid size-16 place-items-center rounded-full bg-surface/95 text-brand-800 shadow-lg ring-1 ring-gold-300 transition-transform duration-200 group-hover:scale-105 sm:size-20 motion-reduce:transition-none">
          <svg viewBox="0 0 24 24" className="ml-1 size-7 sm:size-8" fill="currentColor" focusable="false"><path d="M8 5.5v13l10.5-6.5z" /></svg>
        </span>
        {title ? <span aria-hidden="true" className="max-w-[85%] text-center text-sm font-semibold drop-shadow sm:text-base">{title}</span> : null}
      </a>
    </div>
  );
}
