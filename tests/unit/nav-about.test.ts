import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Block } from "@/lib/cms/blocks";

vi.mock("server-only", () => ({}));
const settings = { nav: undefined as { label: string; href: string }[] | undefined };
const slugs: Record<string, string[]> = {};
vi.mock("@/lib/cms/public-data", () => ({
  getPublicSettings: async () => settings,
  listPublishedSlugs: async (type: string) => slugs[type] ?? [],
}));

const { getNavigation } = await import("@/lib/cms/navigation");
const { aboutBlocks, aboutPhotoId, aboutSentence, clinicAreas, mentionsEvaluation } = await import("@/lib/cms/about");

describe("menu padrão", () => {
  beforeEach(() => {
    settings.nav = undefined;
    for (const k of Object.keys(slugs)) delete slugs[k];
  });

  it("Início, Tratamentos, Blog e Sobre", async () => {
    slugs.treatment = ["limpeza"];
    slugs.blog_post = ["post"];
    slugs.page = ["a-innovip", "contato"];
    expect((await getNavigation()).map((i) => i.href)).toEqual(["/", "/tratamentos", "/blog", "/sobre"]);
  });

  it("sem tratamento nem post: só Início e Sobre", async () => {
    expect(await getNavigation()).toEqual([{ label: "Início", href: "/" }, { label: "Sobre", href: "/sobre" }]);
  });

  it("menu das Configurações públicas tem prioridade", async () => {
    settings.nav = [{ label: "Contato", href: "/contato" }];
    expect(await getNavigation()).toEqual([{ label: "Contato", href: "/contato" }]);
  });
});

describe("página Sobre padrão", () => {
  const blocks = [
    { id: "hero01", type: "hero", heading: "Estética com avaliação individual", mediaId: "m-hero" },
    { id: "feat01", type: "features", heading: "Diferenciais", items: [{ title: "A" }] },
    { id: "why001", type: "steps_carousel", heading: "Por que escolher a Innovip", showLabel: true, autoplay: true, intervalSeconds: 5,
      items: [{ key: "aaaaaa", title: "X" }, { key: "bbbbbb", title: "Y", mediaId: "m-why" }] },
    { id: "flow01", type: "care_flow", showLabel: true, items: [] },
    { id: "cta001", type: "cta", variant: "pricing", heading: "Preço", action: { kind: "evaluation", label: "Agendar" } },
    { id: "cta002", type: "cta", heading: "Agende", action: { kind: "evaluation", label: "Agendar" } },
  ] as unknown as Block[];

  it("acha os blocos da Home pelo tipo", () => {
    const found = aboutBlocks(blocks);
    expect(found.hero?.id).toBe("hero01");
    expect(found.why?.id).toBe("why001");
    expect(found.flow?.id).toBe("flow01");
    expect(found.cta?.id).toBe("cta002");
    // Com hero com imagem, ela tem prioridade.
    expect(aboutPhotoId(found)).toBe("m-hero");
    // Sem hero: 2ª imagem do "Por que escolher" (a 1ª já é o cartão grande).
    const why = { ...found, hero: undefined };
    expect(aboutPhotoId(why)).toBe("m-why");
    expect(aboutPhotoId(aboutBlocks([blocks[0]!]))).toBe("m-hero");
    expect(aboutBlocks([])).toEqual({ hero: undefined, why: undefined, flow: undefined, cta: undefined });
  });

  it("texto factual só com o que existe", () => {
    expect(clinicAreas(["Facial", "Corporal"], [])).toBe("facial e corporal");
    expect(clinicAreas([], ["facial"])).toBe("facial");
    expect(clinicAreas(["Outros"], [])).toBeNull();
    expect(aboutSentence("Innovip", "facial e corporal", "Moema, São Paulo")).toBe("Innovip é uma clínica de estética facial e corporal em Moema, São Paulo.");
    expect(aboutSentence("Innovip", null, null)).toBe("Innovip é uma clínica de estética.");
    expect(mentionsEvaluation("Agende sua AVALIAÇÃO")).toBe(true);
    expect(mentionsEvaluation("Bem-vinda", null)).toBe(false);
  });
});
