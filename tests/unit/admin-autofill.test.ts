import { describe, expect, it } from "vitest";
import {
  altFromFilename,
  counterState,
  effectiveSeoDescription,
  effectiveSeoTitle,
  matchesSearch,
  moveItem,
  normalizeSlugInput,
  suggestSeoDescription,
  suggestSeoTitle,
  truncateForSnippet,
} from "@/lib/admin/autofill";
import { validateImageFile } from "@/lib/admin/media-types";
import { slugify } from "@/lib/cms/content-types";

describe("slug automático", () => {
  it("normaliza enquanto digita (sem acento, minúsculo, hífens)", () => {
    expect(normalizeSlugInput("Limpeza de Pele Profunda")).toBe("limpeza-de-pele-profunda");
    expect(normalizeSlugInput("Harmonização  Facial")).toBe("harmonizacao-facial");
    // mantém hífen final enquanto a pessoa ainda digita
    expect(normalizeSlugInput("botox ")).toBe("botox-");
    expect(normalizeSlugInput("--ç@ão")).toBe("c-ao");
  });
  it("o slug final vem do título sem acentos", () => {
    expect(slugify("Criolipólise: Abdômen & Flancos")).toBe("criolipolise-abdomen-flancos");
  });
});

describe("texto alternativo sugerido pelo nome do arquivo", () => {
  it("transforma o nome em frase", () => {
    expect(altFromFilename("sala-de-atendimento_01.jpg")).toBe("Sala de atendimento 01");
    expect(altFromFilename("recepcaoInnovip.png")).toBe("Recepcao Innovip");
    expect(altFromFilename("EQUIPE CLINICA.webp")).toBe("Equipe clinica");
  });
  it("ignora nomes genéricos de câmera, prints e hashes", () => {
    expect(altFromFilename("IMG_2034.jpg")).toBe("");
    expect(altFromFilename("DSC01234.JPG")).toBe("");
    expect(altFromFilename("image.png")).toBe("");
    expect(altFromFilename("WhatsApp Image 2026-10-01 at 10.22.31.jpeg")).toBe("");
    expect(altFromFilename("3f2a9c0b1d2e4f5a6b7c8d9e.webp")).toBe("");
    expect(altFromFilename("20261001_102231.jpg")).toBe("");
  });
});

describe("SEO", () => {
  it("usa título/resumo quando o campo de SEO está vazio", () => {
    expect(effectiveSeoTitle(undefined, "Limpeza de pele")).toBe("Limpeza de pele");
    expect(effectiveSeoTitle("  Próprio ", "Limpeza")).toBe("Próprio");
    expect(effectiveSeoDescription(undefined, "Resumo")).toBe("Resumo");
    expect(effectiveSeoDescription("", undefined)).toBe("");
  });
  it("sugestões respeitam os limites recomendados", () => {
    const long = "Tratamento ".repeat(20);
    expect(suggestSeoTitle(long).length).toBeLessThanOrEqual(60);
    expect(suggestSeoDescription(long).length).toBeLessThanOrEqual(160);
    expect(suggestSeoDescription(undefined)).toBe("");
  });
  it("corta por palavra com reticências", () => {
    expect(truncateForSnippet("um dois três quatro", 100)).toBe("um dois três quatro");
    const cut = truncateForSnippet("palavra ".repeat(30), 40);
    expect(cut.endsWith("…")).toBe(true);
    expect(cut.length).toBeLessThanOrEqual(40);
  });
  it("estado do contador", () => {
    expect(counterState(0, 60)).toBe("empty");
    expect(counterState(60, 60)).toBe("ok");
    expect(counterState(61, 60)).toBe("long");
  });
});

describe("utilitários de lista", () => {
  it("move itens sem alterar o original", () => {
    const list = ["a", "b", "c", "d"];
    expect(moveItem(list, 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moveItem(list, 3, 0)).toEqual(["d", "a", "b", "c"]);
    expect(moveItem(list, 1, 9)).toEqual(list);
    expect(list).toEqual(["a", "b", "c", "d"]);
  });
  it("busca sem acento e sem diferenciar maiúsculas", () => {
    expect(matchesSearch("Harmonização Facial", "harmonizacao")).toBe(true);
    expect(matchesSearch("Sala", "  ")).toBe(true);
    expect(matchesSearch(null, "x")).toBe(false);
  });
});

describe("validação de arquivo no navegador", () => {
  it("aceita só JPEG, PNG, WebP e AVIF até 10 MB", () => {
    expect(validateImageFile({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(validateImageFile({ type: "image/svg+xml", size: 1000 })).toMatch(/SVG/);
    expect(validateImageFile({ type: "image/gif", size: 1000 })).toMatch(/Formato/);
    expect(validateImageFile({ type: "image/png", size: 11 * 1024 * 1024 })).toMatch(/10 MB/);
    expect(validateImageFile({ type: "image/png", size: 0 })).toMatch(/vazio/);
  });
});
