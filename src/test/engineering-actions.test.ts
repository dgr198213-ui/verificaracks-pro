import { describe, expect, it } from "vitest";
import {
  actionCaseSchema,
  canUseActionCase,
  canUseLoadCombination,
  loadCombinationSchema,
} from "../engineering/core/actions";

const actionCase = {
  id: "10000000-0000-0000-0000-0000000000c1",
  name: "Acción vertical de prueba",
  actionType: "storage_live",
  components: [
    {
      id: "10000000-0000-0000-0000-0000000000c2",
      effectType: "point_force",
      value: { value: 12, unit: "kN" },
      axis: "z",
      sign: -1,
      applicationPoint: {
        x: { value: 0, unit: "mm" },
        y: { value: 0, unit: "mm" },
        z: { value: 500, unit: "mm" },
      },
      notes: "Magnitud ficticia de prueba; no representa una carga normativa.",
    },
  ],
  sourceEvidenceIds: ["10000000-0000-0000-0000-0000000000c3"],
  verificationStatus: "verified",
  verifiedBy: "Revisor de ensayo",
  verifiedAt: "2026-12-26T16:00:00Z",
  notes: "Caso ficticio exclusivo para pruebas.",
};

const combination = {
  id: "10000000-0000-0000-0000-0000000000c4",
  name: "Combinación de prueba",
  combinationType: "ULS",
  designSituation: "persistent_transient",
  factors: [
    { actionCaseId: "10000000-0000-0000-0000-0000000000c1", factor: 1.1 },
    { actionCaseId: "10000000-0000-0000-0000-0000000000c5", factor: 0.6 },
  ],
  basisReference: "Criterio de proyecto de ensayo",
  nationalAnnex: null,
  projectCriteria: "Coeficientes ficticios de prueba; no son valores normativos.",
  sourceEvidenceIds: ["10000000-0000-0000-0000-0000000000c3"],
  verificationStatus: "verified",
  verifiedBy: "Revisor de ensayo",
  verifiedAt: "2026-12-26T16:00:00Z",
  notes: "Combinación ficticia exclusiva para pruebas.",
};

describe("contratos de acciones y combinaciones", () => {
  it("acepta acciones con magnitud y unidad dimensionalmente correctas", () => {
    const parsed = actionCaseSchema.parse(actionCase);
    expect(canUseActionCase(parsed)).toBe(true);
  });

  it("rechaza una fuerza puntual expresada como longitud", () => {
    const parsed = actionCaseSchema.safeParse({
      ...actionCase,
      components: [
        {
          ...actionCase.components[0],
          value: { value: 12, unit: "mm" },
        },
      ],
    });
    expect(parsed.success).toBe(false);
  });

  it("acepta combinaciones con factores explícitos y trazables", () => {
    const parsed = loadCombinationSchema.parse(combination);
    expect(canUseLoadCombination(parsed)).toBe(true);
  });

  it("rechaza casos de acción repetidos dentro de la misma combinación", () => {
    const parsed = loadCombinationSchema.safeParse({
      ...combination,
      factors: [
        combination.factors[0],
        { ...combination.factors[1]!, actionCaseId: combination.factors[0]!.actionCaseId },
      ],
    });
    expect(parsed.success).toBe(false);
  });

  it("no permite usar combinaciones sin referencia de base", () => {
    const parsed = loadCombinationSchema.parse({
      ...combination,
      verificationStatus: "documented_not_validated",
    });
    expect(canUseLoadCombination(parsed)).toBe(false);
  });
});
