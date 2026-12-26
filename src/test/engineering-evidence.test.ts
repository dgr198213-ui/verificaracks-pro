import { describe, expect, it } from "vitest";
import {
  canRedistributeSourceContent,
  canUseAsVerifiedEvidence,
  canUseInCommercialCalculation,
  manufacturerParameterEvidenceSchema,
} from "../engineering/core/evidence";

const pendingEvidence = {
  id: "10000000-0000-0000-0000-0000000000a1",
  manufacturerId: "10000000-0000-0000-0000-0000000000a2",
  manufacturerName: "Fabricante de ensayo",
  systemFamilyCode: "APR",
  systemModel: "Sistema X",
  componentCode: "L-2700",
  parameterKey: "beam.inertia_y",
  parameterValue: 125,
  unit: "cm4",
  originalValue: "125 cm⁴",
  origin: "manufacturer_declaration",
  verificationStatus: "documented_not_validated",
  sourceDocumentId: "doc-001",
  sourceDocumentTitle: "Ficha técnica de ensayo",
  sourceRevision: "Rev. A",
  sourcePage: "12",
  sourceSha256: "a".repeat(64),
  sourceUrl: null,
  sourceDate: "2026-01-15",
  retrievedAt: "2026-12-26T15:00:00Z",
  applicationConditions: "Perfil y luz indicados en la ficha.",
  configuration: { span_mm: 2700, profile: "L-2700" },
  limitations: ["No extrapolar a otras luces."],
  rightsScope: "personal_professional_use",
  rightsNotes: "Uso profesional autorizado por el titular de la copia.",
  verifiedBy: null,
  verifiedAt: null,
};

describe("contrato de evidencia de parámetros de fabricante", () => {
  it("acepta un dato documentado sin elevarlo a verificado", () => {
    const parsed = manufacturerParameterEvidenceSchema.parse(pendingEvidence);
    expect(parsed.verificationStatus).toBe("documented_not_validated");
    expect(canUseAsVerifiedEvidence(parsed)).toBe(false);
  });

  it("exige unidad explícita para valores numéricos", () => {
    const parsed = manufacturerParameterEvidenceSchema.safeParse({
      ...pendingEvidence,
      unit: null,
    });
    expect(parsed.success).toBe(false);
  });

  it("bloquea el estado verificado si falta revisión, página, hash o responsable", () => {
    const parsed = manufacturerParameterEvidenceSchema.safeParse({
      ...pendingEvidence,
      verificationStatus: "verified",
      verifiedBy: null,
      verifiedAt: null,
      sourcePage: null,
      sourceRevision: null,
      sourceSha256: null,
    });
    expect(parsed.success).toBe(false);
  });

  it("separa la verificación técnica del permiso de uso comercial", () => {
    const parsed = manufacturerParameterEvidenceSchema.parse({
      ...pendingEvidence,
      verificationStatus: "verified",
      verifiedBy: "Revisor técnico",
      verifiedAt: "2026-12-26T16:00:00Z",
      reviewedBy: "Revisor técnico",
      reviewedAt: "2026-12-26T16:00:00Z",
      reviewNotes: "Dato contrastado con la fuente original.",
    });
    expect(canUseAsVerifiedEvidence(parsed)).toBe(true);
    expect(canUseInCommercialCalculation(parsed)).toBe(false);
  });

  it("permite cálculo comercial solo con autorización SaaS explícita", () => {
    const parsed = manufacturerParameterEvidenceSchema.parse({
      ...pendingEvidence,
      verificationStatus: "verified",
      verifiedBy: "Revisor técnico",
      verifiedAt: "2026-12-26T16:00:00Z",
      reviewedBy: "Revisor técnico",
      reviewedAt: "2026-12-26T16:00:00Z",
      reviewNotes: "Dato contrastado con la fuente original.",
      rightsScope: "commercial_saas_use_authorized",
    });
    expect(canUseAsVerifiedEvidence(parsed)).toBe(true);
    expect(canUseInCommercialCalculation(parsed)).toBe(true);
  });

  it("solo permite redistribuir contenido fuente con permiso específico", () => {
    const personal = manufacturerParameterEvidenceSchema.parse(pendingEvidence);
    const redistribution = manufacturerParameterEvidenceSchema.parse({
      ...pendingEvidence,
      rightsScope: "redistribution_permitted",
    });
    expect(canRedistributeSourceContent(personal)).toBe(false);
    expect(canRedistributeSourceContent(redistribution)).toBe(true);
  });

  it("permite verificar técnicamente una fuente aunque los derechos comerciales sean desconocidos", () => {
    const parsed = manufacturerParameterEvidenceSchema.parse({
      ...pendingEvidence,
      verificationStatus: "verified",
      verifiedBy: "Revisor técnico",
      verifiedAt: "2026-12-26T16:00:00Z",
      reviewedBy: "Revisor técnico",
      reviewedAt: "2026-12-26T16:00:00Z",
      reviewNotes: "Dato contrastado con la fuente original.",
      rightsScope: "unknown",
    });
    expect(canUseAsVerifiedEvidence(parsed)).toBe(true);
    expect(canUseInCommercialCalculation(parsed)).toBe(false);
  });
});
