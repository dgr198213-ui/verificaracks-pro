import { describe, expect, it } from "vitest";
import {
  canUseSectionInCalculation,
  structuralSectionSchema,
} from "../engineering/core/sections";

const section = {
  id: "10000000-0000-0000-0000-0000000000b1",
  sectionCode: "PERFIL-TEST-100",
  manufacturerId: "10000000-0000-0000-0000-0000000000b2",
  materialId: "10000000-0000-0000-0000-0000000000b3",
  familyCode: "APR",
  shapeFamily: "cold_formed_open",
  dimensions: {
    height: { value: 100, unit: "mm" },
    flange: { value: 50, unit: "mm" },
  },
  grossArea: { value: 8.2, unit: "cm2" },
  iy: { value: 120, unit: "cm4" },
  iz: { value: 20, unit: "cm4" },
  welY: { value: 30, unit: "cm3" },
  welZ: { value: 8, unit: "cm3" },
  avY: { value: 6, unit: "cm2" },
  avZ: { value: 4, unit: "cm2" },
  torsionalConstant: { value: 1.2, unit: "cm4" },
  perforation: null,
  requiresEffectiveProperties: false,
  effectiveProperties: null,
  sourceEvidenceIds: ["10000000-0000-0000-0000-0000000000b4"],
  verificationStatus: "verified",
  verifiedBy: "Revisor de ensayo",
  verifiedAt: "2026-12-26T16:00:00Z",
  notes: "Datos ficticios exclusivos para pruebas.",
};

describe("contrato de sección estructural", () => {
  it("acepta propiedades geométricas coherentes", () => {
    const parsed = structuralSectionSchema.parse(section);
    expect(canUseSectionInCalculation(parsed)).toBe(true);
  });

  it("rechaza una inercia con unidad de área", () => {
    const parsed = structuralSectionSchema.safeParse({
      ...section,
      iy: { value: 120, unit: "cm2" },
    });
    expect(parsed.success).toBe(false);
  });

  it("bloquea una sección que necesita propiedades eficaces no aportadas", () => {
    const parsed = structuralSectionSchema.safeParse({
      ...section,
      requiresEffectiveProperties: true,
      effectiveProperties: null,
    });
    expect(parsed.success).toBe(false);
  });

  it("exige trazabilidad geométrica para perfiles perforados", () => {
    const parsed = structuralSectionSchema.safeParse({
      ...section,
      perforation: {
        isPerforated: true,
        patternCode: null,
        pitch: null,
        holeWidth: null,
        holeHeight: null,
        sourceEvidenceIds: [],
      },
    });
    expect(parsed.success).toBe(false);
  });
});
