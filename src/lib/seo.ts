import type { Metadata } from "next";
import type { Seo } from "@/lib/cms/content-types";
import type { RenderMedia } from "@/lib/cms/render-context";

/** Origem canônica: SEMPRE a URL configurada, nunca o Host da requisição. */
export function canonicalOrigin(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

export function absoluteUrl(path: string): string {
  return `${canonicalOrigin()}${path === "/" ? "" : path}` || canonicalOrigin();
}

/** Antes do lançamento (SITE_INDEXING_ENABLED != true) tudo é noindex. */
export function indexingEnabled(): boolean {
  return process.env.SITE_INDEXING_ENABLED === "true";
}

export const SITE_NAME = "Innovip";

/** Imagem padrão de compartilhamento (rota gerada por src/app/opengraph-image.tsx). */
export const DEFAULT_OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "Innovip — Clínica de estética em São Paulo",
} as const;

/** Altura proporcional da maior versão da imagem (as versões mantêm a proporção do original). */
function imageHeight(width: number, image?: RenderMedia | null): number | undefined {
  if (!image?.width || !image.height) return undefined;
  return Math.round((width * image.height) / image.width);
}

export function buildMetadata(input: {
  title: string;
  description?: string | null;
  path: string;
  seo?: Seo;
  image?: RenderMedia | null;
  type?: "website" | "article";
  noindex?: boolean;
}): Metadata {
  const title = input.seo?.title || input.title;
  const description = input.seo?.description || input.description || undefined;
  const noindex = input.noindex || input.seo?.noindex || !indexingEnabled();
  const largest = input.image?.sources.at(-1);
  return {
    // "Harmonização facial | Innovip" no SEO não vira "… | Innovip | Innovip".
    title: /\binnovip\b/i.test(title) ? { absolute: title } : title,
    description,
    alternates: { canonical: absoluteUrl(input.path) },
    robots: noindex ? { index: false, follow: !input.seo?.noindex } : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: absoluteUrl(input.path),
      type: input.type ?? "website",
      locale: "pt_BR",
      siteName: SITE_NAME,
      // Sem imagem própria, usa a padrão (src/app/opengraph-image.tsx): o
      // openGraph da página substitui o do layout, inclusive a imagem.
      images: largest
        ? [{ url: largest.url, width: largest.width, height: imageHeight(largest.width, input.image), alt: input.image?.alt || title }]
        : [DEFAULT_OG_IMAGE],
    },
    // Título, descrição e imagem do twitter vêm do openGraph (preenchimento do Next).
    twitter: { card: "summary_large_image" },
  };
}

// Separadores de linha U+2028/U+2029 (montados por código, sem literais).
const LINE_SEP = String.fromCharCode(0x2028);
const PARA_SEP = String.fromCharCode(0x2029);
const JSON_LD_ESCAPES: Record<string, string> = {
  "<": "\\u003c",
  ">": "\\u003e",
  "&": "\\u0026",
  [LINE_SEP]: "\\u2028",
  [PARA_SEP]: "\\u2029",
};
const JSON_LD_UNSAFE = new RegExp(`[<>&${LINE_SEP}${PARA_SEP}]`, "g");

/** Serializa JSON-LD sem permitir fechar a tag <script> (XSS). */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(JSON_LD_UNSAFE, (c) => JSON_LD_ESCAPES[c] ?? c);
}
