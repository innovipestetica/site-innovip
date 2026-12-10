import { describe, expect, it } from "vitest";
import {
  addressParts,
  centsToInput,
  formatAddress,
  formatPhone,
  formatCents,
  localInputToUtc,
  parseBrlToCents,
  utcToLocalInput,
} from "@/lib/cms/format";

describe("datas em America/Sao_Paulo", () => {
  it("converte horário local para UTC e volta", () => {
    const utc = localInputToUtc("2026-11-20T09:30");
    expect(utc).toBe("2026-11-20T12:30:00.000Z"); // UTC-3
    expect(utcToLocalInput(utc)).toBe("2026-11-20T09:30");
  });

  it("virada de dia em UTC", () => {
    expect(localInputToUtc("2026-12-31T23:00")).toBe("2027-01-01T02:00:00.000Z");
    expect(utcToLocalInput("2027-01-01T02:00:00Z")).toBe("2026-12-31T23:00");
  });

  it("entrada inválida", () => {
    expect(localInputToUtc("31/12/2026 23:00")).toBeUndefined();
    expect(utcToLocalInput("nao-e-data")).toBe("");
  });
});

describe("valores em centavos", () => {
  it.each([
    ["199,90", 19990],
    ["R$ 1.234,56", 123456],
    ["1234.5", 123450],
    ["1.500", 150000],
    ["0", 0],
  ])("%s → %d", (input, cents) => expect(parseBrlToCents(input)).toBe(cents));

  it("vazio e inválido", () => {
    expect(parseBrlToCents("  ")).toBeUndefined();
    expect(parseBrlToCents("12,345")).toBeNull();
    expect(parseBrlToCents("abc")).toBeNull();
    expect(parseBrlToCents("-10")).toBeNull();
  });

  it("formata", () => {
    expect(formatCents(19990).replace(/\s/g, " ")).toBe("R$ 199,90");
    expect(centsToInput(19990)).toBe("199,90");
  });
});

describe("telefone e endereço", () => {
  it("formata celular e fixo", () => {
    expect(formatPhone("5511999998888")).toBe("(11) 99999-8888");
    expect(formatPhone("551133334444")).toBe("(11) 3333-4444");
    expect(formatPhone("123")).toBe("123");
  });

  it("monta o endereço só com o que existe", () => {
    const a = { street: "Rua A", number: "10", district: "Moema", city: "São Paulo", state: "SP", postal_code: "04000000" };
    expect(addressParts(a)).toEqual(["Rua A, 10", "Moema", "São Paulo – SP", "CEP 04000-000"]);
    expect(formatAddress(a, " · ")).toBe("Rua A, 10 · Moema · São Paulo – SP · CEP 04000-000");
    expect(formatAddress(undefined)).toBe("");
    expect(formatAddress({ city: "São Paulo" })).toBe("São Paulo");
  });
});
