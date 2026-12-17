import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "../lib/export";

 describe("importación y exportación CSV", () => {
  it("conserva punto y coma, comillas y saltos de línea dentro de celdas", () => {
    const rows = [{ id: "1", reference: "A;\"B\"", notes: "línea 1\nlínea 2" }];
    const parsed = parseCsv(toCsv(rows));

    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.["reference"]).toBe("A;\"B\"");
    expect(parsed[0]?.["notes"]).toBe("línea 1\nlínea 2");
  });
});