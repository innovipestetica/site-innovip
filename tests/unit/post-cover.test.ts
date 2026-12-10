import { describe, expect, it } from "vitest";
import type { Block } from "@/lib/cms/blocks";
import { firstBlockImage, keywords, pickPostCovers, rankTreatments, type CoverPost, type CoverTreatment } from "@/lib/cms/post-cover";

const treatments: CoverTreatment[] = [
  { id: "t-limpeza", title: "Limpeza de pele", summary: "Remove impurezas e renova a pele do rosto.", mediaId: "m-limpeza", categories: ["Facial"] },
  { id: "t-botox", title: "Toxina botulínica", summary: "Suaviza rugas de expressão com resultado natural.", mediaId: "m-botox", categories: ["Facial"], concerns: ["Rugas"] },
  { id: "t-bio", title: "Bioestimulador de colágeno", summary: "Estimula a produção de colágeno para mais firmeza da pele.", mediaId: "m-bio", categories: ["Facial"], concerns: ["Flacidez"] },
  { id: "t-peeling", title: "Peeling químico", summary: "Renovação da pele que ajuda a clarear manchas e melasma.", mediaId: "m-peeling", categories: ["Facial"], concerns: ["Manchas"] },
  { id: "t-ultra", title: "Ultraformer facial", summary: "Ultrassom microfocado para flacidez do rosto.", mediaId: "m-ultra", categories: ["Facial"], concerns: ["Flacidez"] },
  { id: "t-radio", title: "Radiofrequência corporal", summary: "Tratamento para flacidez e firmeza do corpo.", mediaId: "m-radio", categories: ["Corporal"], concerns: ["Flacidez"] },
  { id: "t-crio", title: "Criolipólise", summary: "Redução de gordura localizada.", mediaId: "m-crio", categories: ["Corporal"], concerns: ["Gordura localizada"] },
  { id: "t-sem-foto", title: "Bioestimuladores injetáveis", summary: "Sem foto cadastrada.", categories: ["Facial"] },
];

const post = (id: string, title: string, summary: string | null = null, extra: Partial<CoverPost> = {}): CoverPost => ({
  id, title, summary, data: {}, blocks: [], ...extra,
});

const posts = [
  post("p1", "Bioestimuladores de colágeno: o que são"),
  post("p2", "Melasma e manchas: como cuidar"),
  post("p3", "Emagrecimento rápido e flacidez"),
  post("p4", "Skin longevity"),
  post("p5", "Estética natural: menos é mais"),
];

describe("capa dos posts do blog", () => {
  it("normaliza acentos, ignora stopwords e põe no singular", () => {
    expect(keywords("Bioestimuladores de colágeno: o que são")).toEqual(["bioestimulador", "colageno"]);
    expect(keywords("Tratamentos faciais e corporais")).toEqual(["facial", "corporal"]);
  });

  it("acha o tratamento mais relacionado aos 5 títulos", () => {
    const top = (p: CoverPost) => rankTreatments(p, treatments)[0]!.treatment.id;
    expect(top(posts[0]!)).toBe("t-bio");
    expect(top(posts[1]!)).toBe("t-peeling");
    expect(top(posts[2]!)).toBe("t-radio");
    // Sem correspondência forte: algo facial.
    expect(treatments.find((t) => t.id === top(posts[3]!))!.categories).toContain("Facial");
    expect(treatments.find((t) => t.id === top(posts[4]!))!.categories).toContain("Facial");
    // Tratamento sem foto nunca vira capa.
    for (const p of posts) expect(rankTreatments(p, treatments).some((r) => r.treatment.id === "t-sem-foto")).toBe(false);
  });

  it("é estável (mesma entrada → mesma saída)", () => {
    expect([...pickPostCovers(posts, treatments)]).toEqual([...pickPostCovers(posts, treatments)]);
  });

  it("não repete a mesma foto em cards vizinhos quando há alternativa", () => {
    const list = [post("a", "Flacidez no corpo"), post("b", "Flacidez corporal depois dos 40")];
    const covers = pickPostCovers(list, treatments);
    const a = covers.get("a")!;
    const b = covers.get("b")!;
    expect(a.kind).toBe("treatment");
    expect(b.kind).toBe("treatment");
    if (a.kind === "treatment" && b.kind === "treatment") {
      expect(a.treatmentId).toBe("t-radio");
      expect(b.mediaId).not.toBe(a.mediaId);
    }
    const all = [...pickPostCovers(posts, treatments).values()];
    for (let i = 1; i < all.length; i++) {
      const prev = all[i - 1]!;
      const cur = all[i]!;
      if (prev.kind !== "generated" && cur.kind !== "generated") expect(cur.mediaId).not.toBe(prev.mediaId);
    }
  });

  it("prioriza a imagem do post e a 1ª imagem dos blocos", () => {
    const blocks = [
      { id: "abcdef", type: "rich_text", body: { type: "doc", content: [] } },
      { id: "ghijkl", type: "image", mediaId: "m-corpo" },
    ] as unknown as Block[];
    expect(firstBlockImage(blocks)).toBe("m-corpo");
    const covers = pickPostCovers(
      [post("own", "Melasma", null, { data: { mediaId: "m-own" }, blocks }), post("body", "Melasma", null, { blocks })],
      treatments,
    );
    expect(covers.get("own")).toEqual({ kind: "own", mediaId: "m-own" });
    expect(covers.get("body")).toEqual({ kind: "body", mediaId: "m-corpo" });
  });

  it("sem imagem nenhuma: capa gerada", () => {
    expect(pickPostCovers([post("x", "Qualquer coisa")], []).get("x")).toEqual({ kind: "generated" });
  });
});
