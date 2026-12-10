"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { MenuIcon, WhatsappIcon } from "@/components/brand/icons";
import { isActivePath } from "./nav-styles";

type Item = { label: string; href: string };

type Cta = { href: string; label: string; mode: string } | null;

/**
 * Menu móvel: botão com aria-expanded/aria-controls, Escape fecha e devolve
 * o foco, primeiro link recebe foco ao abrir, fecha ao navegar.
 * Painel abaixo do cabeçalho fixo, com links grandes e o CTA no fim.
 */
export function MobileNav({ items, cta }: { items: Item[]; cta: Cta }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Fecha ao trocar de página.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (items.length === 0) return null;

  return (
    <div className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-line bg-white px-3.5 text-sm font-semibold text-brand-800 transition-[background-color,border-color,transform] duration-200 hover:bg-brand-50 active:scale-95 aria-expanded:border-brand-300 aria-expanded:bg-brand-50"
      >
        <MenuIcon open={open} className="size-5" />
        {open ? "Fechar" : "Menu"}
      </button>
      <div
        id={panelId}
        ref={panelRef}
        hidden={!open}
        className="absolute inset-x-2 top-[calc(100%+0.5rem)] z-40 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-[1.5rem] border border-line/70 bg-surface-raised shadow-[var(--shadow-float)] sm:inset-x-4"
      >
        <div className="px-5 pt-2 pb-5">
          <nav aria-label="Principal (celular)">
            <ul className="flex flex-col">
              {items.map((item) => {
                const active = isActivePath(pathname, item.href);
                return (
                  <li key={item.href} className="border-b border-line last:border-b-0">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className="group flex min-h-14 items-center justify-between gap-3 font-display text-lg font-semibold text-ink hover:text-brand-800 aria-[current=page]:text-brand-800"
                    >
                      <span className="flex items-center gap-3">
                        <span aria-hidden="true" className={`h-5 w-0.5 rounded-full ${active ? "bg-gold-500" : "bg-transparent"}`} />
                        {item.label}
                      </span>
                      <span aria-hidden="true" className="text-brand-500 transition-transform group-hover:translate-x-0.5">›</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          {cta ? (
            <a href={cta.href} target="_blank" rel="noopener noreferrer" data-cta="evaluation" data-cta-target={cta.mode} data-cta-location="mobile_menu"
              className="btn btn-primary btn-lg mt-4 w-full">
              {cta.mode === "whatsapp" ? <WhatsappIcon className="size-5" /> : null}
              {cta.label}<span className="sr-only"> (abre em nova aba)</span>
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
