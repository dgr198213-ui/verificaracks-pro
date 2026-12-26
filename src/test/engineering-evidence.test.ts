import { describe, expect, it } from "vitest";
import {
  canUseAsVerifiedEvidence,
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

  it("permite verificar solo con trazabilidad completa y derechos conocidos", () => {
    const parsed = manufacturerParameterEvidenceSchema.parse({
      ...pendingEvidence,
      verificationStatus: "verified",
      verifiedBy: "Revisor técnico",
      verifiedAt: "2026-12-26T16:00:00Z",
    });
    expect(canUseAsVerifiedEvidence(parsed)).toBe(true);
  });

  it("no permite elevar a verificado con derechos desconocidos", () => {
    const parsed = manufacturerParameterEvidenceSchema.safeParse({
      ...pendingEvidence,
      verificationStatus: "verified",
      verifiedBy: "Revisor técnico",
      verifiedAt: "2026-12-26T16:00:00Z",
      rightsScope: "unknown",
    });
    expect(parsed.success).toBe(false);
  });
});
