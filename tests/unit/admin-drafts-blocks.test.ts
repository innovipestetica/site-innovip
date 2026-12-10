import { describe, expect, it } from "vitest";
import { clearDraft, DRAFT_MAX_AGE_MS, draftKey, readDraft, writeDraft } from "@/lib/admin/local-draft";
import { blockLabel, blockSummary } from "@/lib/admin/block-summary";
import type { Block } from "@/lib/cms/blocks";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    data,
  };
}

describe("rascunho local", () => {
  it("grava, lê e apaga", () => {
    const s = memoryStorage();
    const key = draftKey("conteudo", "abc");
    expect(writeDraft(key, { baseRevision: 3, savedAt: 1000, value: { title: "Oi" } }, s)).toBe(true);
    expect(readDraft<{ title: string }>(key, 2000, s)?.value.title).toBe("Oi");
    clearDraft(key, s);
    expect(readDraft(key, 2000, s)).toBeNull();
  });
  it("descarta rascunhos velhos ou corrompidos", () => {
    const s = memoryStorage();
    const key = draftKey("conteudo", "x");
    writeDraft(key, { baseRevision: 1, savedAt: 0, value: 1 }, s);
    expect(readDraft(key, DRAFT_MAX_AGE_MS + 1, s)).toBeNull();
    expect(s.data.has(key)).toBe(false);
    s.setItem(key, "{não é json");
    expect(readDraft(key, 0, s)).toBeNull();
    s.setItem(key, JSON.stringify({ foo: 1 }));
    expect(readDraft(key, 0, s)).toBeNull();
  });
  it("não quebra quando o armazenamento recusa (cota cheia)", () => {
    const s = { getItem: () => null, setItem: () => { throw new Error("quota"); }, removeItem: () => {} };
    expect(writeDraft("k", { baseRevision: 1, savedAt: 1, value: 1 }, s)).toBe(false);
  });
});

describe("resumo do bloco recolhido", () => {
  it("usa o título e a primeira imagem", () => {
    const hero = { id: "1", type: "hero", heading: "Pele {#008d68 radiante}", mediaId: "m1" } as unknown as Block;
    expect(blockSummary(hero)).toMatchObject({ text: "Pele radiante", mediaId: "m1" });
  });
  it("carrossel: título do primeiro banner, imagem e quantidade", () => {
    const b = { id: "2", type: "banner_carousel", slides: [{ key: "a", mediaId: "m2", title: "Black" }, { key: "b", mediaId: "m3" }], autoplay: true, intervalSeconds: 6 } as unknown as Block;
    expect(blockSummary(b)).toEqual({ text: "Black", mediaId: "m2", count: 2 });
  });
  it("texto rico: primeiro parágrafo", () => {
    const b = { id: "3", type: "rich_text", body: [{ t: "p", children: [{ t: "text", text: "Olá " }, { t: "text", text: "mundo" }] }] } as unknown as Block;
    expect(blockSummary(b).text).toBe("Olá mundo");
  });
  it("galeria sem título", () => {
    const b = { id: "4", type: "gallery", mediaIds: ["a", "b", "c"], layout: "grid", autoplay: true, intervalSeconds: 5 } as unknown as Block;
    expect(blockSummary(b)).toEqual({ text: null, mediaId: "a", count: 3 });
  });
  it("nomes das variações prontas", () => {
    expect(blockLabel({ id: "5", type: "cta", variant: "pricing", heading: "", action: { kind: "evaluation", label: "x" } } as unknown as Block)).toBe("Preço e condição");
    expect(blockLabel({ id: "6", type: "rich_text", body: [], youtubeUrl: "" } as unknown as Block)).toBe("Vídeo do YouTube");
  });
});
