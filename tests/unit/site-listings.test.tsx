import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { TreatmentCard } = await import("@/components/site/treatment-grid");
const { PromoCard } = await import("@/components/site/promo-card");
const { hiddenCss, matchCatalog } = await import("@/components/site/catalog-match");
const { segmentBlocks, splitLeadingReading } = await import("@/components/site/reading-blocks");
const { pickRelatedTreatments } = await import("@/components/site/related-treatments");
import type { PublishedEntry } from "@/lib/cms/public-data";
import type { RenderContext } from "@/lib/cms/render-context";

const M = "7d9f1c2a-1b2c-4d3e-8f90-112233445566";
const media = new Map([[M, { id: M, alt: "Sala", width: 1200, height: 900, sources: [{ url: "https://cdn.test/a.webp", width: 1200 }] }]]);
const entry = (over: Partial<PublishedEntry> = {}): PublishedEntry => ({
  id: "t1",
  type: "treatment",
  slug: "limpeza-de-pele",
  title: "Limpeza de pele",
  summary: "Remove impurezas.",
  blocks: [],
  seo: {},
  data: { mediaId: M },
  publishedAt: null,
  firstPublishedAt: null,
  updatedAt: "2026-12-01T00:00:00Z",
  treatment: { requiresEvaluation: true, categoryIds: [], concernIds: [] },
  ...over,
});

describe("TreatmentCard", () => {
  it("usa h3 por padrão e h2 quando pedido, com card padrão e resumo limitado", () => {
    const h3 = renderToStaticMarkup(<TreatmentCard entry={entry()} media={media} />);
    expect(h3).toMatch(/<h3[^>]*><a [^>]*href="\/tratamentos\/limpeza-de-pele"/);
    expect(h3).toContain("card card-interactive");
    expect(h3).toContain("card-media");
    expect(h3).toContain("line-clamp-3");
    const h2 = renderToStaticMarkup(<TreatmentCard entry={entry()} media={media} headingLevel="h2" dataId="t1" />);
    expect(h2).toMatch(/<h2[^>]*><a /);
    expect(h2).toContain('data-id="t1"');
  });

  it("nome acessível do link é só o título", () => {
    const out = renderToStaticMarkup(<TreatmentCard entry={entry()} media={media} />);
    expect(out).toMatch(/<a [^>]*>Limpeza de pele<\/a>/);
    expect(out).toMatch(/aria-hidden="true"[^>]*>Saiba mais/);
  });
});

describe("PromoCard", () => {
  it("mostra preço com rótulos para leitor de tela", () => {
    const ctx = { media, promotions: [] } as unknown as RenderContext;
    const out = renderToStaticMarkup(
      <PromoCard
        ctx={ctx}
        promotion={{
          entry: { id: "p1", type: "promotion", slug: "black", title: "Black", summary: null, data: {}, published: true },
          startsAt: "2026-11-01T00:00:00Z",
          endsAt: "2026-12-31T00:00:00Z",
          priceCents: 10000,
          originalPriceCents: 20000,
        }}
      />,
    );
    expect(out).toContain('href="/promocoes/black"');
    expect(out).toContain('<span class="sr-only">Por </span>');
    expect(out).toContain("Válida até");
  });
});

describe("filtro do catálogo", () => {
  const items = [
    { id: "a1", text: "limpeza de pele", categories: ["facial"], concerns: ["acne"] },
    { id: "b2", text: "criolipolise", categories: ["corporal"], concerns: ["gordura"] },
  ];

  it("filtra por texto (sem acento), categoria e objetivo", () => {
    expect(matchCatalog(items, { q: "Criolipólise", objetivo: "", categoria: "" }).map((i) => i.id)).toEqual(["b2"]);
    expect(matchCatalog(items, { q: "", objetivo: "acne", categoria: "" }).map((i) => i.id)).toEqual(["a1"]);
    expect(matchCatalog(items, { q: "", objetivo: "", categoria: "corporal" }).map((i) => i.id)).toEqual(["b2"]);
  });

  it("gera CSS que esconde só os cards fora do filtro (e nada sem filtro)", () => {
    expect(hiddenCss("lista", items, items)).toBe("");
    expect(hiddenCss("lista", items, [items[0]!])).toBe('#lista>[data-id="b2"]{display:none}');
    expect(hiddenCss("lista", [{ ...items[0]!, id: 'x"]{}' }], [])).toBe("");
  });
});

describe("blocos de leitura", () => {
  const b = (type: string) => ({ type }) as { type: "rich_text" };
  it("separa a sequência inicial de leitura e preserva a ordem", () => {
    const blocks = [b("rich_text"), b("faq_list"), b("cta"), b("rich_text")];
    const { reading, rest } = splitLeadingReading(blocks);
    expect(reading).toHaveLength(2);
    expect(rest.map((x) => x.type)).toEqual(["cta", "rich_text"]);
    expect(segmentBlocks(blocks).map((s) => [s.reading, s.blocks.length])).toEqual([[true, 2], [false, 1], [true, 1]]);
  });
});

describe("outros tratamentos", () => {
  it("prioriza a mesma categoria, exclui o atual e limita a 3", () => {
    const cur = entry({ id: "c", treatment: { requiresEvaluation: true, categoryIds: ["f"], concernIds: [] } });
    const all = ["c", "x", "y", "z", "w"].map((id) =>
      entry({ id, treatment: { requiresEvaluation: true, categoryIds: id === "z" || id === "w" ? ["f"] : ["o"], concernIds: [] } }),
    );
    expect(pickRelatedTreatments(cur, all).map((t) => t.id)).toEqual(["z", "w", "x"]);
  });
});
