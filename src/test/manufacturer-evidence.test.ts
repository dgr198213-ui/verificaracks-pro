import { describe, expect, it } from "vitest";
import { buildManufacturerParameterEvidence } from "../lib/manufacturer-evidence";

const source = {
  id: "10000000-0000-0000-0000-0000000000d1",
  manufacturerId: "10000000-0000-0000-0000-0000000000d2",
  manufacturerName: "Fabricante de ensayo",
  title: "Ficha técnica de larguero",
  revision: "Rev. 3",
  documentDate: "2026-03-01",
  sha256: "b".repeat(64),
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
  configurationJson: '{"span_mm": 2700, "load_case": "uniform"}',
  limitationsText: "No extrapolar a otras luces.\nNo mezclar con otra serie.",
  rightsScope: "personal_professional_use" as const,
  rightsNotes: "Permiso profesional declarado para uso propio.",
};

describe("captura de parámetros desde documentación de fabricante", () => {
  it("crea un registro numérico vinculado a documento, página, revisión y hash", () => {
    const evidence = buildManufacturerParameterEvidence(
      source,
      draft,
      "10000000-0000-0000-0000-0000000000d3",
      "2026-12-26T16:30:00Z",
    );

    expect(evidence.parameterValue).toBe(125);
    expect(evidence.unit).toBe("cm4");
    expect(evidence.sourceDocumentId).toBe(source.id);
    expect(evidence.sourcePage).toBe("14");
    expect(evidence.sourceSha256).toBe(source.sha256);
    expect(evidence.verificationStatus).toBe("documented_not_validated");
    expect(evidence.limitations).toHaveLength(2);
  });

  it("rechaza un valor numérico sin unidad", () => {
    expect(() =>
      buildManufacturerParameterEvidence(
        source,
        { ...draft, unit: null },
        "10000000-0000-0000-0000-0000000000d3",
        "2026-12-26T16:30:00Z",
      ),
    ).toThrow();
  });

  it("admite un parámetro textual sin unidad", () => {
    const evidence = buildManufacturerParameterEvidence(
      source,
      { ...draft, parameterValue: "perfil galvanizado", unit: null },
      "10000000-0000-0000-0000-0000000000d3",
      "2026-12-26T16:30:00Z",
    );
    expect(evidence.parameterValue).toBe("perfil galvanizado");
    expect(evidence.unit).toBeNull();
  });

  it("rechaza configuración JSON que no sea un objeto", () => {
    expect(() =>
      buildManufacturerParameterEvidence(
        source,
        { ...draft, configurationJson: "[1,2,3]" },
        "10000000-0000-0000-0000-0000000000d3",
        "2026-12-26T16:30:00Z",
      ),
    ).toThrow("La configuración debe ser un objeto JSON.");
  });
});
