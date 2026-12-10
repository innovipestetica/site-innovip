import "server-only";
import { getPublicSettings, listPublishedSlugs } from "./public-data";

export type NavItem = { label: string; href: string };

/**
 * Menu do site. Usa o menu das Configurações públicas quando definido;
 * senão o padrão: Início, Tratamentos e Blog (só se houver conteúdo
 * publicado — nenhum link para página vazia) e Sobre (rota fixa /sobre,
 * que sempre existe).
 */
export async function getNavigation(): Promise<NavItem[]> {
  const settings = await getPublicSettings();
  if (settings.nav?.length) return settings.nav;

  const [treatments, posts] = await Promise.all([
    listPublishedSlugs("treatment"),
    listPublishedSlugs("blog_post"),
  ]);
  return defaultNavigation({ treatments: treatments.length > 0, posts: posts.length > 0 });
}

/** Menu padrão (sem menu nas Configurações públicas). */
export function defaultNavigation(has: { treatments: boolean; posts: boolean }): NavItem[] {
  const items: (NavItem | false)[] = [
    { label: "Início", href: "/" },
    has.treatments && { label: "Tratamentos", href: "/tratamentos" },
    has.posts && { label: "Blog", href: "/blog" },
    { label: "Sobre", href: "/sobre" },
  ];
  return items.filter((i): i is NavItem => i !== false);
}

/** Links legais do rodapé (só se a página existir publicada). */
export async function getLegalLinks(): Promise<NavItem[]> {
  const pages = await listPublishedSlugs("page");
  return [
    pages.includes("privacidade") && { label: "Política de privacidade", href: "/privacidade" },
    pages.includes("cookies") && { label: "Política de cookies", href: "/cookies" },
  ].filter((i): i is NavItem => !!i);
}
