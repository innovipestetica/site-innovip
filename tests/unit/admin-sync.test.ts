import { describe, expect, it } from "vitest";
import { moneyInputNeedsSync } from "@/lib/admin/autofill";
import { mergeMedia } from "@/lib/admin/media-types";

describe("campo de dinheiro sincroniza com mudanças externas", () => {
  it("refaz o texto quando o valor em centavos mudou por fora", () => {
    expect(moneyInputNeedsSync("199,90", 25000)).toBe(true);
    expect(moneyInputNeedsSync("199,90", undefined)).toBe(true);
    expect(moneyInputNeedsSync("", 100)).toBe(true);
    expect(moneyInputNeedsSync("abc", 100)).toBe(true);
  });
  it("mantém o que está sendo digitado quando já representa o valor", () => {
    expect(moneyInputNeedsSync("199,90", 19990)).toBe(false);
    expect(moneyInputNeedsSync("199,9", 19990)).toBe(false);
    expect(moneyInputNeedsSync("", undefined)).toBe(false);
  });
});

describe("biblioteca de mídia", () => {
  const base = { id: "1", alt: "a", status: "private", width: 10, height: 10, thumbUrl: "https://x/assinada" };
  it("não troca uma miniatura existente por nenhuma", () => {
    expect(mergeMedia(base, { ...base, status: "published", thumbUrl: null }).thumbUrl).toBe("https://x/assinada");
    expect(mergeMedia(base, { ...base, status: "published", thumbUrl: null }).status).toBe("published");
  });
  it("aceita miniatura nova", () => {
    expect(mergeMedia(base, { ...base, thumbUrl: "https://x/nova" }).thumbUrl).toBe("https://x/nova");
  });
});
