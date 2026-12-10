import { normalizeSearch } from "@/lib/search";
import type { Block } from "./blocks";

/**
 * Página "Sobre" padrão (sem página "sobre" no CMS): reaproveita blocos da
 * Home publicada, achados pelo TIPO — o conteúdo continua editável no painel,
 * na Home. Funções puras (testáveis).
 */

type Of<T extends Block["type"]> = Extract<Block, { type: T }>;

export type AboutBlocks = {
  hero?: Of<"hero">;
  /** "Por que escolher": passo a passo com imagens ou diferenciais. */
  why?: Of<"steps_carousel"> | Of<"features">;
  /** "Como funciona": fluxo do atendimento ou passo a passo. */
  flow?: Of<"care_flow"> | Of<"steps">;
  /** Chamada final (só a variante padrão; preço/desconto não cabem aqui). */
  cta?: Of<"cta">;
};

const mentions = (text: string | undefined, re: RegExp) => !!text && re.test(normalizeSearch(text));

export function aboutBlocks(blocks: Block[]): AboutBlocks {
  const hero = blocks.find((b): b is Of<"hero"> => b.type === "hero");
  const whyCandidates = blocks.filter((b): b is Of<"steps_carousel"> | Of<"features"> => b.type === "steps_carousel" || b.type === "features");
  const why =
    whyCandidates.find((b) => mentions(b.heading, /escolh|por que/)) ??
    whyCandidates.find((b) => mentions(b.heading, /diferencia/)) ??
    whyCandidates.find((b) => b.type === "steps_carousel") ??
    whyCandidates[0];
  const flow =
    blocks.find((b): b is Of<"care_flow"> => b.type === "care_flow") ??
    blocks.find((b): b is Of<"steps"> => b.type === "steps");
  const cta = blocks.find((b): b is Of<"cta"> => b.type === "cta" && (b.variant ?? "default") === "default");
  return { hero, why, flow, cta };
}

/** Foto do "Quem somos": a do destaque, senão a 2ª (ou 1ª) do "Por que escolher". */
export function aboutPhotoId({ why, hero }: AboutBlocks): string | undefined {
  // A 1ª imagem do "Por que escolher" vira o cartão grande do bento logo
  // abaixo; usar a 2ª evita a mesma foto duas vezes seguidas.
  const ids = why?.type === "steps_carousel" ? why.items.map((i) => i.mediaId).filter((m): m is string => !!m) : [];
  return hero?.mediaId ?? ids[1] ?? ids[0];
}

/** "facial e corporal" a partir das áreas dos objetivos e dos nomes das categorias publicadas. */
export function clinicAreas(categoryNames: string[], concernAreas: (string | null | undefined)[]): string | null {
  const text = normalizeSearch(categoryNames.join(" "));
  const facial = concernAreas.includes("facial") || /facia/.test(text);
  const corporal = concernAreas.includes("corporal") || /corpora/.test(text);
  return facial && corporal ? "facial e corporal" : facial ? "facial" : corporal ? "corporal" : null;
}

/** Frase factual de apresentação (só com o que está cadastrado). */
export function aboutSentence(name: string, areas: string | null, place: string | null): string {
  return `${name} é uma clínica de estética${areas ? ` ${areas}` : ""}${place ? ` em ${place}` : ""}.`;
}

/** O texto da Home fala em avaliação individual? (só então a página repete isso). */
export function mentionsEvaluation(...texts: (string | null | undefined)[]): boolean {
  return texts.some((t) => mentions(t ?? undefined, /avaliac/));
}
