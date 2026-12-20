# -*- coding: utf-8 -*-
"""Verifica una macro generada por VerificaRacks ejecutándola en FreeCAD sin interfaz.

Uso (Linux/macOS, con FreeCAD 1.x instalado):

    VERIFICARACKS_MACRO=verificaracks-modulo.FCMacro freecadcmd scripts/verify-freecad-macro.py

Comprueba que la macro se ejecuta, que hay 4 montantes y 2 largueros por nivel, que la geometría
responde a los parámetros de la hoja y que el documento se puede guardar. El resultado se escribe
en verify-freecad-macro.out (la salida de freecadcmd es poco legible).
"""
import os
import tempfile
import traceback

OUT = os.environ.get("VERIFICARACKS_OUT", "verify-freecad-macro.out")
MACRO = os.environ.get("VERIFICARACKS_MACRO", "verificaracks-modulo.FCMacro")
log = open(OUT, "w", encoding="utf-8")


def say(*parts):
    log.write(" ".join(str(part) for part in parts) + "\n")
    log.flush()


def check(condition, message):
    if not condition:
        raise AssertionError(message)
    say("OK:", message)


try:
    import FreeCAD as App

    with open(MACRO, encoding="utf-8") as handle:
        exec(compile(handle.read(), MACRO, "exec"), {"__name__": "macro"})
    doc = App.ActiveDocument
    params = doc.getObjectsByLabel("Parametros")[0]
    levels = int(float(params.get(params.getCellFromAlias("levels"))))
    uprights = [o for o in doc.Objects if o.Name.startswith("Montante_")]
    beams = [o for o in doc.Objects if o.Name.startswith("Larguero_")]
    check(len(uprights) == 4, "hay 4 montantes")
    check(len(beams) == 2 * levels, "hay 2 largueros por nivel (%d niveles)" % levels)

    span_cell = params.getCellFromAlias("span_mm")
    new_span = round(params.get(span_cell).Value) + 500
    params.set(span_cell, "%d mm" % new_span)
    doc.recompute()
    check(
        {round(b.X2.Value) for b in beams} == {new_span},
        "los largueros siguen el parámetro span_mm (%d mm)" % new_span,
    )

    target = os.path.join(tempfile.gettempdir(), "verificaracks-verificacion.FCStd")
    doc.saveAs(target)
    check(os.path.getsize(target) > 0, "el documento se guarda")
    say("RESULTADO: OK")
except Exception:
    say("ERROR:", traceback.format_exc())
    raise
