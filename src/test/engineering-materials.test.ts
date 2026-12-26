import { describe, expect, it } from "vitest";
import {
  canUseMaterialAtThickness,
  canUseMaterialInCalculation,
  structuralMaterialSchema,
} from "../engineering/core/materials";

const material = {
  id: "10000000-0000-0000-0000-0000000000a1",
  designation: "Acero estructural de ensayo",
  grade: "S235",
  materialType: "structural_steel",
  productStandard: "Norma de producto identificada",
  productStandardEdition: "Edición de ensayo",
  elasticModulus: { value: 210, unit: "GPa" },
  shearModulus: { value: 81, unit: "GPa" },
  poissonRatio: 0.3,
  density: { value: 7850, unit: "kg_per_m3" },
  yieldStrength: { value: 235, unit: "MPa" },
  ultimateStrength: { value: 360, unit: "MPa" },
  thicknessRange: {
    min: { value: 1.5, unit: "mm" },
    max: { value: 3, unit: "mm" },
  },
  sourceEvidenceIds: ["10000000-0000-0000-0000-0000000000a2"],
  verificationStatus: "verified",
  verifiedBy: "Revisor de ensayo",
  verifiedAt: "2026-12-26T16:00:00Z",
  notes: "Datos ficticios exclusivos para pruebas; no son valores de proyecto.",
};

describe("contrato de material estructural", () => {
  it("acepta propiedades con unidades dimensionalmente correctas", () => {
    expect(structuralMaterialSchema.parse(material).designation).toBe(material.designation);
  });

  it("rechaza un módulo elástico expresado como fuerza", () => {
    const parsed = structuralMaterialSchema.safeParse({
      ...material,
      elasticModulus: { value: 210, unit: "kN" },
    });
    expect(parsed.success).toBe(false);
  });

  it("bloquea un material no verificado o incompleto", () => {
    const parsed = structuralMaterialSchema.parse({
      ...material,
      verificationStatus: "documented_not_validated",
    });
    expect(canUseMaterialInCalculation(parsed)).toBe(false);
  });

  it("limita el uso al intervalo de espesor documentado", () => {
    const parsed = structuralMaterialSchema.parse(material);
    expect(canUseMaterialAtThickness(parsed, { value: 2, unit: "mm" })).toBe(true);
    expect(canUseMaterialAtThickness(parsed, { value: 4, unit: "mm" })).toBe(false);
  });

  it("rechaza un rango de espesor invertido", () => {
    const parsed = structuralMaterialSchema.safeParse({
      ...material,
      thicknessRange: {
        min: { value: 4, unit: "mm" },
        max: { value: 2, unit: "mm" },
      },
    });
    expect(parsed.success).toBe(false);
  });

  it("rechaza resistencia última inferior al límite elástico", () => {
    const parsed = structuralMaterialSchema.safeParse({
      ...material,
      ultimateStrength: { value: 200, unit: "MPa" },
    });
    expect(parsed.success).toBe(false);
  });
});
