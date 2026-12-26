import { describe, expect, it } from "vitest";
import type { ManufacturerParameterEvidence } from "../engineering/core/evidence";
import {
  canUseMaterialWithEvidence,
  canUseSectionAndMaterialWithEvidence,
  canUseSectionWithEvidence,
  inspectMaterialEvidence,
  inspectSectionEvidence,
} from "../engineering/core/catalog-integrity";
import type { StructuralMaterial } from "../engineering/core/materials";
import type { StructuralSection } from "../engineering/core/sections";

type RightsScope = ManufacturerParameterEvidence["rightsScope"];

const manufacturerId = "manufacturer-1";
const sectionEvidenceId = "section-evidence";
const materialKeys = [
  "material.elastic_modulus",
  "material.shear_modulus",
  "material.yield_strength",
  "material.poisson_ratio",
  "material.density",
  "material.ultimate_strength",
  "material.thickness_min",
  "material.thickness_max",
];
const materialEvidenceIds = materialKeys.map((_, index) => `material-${index}`);

const evidence = (
  id: string,
  parameterKey: string,
  parameterValue: number,
  unit: ManufacturerParameterEvidence["unit"],
  rightsScope: RightsScope = "personal_professional_use",
): ManufacturerParameterEvidence => ({
  id,
  manufacturerId,
  manufacturerName: "Fabricante de ensayo",
  systemFamilyCode: "APR",
  systemModel: "Modelo de ensayo",
  componentCode: "COMP-01",
  parameterKey,
  parameterValue,
  unit,
  originalValue: String(parameterValue),
  origin: "manufacturer_declaration",
  verificationStatus: "verified",
  sourceDocumentId: "doc-001",
  sourceDocumentTitle: "Ficha técnica de ensayo",
  sourceRevision: "Rev. A",
  sourcePage: "4",
  sourceSha256: "a".repeat(64),
  sourceUrl: null,
  sourceDate: "2026-01-15",
  retrievedAt: "2026-12-26T15:00:00Z",
  applicationConditions: "Solo para el modelo identificado.",
  configuration: { model: "Modelo de ensayo" },
  limitations: ["No extrapolar a otras referencias."],
  rightsScope,
  rightsNotes: "Permiso documentado para pruebas.",
  verifiedBy: "Revisor técnico",
  verifiedAt: "2026-12-26T16:00:00Z",
  reviewedBy: "Revisor técnico",
  reviewedAt: "2026-12-26T16:00:00Z",
  reviewNotes: "Contraste con la fuente original.",
});

const material: StructuralMaterial = {
  id: "material-1",
  designation: "Material de ensayo",
  grade: "Grado de ensayo",
  materialType: "structural_steel",
  productStandard: "Norma de ensayo",
  productStandardEdition: "Edición de ensayo",
  elasticModulus: { value: 210, unit: "GPa" },
  shearModulus: { value: 81, unit: "GPa" },
  poissonRatio: 0.3,
  density: { value: 7850, unit: "kg_per_m3" },
  yieldStrength: { value: 235, unit: "MPa" },
  ultimateStrength: { value: 360, unit: "MPa" },
  thicknessRange: {
    min: { value: 1, unit: "mm" },
    max: { value: 3, unit: "mm" },
  },
  sourceEvidenceIds: materialEvidenceIds,
  verificationStatus: "verified",
  verifiedBy: "Revisor técnico",
  verifiedAt: "2026-12-26T16:00:00Z",
  notes: "Datos ficticios exclusivos para pruebas.",
};

const materialEvidenceMap = (
  rightsScope: RightsScope = "personal_professional_use",
) => {
  const values = [210, 81, 235, 0.3, 7850, 360, 1, 3];
  const units: ManufacturerParameterEvidence["unit"][] = [
    "GPa",
    "GPa",
    "MPa",
    "ratio",
    "kg_per_m3",
    "MPa",
    "mm",
    "mm",
  ];
  return new Map(
    materialEvidenceIds.map((id, index) => [
      id,
      evidence(id, materialKeys[index], values[index], units[index], rightsScope),
    ]),
  );
};

const section: StructuralSection = {
  id: "section-1",
  sectionCode: "PERFIL-ENSAYO",
  manufacturerId,
  materialId: material.id,
  familyCode: "APR",
  shapeFamily: "cold_formed_open",
  dimensions: { height: { value: 100, unit: "mm" } },
  grossArea: { value: 8, unit: "cm2" },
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
  sourceEvidenceIds: [sectionEvidenceId],
  verificationStatus: "verified",
  verifiedBy: "Revisor técnico",
  verifiedAt: "2026-12-26T16:00:00Z",
  notes: "Datos ficticios exclusivos para pruebas.",
};

