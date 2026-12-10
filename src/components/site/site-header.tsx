import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { getNavigation } from "@/lib/cms/navigation";
import { getPublicSettings } from "@/lib/cms/public-data";
import { evaluationTarget } from "@/lib/cms/settings";
import { EvaluationLink } from "./evaluation-link";
import { MobileNav } from "./mobile-nav";
import { NavLink } from "./nav-link";
import { NAV_LINK_CLASS } from "./nav-styles";
import styles from "./site-header.module.css";

/**
 * Cabeçalho do site: barra flutuante em vidro fosco (estilo "floating nav"),
 * fixa no topo (sticky), com margem e cantos arredondados; ganha sombra ao
 * rolar (site-header.module.css). `reduced` = campanha: só logo e CTA.
 * A logo tem o nome "INNOVIP" pequeno demais para ler em 64px; por isso o
 * nome em texto aparece ao lado (fica oculto em md, onde o menu ocupa espaço).
 */
export async function SiteHeader({ reduced = false }: { reduced?: boolean }) {
  const [items, settings] = await Promise.all([reduced ? Promise.resolve([]) : getNavigation(), getPublicSettings()]);
  const name = settings.business_name || "Innovip";
  const evaluation = evaluationTarget(settings);

  return (
    <header className="sticky top-0 z-30 px-2 pt-2 sm:px-4 sm:pt-3">
      <div className={`${styles.bar} glass mx-auto flex w-full max-w-[72rem] border-line/60 items-center justify-between gap-3 rounded-[1.375rem] py-1.5 pr-2 pl-3 sm:pl-4 md:rounded-full md:pr-2.5`}>
        <Link href="/" className="group flex min-h-11 shrink-0 items-center gap-2.5 rounded-full" aria-label={`${name} — página inicial`}>
          <Logo size={56} priority alt="" className="size-12 sm:size-[3.25rem]" />
          {/* "Innovip" fixo (marca), não o nome do CMS, que pode ter sufixos. */}
          <span aria-hidden="true" className="hidden font-display text-lg font-bold tracking-[0.08em] text-brand-800 uppercase sm:block md:hidden lg:block">
            Innovip
          </span>
        </Link>

        {items.length ? (
          <nav aria-label="Principal" className="hidden md:block">
            <ul className="flex items-center gap-0.5 rounded-full bg-brand-50/70 p-1 lg:gap-1">
              {/* usePathname (página atual) exige Suspense; o fallback mostra o mesmo link. */}
              {items.map((item) => (
                <li key={item.href}>
                  <Suspense fallback={<Link href={item.href} className={NAV_LINK_CLASS}>{item.label}</Link>}>
                    <NavLink href={item.href}>{item.label}</NavLink>
                  </Suspense>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        <div className="flex items-center gap-2">
          <EvaluationLink
            target={evaluation}
            location="header"
            showIcon
            className={`btn btn-primary ${reduced ? "" : "hidden sm:inline-flex"} whitespace-nowrap text-sm`}
          />
          {/* usePathname no menu móvel exige Suspense. */}
          <Suspense fallback={null}>
            <MobileNav items={items} cta={evaluation} />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
