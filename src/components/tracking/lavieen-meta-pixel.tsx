"use client";

import { useEffect, useSyncExternalStore } from "react";
import { parseConsent } from "@/lib/consent/consent";
import { consentStore } from "@/lib/consent/tracking-client";

const PIXEL_ID = "2080793425893775";

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };
declare global {
  interface Window { fbq?: Fbq; _fbq?: Fbq }
}

/** Carrega o fbevents.js uma única vez (snippet oficial da Meta, sem inline script). */
function loadPixel() {
  if (window.fbq) return;
  const fbq: Fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue!.push(args);
  };
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  window.fbq = fbq;
  if (!window._fbq) window._fbq = fbq;
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(s);
  fbq("init", PIXEL_ID);
}

const WHATSAPP_HOST = /(^|\.)(wa\.me|api\.whatsapp\.com|whatsapp\.com)$/i;

/**
 * Pixel da Meta das landing pages da campanha Lavieen.
 * LGPD: só carrega depois que o visitante aceita cookies de MARKETING no
 * banner (o mesmo consentimento do GTM). O clique no WhatsApp só é contado
 * enquanto esta landing estiver aberta (o ouvinte sai ao trocar de página).
 */
export function LavieenMetaPixel() {
  const raw = useSyncExternalStore(consentStore.subscribe, consentStore.getSnapshot, consentStore.getServerSnapshot);
  const marketing = parseConsent(raw)?.marketing ?? false;

  useEffect(() => {
    if (!marketing) return;
    loadPixel();
    window.fbq?.("track", "PageView");
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a");
      if (link && WHATSAPP_HOST.test(link.hostname)) window.fbq?.("track", "Contact");
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [marketing]);

  return null;
}
