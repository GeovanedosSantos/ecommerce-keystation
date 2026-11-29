import { describe, expect, it } from "vitest";
import { formatCents, formatReais } from "./price";

// O Intl separa "R$" do valor com espaço não separável (U+00A0).
const brl = (text: string) => text.replace(" ", " ");

describe("formatReais", () => {
  it.each([
    [129.9, "R$ 129,90"],
    [1234.5, "R$ 1.234,50"],
    [0.1 + 0.2, "R$ 0,30"],
  ])("formata %j como %j", (reais, text) => {
    expect(formatReais(reais)).toBe(brl(text));
  });
});

describe("formatCents", () => {
  it("converte centavos para reais antes de formatar", () => {
    expect(formatCents(12990)).toBe(brl("R$ 129,90"));
  });
});
