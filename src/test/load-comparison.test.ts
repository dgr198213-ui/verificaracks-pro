import { describe, expect, it } from "vitest";
import type { CatalogRecord } from "../lib/domain";
import { haveSameLoadBasis, isCurrentRevision } from "../lib/load-comparison";

function load(id: string, patch: Partial<CatalogRecord> = {}): CatalogRecord {
  return {
    id,
    declared_value: 1000,
    capacity_unit: "kg/nivel",
    scope: "por nivel",
    configuration: { span_mm: 2700, height_mm: 6000 },
    conditions: { distribution: "uniforme" },
    ...patch,
  };
}

describe("base de comparación de cargas", () => {
  it("admite objetos equivalentes aunque cambie el orden de sus claves", () => {
    const first = load("a");
    const second = load("b", { configuration: { height_mm: 6000, span_mm: 2700 } });

    expect(haveSameLoadBasis(first, second)).toBe(true);
  });

  it("rechaza otra unidad, configuración o condiciones", () => {
    const first = load("a");

    expect(haveSameLoadBasis(first, load("b", { capacity_unit: "kg/vano" }))).toBe(false);
    expect(
      haveSameLoadBasis(first, load("b", { configuration: { span_mm: 3300, height_mm: 6000 } })),
    ).toBe(false);
    expect(haveSameLoadBasis(first, load("b", { conditions: { distribution: "puntual" } }))).toBe(
      false,
    );
  });

  it("excluye revisiones que ya tienen una revisión posterior", () => {
    const previous = load("anterior");
    const current = load("actual", { supersedes_id: previous.id });
    const rows = [previous, current];

    expect(isCurrentRevision(previous, rows)).toBe(false);
    expect(isCurrentRevision(current, rows)).toBe(true);
  });
});
