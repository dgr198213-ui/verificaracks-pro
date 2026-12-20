import { describe, expect, it } from "vitest";
import { buildFreecadMacro, parseGeometry, type GeometryDraft } from "../lib/freecad-export";
import { summarizeLoads, type DraftRow } from "../lib/planned-load";

const draft: GeometryDraft = {
  spanMm: "2700",
  depthMm: "1100",
  heightMm: "6000",
  levels: "3",
  firstBeamMm: "200",
  pitchMm: "1800",
};

function geometryOf(partial: Partial<GeometryDraft> = {}) {
  const result = parseGeometry({ ...draft, ...partial });
  if (!result.geometry) throw new Error(result.issues.join("; "));
  return result.geometry;
}

function row(partial: Partial<DraftRow> & { id: string }): DraftRow {
  return {
    module: "M-01",
    level: "1",
    placement: "elevado",
    pallets: "2",
    grossKgPerPallet: "600",
    ...partial,
  };
}

/** Recupera los datos del literal JSON doblemente codificado de la macro. */
function embeddedData(macro: string): { geometry: unknown; loads: Record<string, unknown>[] } {
  const line = macro.split("\n").find((item) => item.startsWith("DATA = json.loads("));
  if (!line) throw new Error("No se encontró el literal de datos");
  const literal = line.slice("DATA = json.loads(".length, -1);
  return JSON.parse(JSON.parse(literal) as string);
}

describe("geometría del módulo", () => {
  it("acepta valores válidos y coma decimal", () => {
    expect(parseGeometry({ ...draft, spanMm: "2700,5" }).geometry?.spanMm).toBe(2700.5);
  });

  it("rechaza campos vacíos, negativos, no numéricos y niveles no enteros", () => {
    const result = parseGeometry({
      ...draft,
      spanMm: "",
      depthMm: "-1",
      heightMm: "abc",
      levels: "2,5",
    });
    expect(result.geometry).toBeNull();
    expect(result.issues.length).toBe(4);
  });

  it("rechaza un último larguero que queda a la altura del montante o por encima", () => {
    const result = parseGeometry({ ...draft, heightMm: "3800" });
    expect(result.geometry).toBeNull();
    expect(result.issues.join(" ")).toMatch(/último larguero/);
  });

  it("limita el número de niveles", () => {
    expect(parseGeometry({ ...draft, levels: "41", heightMm: "999999" }).geometry).toBeNull();
  });
});

describe("macro de FreeCAD", () => {
  const plan = summarizeLoads([
    row({ id: "1", level: "1" }),
    row({ id: "2", level: "2" }),
    row({ id: "s", placement: "suelo", level: "", pallets: "1", grossKgPerPallet: "800" }),
  ]);

  it("es determinista y no contiene marcadores sin sustituir", () => {
    const first = buildFreecadMacro({ geometry: geometryOf(), plan });
    expect(buildFreecadMacro({ geometry: geometryOf(), plan })).toBe(first);
    expect(first).not.toContain("__DATA__");
  });

  it("declara que es un esquema de ejes sin secciones", () => {
    const macro = buildFreecadMacro({ geometry: geometryOf(), plan });
    expect(macro).toMatch(/ESQUEMA DE EJES/);
    expect(macro).toMatch(/no es un plano de fabricacion ni una verificacion estructural/i);
    expect(macro).toMatch(/NO una capacidad admisible/);
  });

  it("incorpora la geometría y las cargas tal cual", () => {
    const data = embeddedData(buildFreecadMacro({ geometry: geometryOf(), plan }));
    expect(data.geometry).toEqual(geometryOf());
    expect(data.loads.map((item) => item["plannedKg"])).toEqual([1200, 1200, 800]);
    expect(data.loads[2]?.["placement"]).toBe("suelo");
  });

  it("los textos del usuario nunca se convierten en código Python", () => {
    const hostile = `'''); import os; os.system("touch /tmp/pwned"); ('''`;
    const tricky = summarizeLoads([
      row({ id: "a", module: hostile }),
      row({ id: "b", module: "$& $1 $'", level: '"x" \\ y\nz\u2028w' }),
    ]);
    const macro = buildFreecadMacro({ geometry: geometryOf(), plan: tricky });
    const outsideLiteral = macro
      .split("\n")
      .filter((line) => !line.startsWith("DATA = json.loads("))
      .join("\n");
    expect(outsideLiteral).not.toContain("os.system");
    expect(outsideLiteral).not.toContain("/tmp/pwned");
    const data = embeddedData(macro);
    expect(data.loads.map((item) => item["module"])).toEqual([hostile, "$& $1 $'"]);
    expect(data.loads[1]?.["level"]).toBe('"x" \\ y\nz\u2028w');
    expect(macro.split("\n").filter((line) => line.startsWith("DATA = json.loads(")).length).toBe(
      1,
    );
  });

  it("no usa la línea de separación Unicode dentro del literal", () => {
    const macro = buildFreecadMacro({
      geometry: geometryOf(),
      plan: summarizeLoads([row({ id: "a", module: "a\u2028b\u2029c" })]),
    });
    expect(macro).not.toMatch(/[\u2028\u2029]/);
  });
});
