import { describe, expect, it } from "vitest";
import { previewSheet, type XlsxSheet } from "./xlsx-import";

describe("previewSheet", () => {
  it("detects headers, skips empty rows and returns a bounded sample", () => {
    const sheet: XlsxSheet = {
      name: "FABRICANTES",
      rows: [
        [null, null],
        ["Código", "Nombre", "País"],
        ["MAN-001", "Fabricante A", "España"],
        ["MAN-002", "Fabricante B", "Portugal"],
        ["MAN-003", "Fabricante C", "Francia"],
      ],
    };

    expect(previewSheet(sheet, 2)).toEqual({
      headers: ["Código", "Nombre", "País"],
      rows: [
        ["MAN-001", "Fabricante A", "España"],
        ["MAN-002", "Fabricante B", "Portugal"],
      ],
      totalRows: 3,
      headerRow: 2,
    });
  });

  it("does not invent headers for an empty sheet", () => {
    expect(previewSheet({ name: "VACÍA", rows: [[null], [""]] })).toEqual({
      headers: [],
      rows: [],
      totalRows: 0,
      headerRow: 0,
    });
  });

  it("preserves numeric and boolean cell values in preview rows", () => {
    const sheet: XlsxSheet = {
      name: "DATOS",
      rows: [
        ["Parámetro", "Valor", "Activo"],
        ["beam.length", 2700, true],
      ],
    };

    expect(previewSheet(sheet).rows[0]).toEqual(["beam.length", 2700, true]);
  });
});
