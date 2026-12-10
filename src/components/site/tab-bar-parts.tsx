import Link from "next/link";
import type { ReactNode } from "react";
import { isActivePath } from "./nav-styles";

/**
 * Peças da barra de abas do celular (sem "use client"): a lista é a mesma no
 * HTML do servidor (fallback do Suspense, sem aba marcada) e no cliente
 * (com a aba atual marcada via usePathname, em tab-bar.tsx).
 */

export type TabIcon = "home" | "sparkle" | "book" | "tag" | "chat" | "info" | "dot";
export type Tab = { label: string; href: string; icon: TabIcon };

const ICON_BY_PATH: Record<string, TabIcon> = {
  "/": "home",
  "/tratamentos": "sparkle",
  "/blog": "book",
  "/promocoes": "tag",
  "/contato": "chat",
  "/a-innovip": "info",
  "/sobre": "info",
  "/resultados": "sparkle",
};

/** Só links internos ("/x", nunca "//x" nem externos) viram abas. */
function isInternal(href: string): boolean {
  return href.startsWith("/") && !href.startsWith("//");
}

/**
 * Abas: "Início" + até `max` links internos do menu principal (na ordem do
 * menu). O botão "Agendar" entra no meio (tabBarCtaIndex).
 */
export function tabBarItems(nav: { label: string; href: string }[], max = 3): Tab[] {
  const tabs: Tab[] = [{ label: "Início", href: "/", icon: "home" }];
  for (const item of nav) {
    if (tabs.length > max) break;
    if (!isInternal(item.href) || item.href === "/" || tabs.some((t) => t.href === item.href)) continue;
    tabs.push({ label: item.label, href: item.href, icon: ICON_BY_PATH[item.href.split(/[?#]/)[0]!] ?? "dot" });
  }
  return tabs;
}

/** Posição do botão central entre as abas (3 abas → depois da 2ª). */
export function tabBarCtaIndex(tabCount: number): number {
  return Math.ceil(tabCount / 2);
}

/** "Agendar avaliação" → visível "Agendar", resto só para leitor de tela. */
export function splitCtaLabel(label: string): { short: string; rest: string } {
  const i = label.trim().indexOf(" ");
  return i === -1 ? { short: label.trim(), rest: "" } : { short: label.trim().slice(0, i), rest: label.trim().slice(i) };
}

export function TabGlyph({ icon, className = "size-6" }: { icon: TabIcon; className?: string }) {
  const paths: Record<TabIcon, ReactNode> = {
    home: <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.5H9v5.5H5.5A1.5 1.5 0 0 1 4 19z" />,
    sparkle: <path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1L5 10.5l5.1-1.9zM18.5 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />,
    book: <path d="M5 4.5h9.5A2.5 2.5 0 0 1 17 7v13H7.5A2.5 2.5 0 0 1 5 17.5zM5 17.5A2.5 2.5 0 0 1 7.5 15H17M9 8.5h4.5" />,
    tag: <path d="M3.5 12.2V4.5h7.7l9.3 9.3-7.7 7.7zM8 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2z" />,
    chat: <path d="M4.5 18.5V6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8.5zM8.5 9.5h7M8.5 12.5h4.5" />,
    info: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.6v.4" />,
    dot: <path d="M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />,
  };
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {paths[icon]}
    </svg>
  );
}

/**
 * Lista de abas. `pathname` null (HTML do servidor/sem JS): nenhuma marcada.
 * Contraste: inativas em muted (#55625e) sobre o vidro a 85% ≥ 4.8:1 mesmo
 * com conteúdo escuro atrás; ativa em brand-800.
 */
export function TabBarList({ tabs, cta, pathname }: { tabs: Tab[]; cta: ReactNode; pathname: string | null }) {
  const at = tabBarCtaIndex(tabs.length);
  const cells: ReactNode[] = tabs.map((t) => {
    const active = pathname !== null && isActivePath(pathname, t.href);
    return (
      <li key={t.href} className="min-w-0">
        <Link
          href={t.href}
          aria-current={active ? "page" : undefined}
          className="group flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[0.6875rem] font-semibold text-muted transition-colors hover:text-brand-800 aria-[current=page]:text-brand-800"
        >
          <span className="grid h-7 w-12 place-items-center rounded-full transition-[background-color,transform] duration-200 group-active:scale-90 group-aria-[current=page]:bg-brand-100">
            <TabGlyph icon={t.icon} className="size-[1.375rem]" />
          </span>
          <span className="max-w-full truncate">{t.label}</span>
        </Link>
      </li>
    );
  });
  if (cta) cells.splice(at, 0, <li key="__cta" className="flex min-w-0 justify-center">{cta}</li>);
  return (
    <ul className="grid items-end" style={{ gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))` }}>
      {cells}
    </ul>
  );
}
