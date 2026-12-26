import { describe, expect, it } from "vitest";
import { quantitySchemaFor } from "../engineering/core/quantities";

describe("esquemas de cantidades dimensionales", () => {
  it("acepta una longitud expresada en centímetros", () => {
    expect(quantitySchemaFor("length").safeParse({ value: 25, unit: "cm" }).success).toBe(true);
  });

  it("rechaza una unidad de dimensión incompatible", () => {
    expect(quantitySchemaFor("length").safeParse({ value: 25, unit: "kN" }).success).toBe(false);
  });

  it("rechaza magnitudes no finitas", () => {
    expect(
      quantitySchemaFor("force").safeParse({ value: Number.POSITIVE_INFINITY, unit: "kN" }).success,
    ).toBe(false);
  });
});
