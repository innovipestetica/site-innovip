import Link from "next/link";
import { absoluteUrl, jsonLdString } from "@/lib/seo";
import type { RenderMedia } from "@/lib/cms/render-context";
import { Picture } from "@/components/blocks/render-blocks";

/** Dados estruturados (somente fatos; nada de notas ou avaliações inventadas). */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(data) }} />;
}

export type Crumb = { label: string; href: string };

/** Trilha de navegação + BreadcrumbList. */
export function Breadcrumbs({ items, className = "container-site" }: { items: Crumb[]; className?: string }) {
  return (
    <>
      <nav aria-label="Trilha de navegação" className={`${className} pt-4 text-sm`}>
        <ol className="flex flex-wrap items-center gap-x-1.5 text-muted">
          {items.map((c, i) => (
            <li key={c.href} className="flex min-w-0 items-center gap-1.5">
              {i > 0 ? <span aria-hidden="true" className="text-gold-500">/</span> : null}
              {i === items.length - 1 ? (
                <span aria-current="page" className="truncate font-medium text-ink">{c.label}</span>
              ) : (
                <Link href={c.href} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-brand-800 hover:underline">{c.label}</Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: absoluteUrl(c.href) })),
        }}
      />
    </>
  );
}

/**
 * Cabeçalho de página (quando o conteúdo não começa com um bloco hero):
 * sobretítulo opcional, h1, resumo e ações alinhados à esquerda; com imagem,
 * texto e imagem lado a lado no computador (imagem 4:3, cantos arredondados).
 */
export function PageIntro({
  title,
  summary,
  media,
  eyebrow,
  children,
}: {
  title: string;
  summary?: string | null;
  media?: RenderMedia | null;
  eyebrow?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const text = (
    <div className="max-w-2xl">
      {eyebrow ? <p className="eyebrow mb-3">{eyebrow}</p> : null}
      <h1 className="title-page">{title}</h1>
      {summary ? <p className="lead mt-4 sm:text-lg">{summary}</p> : null}
      {children ? <div className="mt-7">{children}</div> : null}
    </div>
  );
  return (
    <header className="container-site pb-2 pt-6 md:pt-10">
      {media ? (
        <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
          {text}
          <div className="card-media aspect-[4/3] rounded-[var(--radius-card)] shadow-[var(--shadow-card)]">
            <Picture media={media} sizes="(min-width: 1024px) 560px, 100vw" priority className="h-full w-full object-cover" />
          </div>
        </div>
      ) : (
        text
      )}
    </header>
  );
}

/** Grupo de botões do cabeçalho (quebra linha no celular). */
export function IntroActions({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>;
}

/** Classes dos botões padrão (globals.css: .btn). */
export const ctaPrimary = "btn btn-primary";
export const ctaSecondary = "btn btn-secondary";
/** Botão sobre fundo escuro (faixas de chamada). */
export const ctaOnDark = "btn btn-on-dark";

/**
 * Abertura da página conforme o 1º bloco: hero já traz o h1; carrossel
 * ganha um h1 só para leitores de tela; nos demais casos, PageIntro.
 */
export function PageOpening({ firstBlockType, title, summary }: { firstBlockType?: string; title: string; summary?: string | null }) {
  if (firstBlockType === "hero") return null;
  if (firstBlockType === "banner_carousel") return <h1 className="sr-only">{title}</h1>;
  return <PageIntro title={title} summary={summary} />;
}

/** Cabeçalho de seção alinhado à esquerda, com sobretítulo e ação opcionais. */
export function SectionHeading({
  id,
  title,
  eyebrow,
  action,
}: {
  id: string;
  title: string;
  eyebrow?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
        <h2 id={id} className="title-section">{title}</h2>
      </div>
      {action}
    </div>
  );
}
