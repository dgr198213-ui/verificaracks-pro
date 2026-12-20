import { describe, expect, it } from "vitest";
import {
  compareWithDeclared,
  selectVerifiedKgLoads,
  summarizeLoads,
  type DraftRow,
} from "../lib/planned-load";
import type { CatalogRecord } from "../lib/domain";

function row(partial: Partial<DraftRow> & { id: string }): DraftRow {
  return {
    module: "M-01",
    level: "1",
    placement: "elevado",
    pallets: "2",
    grossKgPerPallet: "600",
    ...partial,
  };
}

describe("balance de peso previsto", () => {
  it("reproduce el ejemplo de la investigación: 3 niveles x 2 palés x 600 kg = 3.600 kg", () => {
    const plan = summarizeLoads([
      row({ id: "a", level: "1" }),
      row({ id: "b", level: "2" }),
      row({ id: "c", level: "3" }),
    ]);
    expect(plan.issues).toEqual([]);
    expect(plan.modules[0]?.levels.map((level) => level.plannedKg)).toEqual([1200, 1200, 1200]);
    expect(plan.modules[0]?.elevatedKg).toBe(3600);
    expect(plan.totalKg).toBe(3600);
    expect(plan.totalPallets).toBe(6);
  });

  it("suma palés de pesos distintos en un mismo nivel y acepta coma decimal", () => {
    const plan = summarizeLoads([
      row({ id: "a", pallets: "1", grossKgPerPallet: "450,5" }),
      row({ id: "b", pallets: "1", grossKgPerPallet: "700" }),
    ]);
    expect(plan.modules[0]?.levels).toHaveLength(1);
    expect(plan.modules[0]?.levels[0]?.plannedKg).toBe(1150.5);
    expect(plan.modules[0]?.levels[0]?.pallets).toBe(2);
  });

  it("lleva las posiciones de suelo en una línea aparte", () => {
    const plan = summarizeLoads([
      row({ id: "a" }),
      row({ id: "b", placement: "suelo", level: "", pallets: "1", grossKgPerPallet: "800" }),
    ]);
    const mod = plan.modules[0];
    expect(mod?.elevatedKg).toBe(1200);
    expect(mod?.floorKg).toBe(800);
    expect(mod?.totalKg).toBe(2000);
    expect(mod?.levels.find((level) => level.placement === "suelo")?.level).toBe("Suelo");
  });

  it("excluye de los totales las filas con datos dudosos y lo avisa", () => {
    const plan = summarizeLoads([
      row({ id: "ok" }),
      row({ id: "m", module: " " }),
      row({ id: "p", pallets: "1,5" }),
      row({ id: "k", grossKgPerPallet: "-3" }),
      row({ id: "x", grossKgPerPallet: "abc" }),
      row({ id: "l", level: "" }),
    ]);
    expect(plan.totalKg).toBe(1200);
    expect(plan.issues.map((issue) => issue.rowId)).toEqual(["m", "p", "k", "x", "l"]);
  });
});

function load(partial: Record<string, unknown>): CatalogRecord {
  return {
    id: "l1",
    verification_status: "verificado",
    is_demo: false,
    capacity_unit: "kg",
    scope: "por nivel",
    declared_value: 1500,
    ...partial,
  } as CatalogRecord;
}

describe("cargas declaradas utilizables", () => {
  it("solo admite cargas verificadas, reales, en kg y con alcance por nivel o por módulo", () => {
    const rows = [
      load({ id: "ok-nivel" }),
      load({ id: "ok-modulo", scope: "por módulo", declared_value: 4000 }),
      load({ id: "pendiente", verification_status: "pendiente" }),
      load({ id: "estimado", verification_status: "estimado" }),
      load({ id: "demo", is_demo: true }),
      load({ id: "newtons", capacity_unit: "N" }),
      load({ id: "palet", scope: "por palé" }),
      load({ id: "vano", scope: "por vano" }),
    ];
    expect(selectVerifiedKgLoads(rows).map((item) => item.id)).toEqual(["ok-nivel", "ok-modulo"]);
  });

  it("descarta la revisión sustituida y conserva la vigente", () => {
    const rows = [
      load({ id: "v1" }),
      load({ id: "v2", supersedes_id: "v1", declared_value: 1600 }),
    ];
    expect(selectVerifiedKgLoads(rows).map((item) => item.id)).toEqual(["v2"]);
  });
});

describe("comparación con una carga declarada", () => {
  const plan = summarizeLoads([
    row({ id: "a", level: "1", pallets: "2", grossKgPerPallet: "600" }),
    row({ id: "b", level: "2", pallets: "2", grossKgPerPallet: "800" }),
    row({ id: "s", placement: "suelo", level: "", pallets: "5", grossKgPerPallet: "900" }),
  ]);

  it("no emite ninguna conclusión mientras nadie confirme las condiciones", () => {
    const result = compareWithDeclared(plan, { valueKg: 1500, scope: "por nivel" }, false);
    expect(result.every((item) => item.outcome.kind === "pendiente_condiciones")).toBe(true);
  });

  it("por nivel compara cada nivel elevado y deja fuera el suelo", () => {
    const result = compareWithDeclared(plan, { valueKg: 1500, scope: "por nivel" }, true);
    expect(result.map((item) => item.level)).toEqual(["1", "2"]);
    expect(result[0]?.outcome).toEqual({ kind: "no_supera", percent: 80 });
    expect(result[1]?.outcome).toEqual({ kind: "supera", percent: 106.7 });
  });

  it("por módulo compara el total elevado del módulo", () => {
    const result = compareWithDeclared(plan, { valueKg: 3000, scope: "por módulo" }, true);
    expect(result).toHaveLength(1);
    expect(result[0]?.plannedKg).toBe(2800);
    expect(result[0]?.outcome.kind).toBe("no_supera");
  });
});
