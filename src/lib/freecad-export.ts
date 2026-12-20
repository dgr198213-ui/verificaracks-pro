import type { LoadPlan } from "./planned-load";

/**
 * Exportación a FreeCAD: una macro de Python que crea un ESQUEMA DE EJES paramétrico de un módulo
 * (líneas de eje de montantes y largueros) y una hoja con el peso previsto.
 *
 * No modela secciones ni espesores: la aplicación no dispone de geometría de perfiles verificada y
 * no se inventa. El resultado no es un plano de fabricación ni una verificación estructural.
 */
export interface ModuleGeometry {
  spanMm: number;
  depthMm: number;
  heightMm: number;
  levels: number;
  firstBeamMm: number;
  pitchMm: number;
}

export interface GeometryDraft {
  spanMm: string;
  depthMm: string;
  heightMm: string;
  levels: string;
  firstBeamMm: string;
  pitchMm: string;
}

export interface GeometryResult {
  geometry: ModuleGeometry | null;
  issues: string[];
}

function positive(raw: string): number | null {
  const normalized = raw.trim().replace(",", ".");
  if (normalized === "") return null;
  const value = Number(normalized);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function parseGeometry(draft: GeometryDraft): GeometryResult {
  const issues: string[] = [];
  const read = (raw: string, label: string) => {
    const value = positive(raw);
    if (value === null) issues.push(`${label} debe ser un número mayor que cero.`);
    return value;
  };
  const spanMm = read(draft.spanMm, "El vano");
  const depthMm = read(draft.depthMm, "El fondo");
  const heightMm = read(draft.heightMm, "La altura del montante");
  const firstBeamMm = read(draft.firstBeamMm, "La altura del primer larguero");
  const pitchMm = read(draft.pitchMm, "El paso vertical");
  const levels = read(draft.levels, "El número de niveles");

  if (levels !== null && !Number.isInteger(levels))
    issues.push("El número de niveles debe ser un entero.");
  if (levels !== null && Number.isInteger(levels) && levels > 40)
    issues.push("El número de niveles no puede superar 40.");

  if (
    issues.length === 0 &&
    spanMm !== null &&
    depthMm !== null &&
    heightMm !== null &&
    firstBeamMm !== null &&
    pitchMm !== null &&
    levels !== null
  ) {
    const topBeam = firstBeamMm + (levels - 1) * pitchMm;
    if (topBeam >= heightMm) {
      issues.push(
        `El último larguero queda a ${topBeam} mm, por encima o a la altura del montante (${heightMm} mm).`,
      );
    } else {
      return { geometry: { spanMm, depthMm, heightMm, levels, firstBeamMm, pitchMm }, issues };
    }
  }
  return { geometry: null, issues };
}

const PYTHON_TEMPLATE = String.raw`# -*- coding: utf-8 -*-
# Macro generada por VerificaRacks Pro.
# ESQUEMA DE EJES: solo lineas de eje de montantes y largueros, sin secciones ni espesores.
# No es un plano de fabricacion ni una verificacion estructural.
import json

import FreeCAD as App

DATA = json.loads(__DATA__)
GEO = DATA["geometry"]
PARAMS = "Parametros"

doc = App.newDocument("VerificaRacks_Modulo")
doc.Comment = "Esquema de ejes generado por VerificaRacks Pro. Sin secciones. No apto para fabricacion."


def text(value):
    # El apostrofo inicial hace que FreeCAD trate el contenido como texto y no como una formula.
    return "'" + str(value)


def number(value):
    return ("%.6f" % value).rstrip("0").rstrip(".")


def ref(alias):
    return "<<%s>>.%s" % (PARAMS, alias)


# ---- Hoja de parametros -------------------------------------------------------------------
params = doc.addObject("Spreadsheet::Sheet", PARAMS)
params.Label = PARAMS
params.set("A1", text("ESQUEMA DE EJES: sin secciones, no apto para fabricacion ni verificacion"))
params.set("A2", text("Parametro"))
params.set("B2", text("Valor"))
params.set("C2", text("Descripcion"))
PARAM_ROWS = [
    ("span_mm", GEO["spanMm"], " mm", "Vano: distancia entre bastidores"),
    ("depth_mm", GEO["depthMm"], " mm", "Fondo: distancia entre montantes de un bastidor"),
    ("height_mm", GEO["heightMm"], " mm", "Altura del montante"),
    ("first_beam_mm", GEO["firstBeamMm"], " mm", "Altura del primer larguero"),
    ("pitch_mm", GEO["pitchMm"], " mm", "Paso vertical entre largueros"),
    ("levels", GEO["levels"], "", "Niveles de largueros (fijo al generar la macro)"),
]
row = 3
for alias, value, unit, description in PARAM_ROWS:
    params.set("A%d" % row, text(alias))
    params.set("B%d" % row, number(value) + unit)
    params.setAlias("B%d" % row, alias)
    params.set("C%d" % row, text(description))
    row += 1

# ---- Esquema de ejes ----------------------------------------------------------------------
group = doc.addObject("App::DocumentObjectGroup", "Esquema_de_ejes")
group.Label = "Esquema de ejes"


def bind(obj, prop, expr):
    if expr is None:
        setattr(obj, prop, 0)
    else:
        obj.setExpression(prop, expr)


axis_lines = []


def add_line(name, label, x1, y1, z1, x2, y2, z2):
    obj = doc.addObject("Part::Line", name)
    obj.Label = label
    for prop, expr in (("X1", x1), ("Y1", y1), ("Z1", z1), ("X2", x2), ("Y2", y2), ("Z2", z2)):
        bind(obj, prop, expr)
    group.addObject(obj)
    axis_lines.append(obj)
    return obj


span = ref("span_mm")
depth = ref("depth_mm")
height = ref("height_mm")
index = 1
for x in (None, span):
    for y in (None, depth):
        add_line("Montante_%d" % index, "Montante %d" % index, x, y, None, x, y, height)
        index += 1

for level in range(1, int(GEO["levels"]) + 1):
    z = "%s + %d * %s" % (ref("first_beam_mm"), level - 1, ref("pitch_mm"))
    for side, y in (("frontal", None), ("trasero", depth)):
        add_line(
            "Larguero_N%d_%s" % (level, side),
            "Larguero nivel %d (%s)" % (level, side),
            None, y, z, span, y, z,
        )

# ---- Hoja de peso previsto ----------------------------------------------------------------
loads = doc.addObject("Spreadsheet::Sheet", "Cargas_previstas")
loads.Label = "Cargas_previstas"
loads.set("A1", text("PESO PREVISTO: es una suma de pesos, NO una capacidad admisible"))
for column, header in zip("ABCDE", ("Modulo", "Nivel", "Ubicacion", "Pales", "Peso previsto (kg)")):
    loads.set("%s3" % column, text(header))
r = 4
for item in DATA["loads"]:
    loads.set("A%d" % r, text(item["module"]))
    loads.set("B%d" % r, text(item["level"]))
    loads.set("C%d" % r, text(item["placement"]))
    loads.set("D%d" % r, number(item["pallets"]))
    loads.set("E%d" % r, number(item["plannedKg"]))
    r += 1
if r > 4:
    loads.set("D%d" % r, text("Total"))
    loads.set("E%d" % r, "=sum(E4:E%d)" % (r - 1))

doc.recompute()

# ---- Planos de TechDraw (opcional: si no esta disponible, queda el modelo) -----------------------
try:
    import TechDraw  # noqa: F401

    template_path = App.getResourceDir() + "Mod/TechDraw/Templates/A3_Landscape_blank.svg"
    page = doc.addObject("TechDraw::DrawPage", "Planos")
    page.Label = "Planos"
    template = doc.addObject("TechDraw::DrawSVGTemplate", "Plantilla")
    template.Template = template_path
    page.Template = template
    biggest = max(GEO["heightMm"], GEO["spanMm"] + GEO["depthMm"])
    scale = 200.0
    for candidate in (1, 2, 5, 10, 20, 25, 50, 100, 200):
        if biggest / candidate <= 230:
            scale = float(candidate)
            break
    for name, label, direction, px, py in (
        ("Alzado_frontal", "Alzado frontal", (0, -1, 0), 130, 160),
        ("Alzado_lateral", "Alzado lateral", (1, 0, 0), 330, 160),
        ("Planta", "Planta", (0, 0, 1), 130, 60),
    ):
        view = doc.addObject("TechDraw::DrawViewPart", name)
        view.Label = label
        page.addView(view)
        view.Source = list(axis_lines)
        view.Direction = App.Vector(*direction)
        view.ScaleType = "Custom"
        view.Scale = 1.0 / scale
        view.X = px
        view.Y = py
    doc.recompute()
except Exception as error:  # noqa: BLE001
    App.Console.PrintWarning("VerificaRacks: no se generaron los planos de TechDraw (%s)\n" % error)

try:
    import FreeCADGui as Gui

    Gui.ActiveDocument.ActiveView.viewIsometric()
    Gui.SendMsgToActiveView("ViewFit")
except Exception:  # noqa: BLE001
    pass

App.Console.PrintMessage("VerificaRacks: esquema de ejes creado. Guarda el documento con Archivo > Guardar.\n")
`;

export interface FreecadMacroInput {
  geometry: ModuleGeometry;
  plan: LoadPlan;
}

/**
 * Genera la macro. Todos los datos de usuario viajan en un único literal JSON doblemente codificado, de modo
 * que ningún texto escrito por el usuario puede convertirse en código Python.
 */
export function buildFreecadMacro({ geometry, plan }: FreecadMacroInput): string {
  const data = {
    geometry,
    loads: plan.modules.flatMap((item) =>
      item.levels.map((level) => ({
        module: item.module,
        level: level.level,
        placement: level.placement === "suelo" ? "suelo" : "sobre largueros",
        pallets: level.pallets,
        plannedKg: level.plannedKg,
      })),
    ),
  };
  const literal = JSON.stringify(JSON.stringify(data))
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  return PYTHON_TEMPLATE.replace("__DATA__", () => literal);
}
