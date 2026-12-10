import { parseBrlToCents } from "@/lib/cms/format";

/**
 * Automações de preenchimento do painel (funções puras, sem DOM).
 * Nada aqui grava no banco: só sugere valores que a pessoa pode editar.
 */

/** Limites RECOMENDADOS para o Google (o schema aceita até 70/170). */
export const SEO_TITLE_RECOMMENDED = 60;
export const SEO_DESCRIPTION_RECOMMENDED = 160;

/**
 * Normaliza o slug ENQUANTO a pessoa digita: minúsculo, sem acento, espaço
 * vira hífen. Mantém um hífen final (a pessoa pode estar no meio da palavra).
 */
export function normalizeSlugInput(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+/, "")
    .slice(0, 120);
}

/** Câmeras e celulares: nomes como IMG_1234, DSC01234, WhatsApp Image… */
const CAMERA_NAME = /^(img|dsc|dscn|dcim|pxl|mvimg|photo|foto|image|imagem|screenshot|captura de tela|whatsapp image|wa)[\s_-]*[\d\s_.-]*(at[\s\d._-]*)?$/i;

/**
 * Sugere um texto alternativo a partir do nome do arquivo:
 * "sala-de-atendimento_01.jpg" → "Sala de atendimento 01".
 * Nomes genéricos de câmera (IMG_2034.jpg) não viram sugestão.
 */
export function altFromFilename(filename: string): string {
  const base = filename.replace(/\.[a-z0-9]{2,5}$/i, "");
  const spaced = base.replace(/[_\-.+]+/g, " ").replace(/\s+/g, " ").trim();
  if (!spaced || CAMERA_NAME.test(spaced) || /^[\d\s]+$/.test(spaced)) return "";
  // camelCase → palavras separadas
  const words = spaced.replace(/([a-zà-ú])([A-ZÀ-Ú])/g, "$1 $2");
  // Hashes/UUIDs (ex.: 3f2a9c…): sem sentido como descrição.
  if (/^[0-9a-f\s]{16,}$/i.test(words)) return "";
  const lower = words === words.toUpperCase() ? words.toLowerCase() : words;
  const text = lower.charAt(0).toUpperCase() + lower.slice(1);
  return text.slice(0, 250);
}

export type CounterState = "empty" | "ok" | "long";

/** Estado do contador de caracteres (verde até o recomendado). */
export function counterState(length: number, recommended: number): CounterState {
  if (length === 0) return "empty";
  return length <= recommended ? "ok" : "long";
}

/** Corta um texto como o Google costuma cortar (por palavra, com reticências). */
export function truncateForSnippet(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:–-]+$/, "")}…`;
}

/** Título efetivo para buscadores (mesma regra de src/lib/seo.ts: SEO ou título). */
export function effectiveSeoTitle(seoTitle: string | undefined, title: string): string {
  return (seoTitle?.trim() || title.trim());
}

/** Descrição efetiva (SEO ou resumo). */
export function effectiveSeoDescription(seoDescription: string | undefined, summary: string | undefined): string {
  return (seoDescription?.trim() || summary?.trim() || "");
}

/** Sugere um título de SEO a partir do título do conteúdo, dentro do limite. */
export function suggestSeoTitle(title: string): string {
  return truncateForSnippet(title, SEO_TITLE_RECOMMENDED).replace(/…$/, "");
}

/** Sugere a descrição de SEO a partir do resumo, dentro do limite. */
export function suggestSeoDescription(summary: string | undefined): string {
  if (!summary) return "";
  return truncateForSnippet(summary, SEO_DESCRIPTION_RECOMMENDED);
}

/**
 * Campo de dinheiro com texto local: precisa refazer o texto quando o valor
 * em centavos mudou por fora (o texto digitado não representa mais o valor).
 */
export function moneyInputNeedsSync(text: string, cents: number | undefined): boolean {
  const typed = parseBrlToCents(text);
  return typed === null || (typed ?? undefined) !== cents;
}

/** Move um item da posição `from` para `to` (arrastar/soltar e botões). */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || from >= list.length || to < 0 || to >= list.length) return [...list];
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

/** Filtro de busca sem acento e sem diferenciar maiúsculas. */
export function matchesSearch(text: string | null | undefined, query: string): boolean {
  const q = fold(query.trim());
  if (!q) return true;
  return fold(text ?? "").includes(q);
}

function fold(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}
