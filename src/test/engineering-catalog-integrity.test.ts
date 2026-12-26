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

const manufacturerId = "10000000-0000-0000-0000-0000000000c1";
const materialEvidenceKeys = [
  "material.elastic_modulus",
  "material.shear_modulus",
  "material.yield_strength",
  "material.poisson_ratio",
  "material.density",
  "material.ultimate_strength",
  "material.thickness_min",
  "material.thickness_max",
];
const materialEvidenceIds = materialEvidenceKeys.map(
  (_, index) => `10000000-0000-0000-0000-${String(index + 10).padStart(12, "0")}`,
);
const materialEvidenceId = materialEvidenceIds[2];
const sectionEvidenceId = "10000000-0000-0000-0000-0000000000c3";

const evidence = (
  id: string,
  rightsScope: ManufacturerParameterEvidence["rightsScope"] =
    "personal_professional_use",
  parameterKey = "material.yield_strength",
  parameterValue = 235,
  unit: ManufacturerParameterEvidence["unit"] = "MPa",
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
  originalValue: "235 MPa",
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
  applicationConditions: "Solo para el modelo y componente identificados.",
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
  id: "10000000-0000-0000-0000-0000000000c4",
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
  rightsScope: ManufacturerParameterEvidence["rightsScope"] =
    "personal_professional_use",
) =>
  new Map<string, ManufacturerParameterEvidence>(
    materialEvidenceIds.map((id, index) => [
      id,
      evidence(
        id,
        rightsScope,
        materialEvidenceKeys[index],
        [210, 81, 235, 0.3, 7850, 360, 1, 3][index],
        [
          "GPa",
          "GPa",
          "MPa",
          "ratio",
          "kg_per_m3",
          "MPa",
          "mm",
          "mm",
        ][index] as ManufacturerParameterEvidence["unit"],
      ),
    ]),
  );

const section: StructuralSection = {
  id: "10000000-0000-0000-0000-0000000000c5",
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

describe("integridad del catálogo técnico y sus evidencias", () => {
  it("bloquea un material cuya referencia documental no está cargada", () => {
    const issues = inspectMaterialEvidence(material, new Map());
    expect(issues.map((issue) => issue.code)).toContain("missing");
    expect(canUseMaterialWithEvidence(material, new Map())).toBe(false);
  });

  it(
    "permite el uso profesional con evidencia verificada y alcance explícito",
    () => {
      const evidenceById = materialEvidenceMap();
      expect(
        canUseMaterialWithEvidence(material, evidenceById, "professional"),
      ).toBe(true);
    },
  );

  it(
    "rechaza una evidencia cuyo valor no coincide aunque la clave sea correcta",
    () => {
      const evidenceById = materialEvidenceMap();
      const elasticId = materialEvidenceIds[0]!;
      evidenceById.set(
        elasticId,
        evidence(
          elasticId,
          "personal_professional_use",
          "material.elastic_modulus",
          200,
          "GPa",
        ),
      );
      expect(inspectMaterialEvidence(material, evidenceById)).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: "value_mismatch" }),
        ]),
      );
      expect(canUseMaterialWithEvidence(material, evidenceById)).toBe(false);
    },
  );

  it("acepta valores equivalentes tras conversión de unidades", () => {
    const evidenceById = materialEvidenceMap();
    const elasticId = materialEvidenceIds[0]!;
    evidenceById.set(
      elasticId,
      evidence(
        elasticId,
        "personal_professional_use",
        "material.elastic_modulus",
        210000,
        "MPa",
      ),
    );
    expect(canUseMaterialWithEvidence(material, evidenceById)).toBe(true);
  });

  it("rechaza una unidad de dimensión incompatible", () => {
    const evidenceById = materialEvidenceMap();
    const elasticId = materialEvidenceIds[0]!;
    evidenceById.set(
      elasticId,
      evidence(
        elasticId,
        "personal_professional_use",
        "material.elastic_modulus",
        210,
        "kN",
      ),
    );
    expect(inspectMaterialEvidence(material, evidenceById)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "unit_mismatch" }),
      ]),
    );
    expect(canUseMaterialWithEvidence(material, evidenceById)).toBe(false);
  });

  it("rechaza evidencia verificada de un parámetro ajeno al material", () => {
    const unrelatedId = materialEvidenceIds[0]!;
    const evidenceById = materialEvidenceMap();
    evidenceById.set(
      unrelatedId,
      evidence(unrelatedId, "personal_professional_use", "beam.inertia_y"),
    );
    expect(inspectMaterialEvidence(material, evidenceById)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "parameter_mismatch" }),
      ]),
    );
    expect(canUseMaterialWithEvidence(material, evidenceById)).toBe(false);
  });

  it("bloquea el uso profesional si los derechos son desconocidos", () => {
    const evidenceById = materialEvidenceMap("unknown");
    expect(inspectMaterialEvidence(material, evidenceById)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "rights_not_authorized" }),
      ]),
    );
    expect(canUseMaterialWithEvidence(material, evidenceById)).toBe(false);
  });

  it("bloquea el uso comercial sin permiso SaaS explícito", () => {
    const evidenceById = materialEvidenceMap("personal_professional_use");
    expect(
      canUseMaterialWithEvidence(material, evidenceById, "commercial"),
    ).toBe(false);
  });

  it("permite uso comercial solo con alcance autorizado", () => {
    const evidenceById = materialEvidenceMap("commercial_saas_use_authorized");
    expect(
      canUseMaterialWithEvidence(material, evidenceById, "commercial"),
    ).toBe(true);
  });

  it("impide mezclar evidencias de fabricantes distintos", () => {
    const otherManufacturerEvidence = {
      ...evidence(sectionEvidenceId),
      manufacturerId: "10000000-0000-0000-0000-0000000000cf",
    };
    const evidenceById = new Map([
      [sectionEvidenceId, otherManufacturerEvidence],
    ]);
    expect(inspectSectionEvidence(section, evidenceById)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "manufacturer_mismatch" }),
      ]),
    );
    expect(canUseSectionWithEvidence(section, evidenceById)).toBe(false);
  });

  it("comprueba que el perfil utiliza el material enlazado", () => {
    const evidenceById = new Map([
      ...materialEvidenceMap(),
      [sectionEvidenceId, evidence(sectionEvidenceId)],
    ]);
    expect(
      canUseSectionAndMaterialWithEvidence(section, material, evidenceById),
    ).toBe(true);
    expect(
      canUseSectionAndMaterialWithEvidence(
        {
          ...section,
          materialId: "10000000-0000-0000-0000-0000000000ce",
        },
        material,
        evidenceById,
      ),
    ).toBe(false);
  });

  it("bloquea una sección si falta evidencia de sus propiedades", () => {
    const evidenceById = materialEvidenceMap();
    expect(canUseSectionWithEvidence(section, evidenceById)).toBe(false);
  });
});
