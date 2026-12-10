import { normalizeSearch } from "@/lib/search";
import type { Block } from "./blocks";

/**
 * Capa dos posts do blog (função pura, sem acesso a banco):
 *  (a) a imagem do próprio post (data.mediaId);
 *  (b) a primeira imagem dos blocos do post;
 *  (c) a imagem do tratamento publicado mais relacionado ao texto do post
 *      (título + resumo), evitando repetir a mesma foto em cards vizinhos;
 *  (d) nada → o site desenha uma capa em CSS (nunca card vazio).
 */

export type CoverPost = {
  id: string;
  title: string;
  summary: string | null;
  data: Record<string, unknown>;
  blocks: Block[];
};

export type CoverTreatment = {
  id: string;
  title: string;
  summary: string | null;
  /** Foto do tratamento (data.mediaId). Sem foto, o tratamento não serve de capa. */
  mediaId?: string;
  /** Nomes das categorias (ex.: "Facial", "Corporal"). */
  categories?: string[];
  /** Nomes dos objetivos (ex.: "Manchas", "Flacidez"). */
  concerns?: string[];
};

export type PostCover =
  | { kind: "own" | "body"; mediaId: string }
  | { kind: "treatment"; mediaId: string; treatmentId: string }
  | { kind: "generated" };

/** Primeira imagem encontrada nos blocos, na ordem de leitura (ícones e fundos não contam). */
export function firstBlockImage(blocks: Block[]): string | undefined {
  for (const b of blocks) {
    let id: string | undefined;
    switch (b.type) {
      case "hero":
      case "image":
        id = b.mediaId;
        break;
      case "banner_carousel":
        id = b.slides[0]?.mediaId;
        break;
      case "rich_text":
        id = b.youtubeUrl ? undefined : b.carouselMediaIds?.[0];
        break;
      case "gallery":
        id = b.mediaIds[0];
        break;
      case "steps_carousel":
        id = b.items.find((i) => i.mediaId)?.mediaId;
        break;
      case "cta":
        id = b.variant === "discount" ? b.mediaId ?? b.discountImageId : undefined;
        break;
    }
    if (id) return id;
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Correspondência de texto post × tratamento
// ---------------------------------------------------------------------------

const STOPWORDS = new Set(
  (
    "a o as os um uma uns umas de da do das dos e ou em no na nos nas ao aos para pra por pelo pela pelos pelas com sem " +
    "que se como mais menos muito muita sobre seu sua seus suas sao ser esta este isso esse essa qual quais quando porque " +
    "ja entre ate apos voce voces nao sim tudo todo toda todos todas saiba guia dicas entenda conheca descubra afinal " +
    "melhor novo nova ha tem ter pode podem cada vez antes depois rapido rapida real reais " +
    "estetica estetico tratamento tratamentos clinica procedimento procedimentos resultado resultados"
  ).split(" "),
);

/**
 * Termos do post que não aparecem nos tratamentos (inglês, temas amplos)
 * ganham equivalentes, com metade do peso.
 */
const SYNONYMS: Record<string, string[]> = {
  skin: ["pele", "facial", "rosto"],
  longevity: ["longevidade", "rejuvenescimento", "colageno", "firmeza", "facial"],
  longevidade: ["rejuvenescimento", "colageno", "firmeza"],
  emagrecimento: ["corporal", "corpo", "gordura", "medida", "contorno"],
  emagrecer: ["corporal", "corpo", "gordura", "medida", "contorno"],
  natural: ["naturalidade", "harmonizacao", "facial", "rosto"],
  rosto: ["facial", "face"],
  face: ["facial", "rosto"],
  corpo: ["corporal"],
  mancha: ["melasma", "clareamento", "uniformizar"],
  melasma: ["mancha", "clareamento"],
  flacidez: ["firmeza"],
  ruga: ["rejuvenescimento", "expressao"],
};

/** Raiz simples: plurais comuns ("bioestimuladores" → "bioestimulador", "faciais" → "facial"). */
function stem(word: string): string {
  if (word.length <= 3) return word;
  if (/oes$/.test(word)) return `${word.slice(0, -3)}ao`;
  if (/ais$/.test(word)) return `${word.slice(0, -3)}al`;
  if (/[rzl]es$/.test(word)) return word.slice(0, -2);
  if (/s$/.test(word) && !/ss$/.test(word)) return word.slice(0, -1);
  return word;
}

/** Palavras relevantes (sem acento, sem stopwords, no singular). */
export function keywords(text: string | null | undefined): string[] {
  if (!text) return [];
  return normalizeSearch(text)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w))
    .map(stem)
    .filter((w) => !STOPWORDS.has(w));
}

