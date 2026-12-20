import { describe, expect, it } from "vitest";
import { validateConflict } from "../lib/conflict-rules";
import { CONFLICT_STATUS_VALUES, ENTITY_CONFIG } from "../lib/domain";

const base = {
  subject: "Tolerancia de verticalidad, clase 300A",
  source_a_id: "fuente-a",
  value_a: "H/500",
  source_b_id: "fuente-b",
  value_b: "H/400",
  conflict_status: "abierta",
};

describe("reglas de una contradicción entre fuentes", () => {
  it("acepta una contradicción abierta con dos fuentes y dos valores distintos", () => {
    expect(validateConflict(base)).toBeNull();
  });

  it("exige que las dos fuentes sean distintas", () => {
    expect(validateConflict({ ...base, source_b_id: "fuente-a" })).toMatch(/fuentes/);
  });

  it("no admite valores iguales, aunque cambien mayúsculas o espacios", () => {
    expect(validateConflict({ ...base, value_b: "  h/500 " })).toMatch(/coinciden/);
  });

  it("para darla por resuelta exige resolución, responsable y fecha", () => {
    expect(validateConflict({ ...base, conflict_status: "resuelta" })).toMatch(/resuelta/);
    expect(
      validateConflict({
        ...base,
        conflict_status: "resuelta",
        resolution: "Prevalece la norma original, p. 12.",
        resolved_by: "Dani",
        resolved_at: "2026-12-19",
      }),
    ).toBeNull();
  });

  it("el formulario enlaza dos evidencias y ofrece todos los estados", () => {
    const fields = ENTITY_CONFIG.data_conflicts.fields;
    const relations = fields.filter((field) => field.kind === "relation");
    expect(relations.map((field) => field.relation)).toEqual([
      "evidence_sources",
      "evidence_sources",
    ]);
    expect(fields.find((field) => field.key === "conflict_status")?.options).toEqual([
      ...CONFLICT_STATUS_VALUES,
    ]);
  });
});