const expectIssue = (
  evidenceById: ReadonlyMap<string, ManufacturerParameterEvidence>,
  code: string,
) => {
  const issues = inspectMaterialEvidence(material, evidenceById);
  expect(issues.map((issue) => issue.code)).toContain(code);
};

describe("integridad del catálogo técnico", () => {
  it("bloquea referencias documentales ausentes", () => {
    expectIssue(new Map(), "missing");
    expect(canUseMaterialWithEvidence(material, new Map())).toBe(false);
  });

  it("permite evidencia profesional verificada", () => {
    const evidenceById = materialEvidenceMap();
    expect(canUseMaterialWithEvidence(material, evidenceById)).toBe(true);
  });

  it("rechaza valores documentados distintos", () => {
    const evidenceById = materialEvidenceMap();
    const id = materialEvidenceIds[0];
    evidenceById.set(id, evidence(id, materialKeys[0], 200, "GPa"));
    expectIssue(evidenceById, "value_mismatch");
    expect(canUseMaterialWithEvidence(material, evidenceById)).toBe(false);
  });

  it("acepta valores equivalentes tras convertir unidades", () => {
    const evidenceById = materialEvidenceMap();
    const id = materialEvidenceIds[0];
    evidenceById.set(id, evidence(id, materialKeys[0], 210000, "MPa"));
    expect(canUseMaterialWithEvidence(material, evidenceById)).toBe(true);
  });

  it("rechaza unidades de dimensión incompatible", () => {
    const evidenceById = materialEvidenceMap();
    const id = materialEvidenceIds[0];
    evidenceById.set(id, evidence(id, materialKeys[0], 210, "kN"));
    expectIssue(evidenceById, "unit_mismatch");
    expect(canUseMaterialWithEvidence(material, evidenceById)).toBe(false);
  });

  it("rechaza evidencias de parámetros ajenos", () => {
    const evidenceById = materialEvidenceMap();
    const id = materialEvidenceIds[0];
    evidenceById.set(id, evidence(id, "beam.inertia_y", 12, "cm4"));
    expectIssue(evidenceById, "parameter_mismatch");
    expect(canUseMaterialWithEvidence(material, evidenceById)).toBe(false);
  });

  it("bloquea derechos de uso desconocidos", () => {
    const evidenceById = materialEvidenceMap("unknown");
    expectIssue(evidenceById, "rights_not_authorized");
    expect(canUseMaterialWithEvidence(material, evidenceById)).toBe(false);
  });

  it("exige permiso explícito para uso comercial", () => {
    const personal = materialEvidenceMap("personal_professional_use");
    const commercial = materialEvidenceMap("commercial_saas_use_authorized");
    expect(canUseMaterialWithEvidence(material, personal, "commercial")).toBe(false);
    expect(canUseMaterialWithEvidence(material, commercial, "commercial")).toBe(true);
  });

  it("impide mezclar evidencias de fabricantes", () => {
    const otherEvidence = {
      ...evidence(sectionEvidenceId, "section.test", 1, "mm"),
      manufacturerId: "manufacturer-2",
    };
    const evidenceById = new Map([[sectionEvidenceId, otherEvidence]]);
    const issues = inspectSectionEvidence(section, evidenceById);
    expect(issues.map((issue) => issue.code)).toContain("manufacturer_mismatch");
    expect(canUseSectionWithEvidence(section, evidenceById)).toBe(false);
  });

  it("comprueba la relación entre perfil y material", () => {
    const evidenceById = new Map([
      ...materialEvidenceMap(),
      [sectionEvidenceId, evidence(sectionEvidenceId, "section.test", 1, "mm")],
    ]);
    expect(
      canUseSectionAndMaterialWithEvidence(section, material, evidenceById),
    ).toBe(true);
    expect(
      canUseSectionAndMaterialWithEvidence(
        { ...section, materialId: "other-material" },
        material,
        evidenceById,
      ),
    ).toBe(false);
  });

  it("bloquea secciones sin su evidencia", () => {
    expect(canUseSectionWithEvidence(section, materialEvidenceMap())).toBe(false);
  });
});