function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  // "colageno" × "colagenio" não, mas "rejuvenescimento" × "rejuvenescer" sim (raiz comum ≥ 6).
  const min = Math.min(a.length, b.length);
  if (min < 5) return false;
  let i = 0;
  while (i < min && a[i] === b[i]) i++;
  return i >= Math.max(6, min - 2) || (i === min && min >= 5);
}

type Field = { words: string[]; weight: number };

function treatmentFields(t: CoverTreatment): Field[] {
  return [
    { words: keywords(t.title), weight: 3 },
    { words: keywords(t.summary), weight: 1.5 },
    { words: (t.concerns ?? []).flatMap(keywords), weight: 1.5 },
    { words: (t.categories ?? []).flatMap(keywords), weight: 1 },
  ];
}

/** Termos do post com peso: título 2, resumo 1, sinônimos metade do peso do termo. */
function postTerms(post: Pick<CoverPost, "title" | "summary">): Map<string, number> {
  const terms = new Map<string, number>();
  const add = (w: string, weight: number) => terms.set(w, Math.max(terms.get(w) ?? 0, weight));
  const base: [string, number][] = [
    ...keywords(post.summary).map((w): [string, number] => [w, 1]),
    ...keywords(post.title).map((w): [string, number] => [w, 2]),
  ];
  for (const [w, weight] of base) {
    add(w, weight);
    for (const syn of SYNONYMS[w] ?? []) add(stem(syn), weight / 2);
  }
  return terms;
}

/** Pontuação de cada tratamento para o post (maior = mais relacionado). */
export function scoreTreatment(post: Pick<CoverPost, "title" | "summary">, treatment: CoverTreatment): number {
  const terms = postTerms(post);
  const fields = treatmentFields(treatment);
  let score = 0;
  for (const [term, weight] of terms) {
    let best = 0;
    for (const f of fields) if (f.weight > best && f.words.some((w) => sameWord(term, w))) best = f.weight;
    score += weight * best;
  }
  return score;
}

/** Hash estável (FNV-1a) para espalhar posts sem correspondência entre as fotos. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

const isFacial = (t: CoverTreatment) => (t.categories ?? []).some((c) => /facia/.test(normalizeSearch(c)));

/**
 * Tratamentos com foto em ordem de preferência para o post: pontuação
 * (desempate: ordem do catálogo). Sem nenhuma correspondência, a ordem é
 * estável por post e começa pelos faciais (tema mais comum do blog).
 */
export function rankTreatments(post: Pick<CoverPost, "id" | "title" | "summary">, treatments: CoverTreatment[]): { treatment: CoverTreatment; score: number }[] {
  const withMedia = treatments.filter((t) => !!t.mediaId);
  const scored = withMedia.map((treatment, index) => ({ treatment, score: scoreTreatment(post, treatment), index }));
  if (scored.some((s) => s.score > 0)) {
    return scored
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .map(({ treatment, score }) => ({ treatment, score }));
  }
  const facial = scored.filter((s) => isFacial(s.treatment));
  const pool = facial.length ? [...facial, ...scored.filter((s) => !isFacial(s.treatment))] : scored;
  const head = facial.length || pool.length;
  const offset = head ? hash(post.id) % head : 0;
  const rotated = [...pool.slice(offset, head), ...pool.slice(0, offset), ...pool.slice(head)];
  return rotated.map(({ treatment }) => ({ treatment, score: 0 }));
}

/**
 * Capas de uma lista de posts (na ordem em que aparecem). A foto de
 * tratamento não se repete em cards vizinhos quando há alternativa; entre
 * candidatos empatados, prefere uma foto ainda não usada.
 */
export function pickPostCovers(posts: CoverPost[], treatments: CoverTreatment[]): Map<string, PostCover> {
  const covers = new Map<string, PostCover>();
  const used = new Set<string>();
  let previous: string | undefined;
  for (const post of posts) {
    let cover: PostCover;
    const own = typeof post.data.mediaId === "string" ? post.data.mediaId : undefined;
    const body = own ? undefined : firstBlockImage(post.blocks);
    if (own) cover = { kind: "own", mediaId: own };
    else if (body) cover = { kind: "body", mediaId: body };
    else {
      const ranked = rankTreatments(post, treatments);
      const notPrev = ranked.filter((r) => r.treatment.mediaId !== previous);
      const options = notPrev.length ? notPrev : ranked;
      const top = options[0];
      if (!top) cover = { kind: "generated" };
      else {
        const fresh = options.find((r) => r.score === top.score && !used.has(r.treatment.mediaId!));
        const chosen = (fresh ?? top).treatment;
        cover = { kind: "treatment", mediaId: chosen.mediaId!, treatmentId: chosen.id };
      }
    }
    covers.set(post.id, cover);
    previous = cover.kind === "generated" ? undefined : cover.mediaId;
    if (previous) used.add(previous);
  }
  return covers;
}

