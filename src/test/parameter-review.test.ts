import { describe, expect, it } from "vitest";
import {
  canUseAsVerifiedEvidence,
  canUseInCommercialCalculation,
  type ManufacturerParameterEvidence,
} from "../engineering/core/evidence";
import {
  beginManufacturerEvidenceReview,
  resolveManufacturerEvidenceReview,
} from "../engineering/core/parameter-review";
import { buildManufacturerParameterEvidence } from "../lib/manufacturer-evidence";

const source = {
  id: "20000000-0000-0000-0000-0000000000d1",
  manufacturerId: "20000000-0000-0000-0000-0000000000d2",
  manufacturerName: "Fabricante de ensayo",
  title: "Ficha técnica de larguero",
  revision: "Rev. 3",
  documentDate: "2026-03-01",
  sha256: "c".repeat(64),
};

const draft = {
  systemFamilyCode: "APR",
  systemModel: "Serie de ensayo",
  componentCode: "L-2700",
  parameterKey: "beam.inertia_y",
  parameterValue: "125",
  unit: "cm4" as const,
  origin: "manufacturer_declaration" as const,
  sourcePage: "14",
  applicationConditions: "Luz y apoyos indicados en la ficha.",
  configurationJson: "{}",
  limitationsText: "",
  rightsScope: "personal_professional_use" as const,
  rightsNotes: "Uso profesional propio.",
};

function documentedEvidence(): ManufacturerParameterEvidence {
  return buildManufacturerParameterEvidence(
    source,
    draft,
    "20000000-0000-0000-0000-0000000000d3",
    "2026-12-26T17:00:00Z",
  );
}

describe("flujo de revisión de parámetros de fabricante", () => {
  it("exige pasar por revisión antes de verificar", () => {
    const evidence = documentedEvidence();
    expect(() =>
      resolveManufacturerEvidenceReview(
        evidence,
        "verified",
        "Revisor",
        "2026-12-26T17:10:00Z",
        "Comprobado contra la tabla original.",
      ),
    ).toThrow("debe estar en revisión");
  });

  it("verifica con trazabilidad y registra quién, cuándo y por qué", () => {
    const inReview = beginManufacturerEvidenceReview(documentedEvidence());
    const verified = resolveManufacturerEvidenceReview(
      inReview,
      "verified",
      "Técnico revisor",
      "2026-12-26T17:10:00Z",
      "Valor, unidad, modelo, luz y página contrastados con el documento.",
    );

    expect(verified.verificationStatus).toBe("verified");
    expect(verified.reviewedBy).toBe("Técnico revisor");
    expect(verified.reviewNotes).toContain("modelo");
    expect(canUseAsVerifiedEvidence(verified)).toBe(true);
    expect(canUseInCommercialCalculation(verified)).toBe(false);
  });

  it("no permite verificar si falta la página o tabla de origen", () => {
    const inReview = beginManufacturerEvidenceReview(
      buildManufacturerParameterEvidence(
        source,
        { ...draft, sourcePage: "" },
        "20000000-0000-0000-0000-0000000000d4",
        "2026-12-26T17:00:00Z",
      ),
    );
    expect(() =>
      resolveManufacturerEvidenceReview(
        inReview,
        "verified",
        "Técnico revisor",
        "2026-12-26T17:10:00Z",
        "Revisión realizada.",
      ),
    ).toThrow("página o tabla");
  });

  it("permite registrar contradicción sin marcar el dato como utilizable", () => {
    const inReview = beginManufacturerEvidenceReview(documentedEvidence());
    const contradictory = resolveManufacturerEvidenceReview(
      inReview,
      "contradictory",
      "Técnico revisor",
      "2026-12-26T17:10:00Z",
      "El valor no coincide con otra revisión del fabricante.",
    );
    expect(contradictory.verificationStatus).toBe("contradictory");
    expect(canUseAsVerifiedEvidence(contradictory)).toBe(false);
    expect(contradictory.verifiedBy).toBeNull();
  });

  it("separa la validación técnica del permiso comercial", () => {
    const inReview = beginManufacturerEvidenceReview(documentedEvidence());
    const verified = resolveManufacturerEvidenceReview(
      inReview,
      "verified",
      "Técnico revisor",
      "2026-12-26T17:10:00Z",
      "Dato contrastado.",
    );
    const commercial = {
      ...verified,
      rightsScope: "commercial_saas_use_authorized" as const,
    };
    expect(canUseAsVerifiedEvidence(verified)).toBe(true);
    expect(canUseInCommercialCalculation(commercial)).toBe(true);
    expect(canUseInCommercialCalculation(verified)).toBe(false);
  });
});
