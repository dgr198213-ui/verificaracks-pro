import { useSuspenseQuery } from "@tanstack/react-query";
import { Download, Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { recordText, relationLabel, type CatalogRecord } from "../lib/domain";
import { downloadBlob, downloadCsv, formatNumber } from "../lib/export";
import { buildFreecadMacro, parseGeometry, type GeometryDraft } from "../lib/freecad-export";
import {
  compareWithDeclared,
  selectVerifiedKgLoads,
  summarizeLoads,
  type DraftRow,
  type Outcome,
  type Placement,
} from "../lib/planned-load";
import { catalogQueryOptions } from "../lib/queries";
import { EmptyState, Notice, PageHeader } from "./ui-kit";

let nextId = 1;
const newRow = (): DraftRow => ({
  id: `fila-${nextId++}`,
  module: "M-01",
  level: "1",
  placement: "elevado",
  pallets: "",
  grossKgPerPallet: "",
});

function outcomeLabel(outcome: Outcome): string {
  if (outcome.kind === "pendiente_condiciones") return "Pendiente de confirmar condiciones";
  const percent = `${formatNumber(outcome.percent)} % de lo declarado`;
  return outcome.kind === "no_supera"
    ? `El peso previsto no supera el valor declarado (${percent})`
    : `El peso previsto supera el valor declarado (${percent})`;
}

export function PlannedLoads() {
  const { data: snapshot } = useSuspenseQuery(catalogQueryOptions());
  const [rows, setRows] = useState<DraftRow[]>(() => [newRow()]);
  const [declaredId, setDeclaredId] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [geometryDraft, setGeometryDraft] = useState<GeometryDraft>({
    spanMm: "",
    depthMm: "",
    heightMm: "",
    levels: "",
    firstBeamMm: "",
    pitchMm: "",
  });

  const plan = useMemo(() => summarizeLoads(rows), [rows]);
  const declaredOptions = useMemo(
    () => selectVerifiedKgLoads(snapshot.load_tables),
    [snapshot.load_tables],
  );
  const declared = declaredOptions.find((item) => item.id === declaredId);
  const comparisons = declared ? compareWithDeclared(plan, declared, confirmed) : [];

  function update(id: string, patch: Partial<DraftRow>) {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  const geometryResult = useMemo(() => parseGeometry(geometryDraft), [geometryDraft]);
  const geometryTouched = Object.values(geometryDraft).some((value) => value.trim() !== "");

  function exportFreecad() {
    if (!geometryResult.geometry) return;
    const macro = buildFreecadMacro({ geometry: geometryResult.geometry, plan });
    downloadBlob(
      new Blob([macro], { type: "text/x-python;charset=utf-8" }),
      "verificaracks-modulo.FCMacro",
    );
  }

  function exportCsv() {
    const records: CatalogRecord[] = plan.modules.flatMap((item) =>
      item.levels.map((level, index) => ({
        id: `${item.module}-${index}`,
        modulo: item.module,
        nivel: level.level,
        ubicacion: level.placement,
        palés: level.pallets,
        peso_previsto_kg: level.plannedKg,
        tipo: "peso previsto (no es capacidad admisible)",
      })),
    );
    downloadCsv(records, "verificaracks-peso-previsto.csv");
  }

  return (
    <div>
      <PageHeader
        eyebrow="Planificación"
        title="Peso previsto por nivel y módulo"
        description="Balance de la mercancía que se prevé almacenar. Es una suma de pesos, no una verificación estructural."
        actions={
          plan.modules.length > 0 ? (
            <button className="button-secondary" onClick={exportCsv}>
              <Download className="size-4" />
              Exportar CSV
            </button>
          ) : undefined
        }
      />

      <Notice title="Peso previsto no es capacidad admisible" tone="warning">
        Sumar palés dice cuánto se piensa almacenar, no cuánto soporta el sistema con seguridad. La
        capacidad solo puede salir de una carga declarada y verificada para la configuración
        instalada, con revisión de una persona competente. Esta pantalla nunca decide que algo
        «cumple».
      </Notice>

      <section className="panel mt-5 overflow-x-auto">
        <div className="p-5 pb-3">
          <p className="eyebrow">Posiciones</p>
          <h2 className="mt-1 text-base font-semibold">Datos de entrada</h2>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Módulo</th>
              <th>Nivel</th>
              <th>Ubicación</th>
              <th>Palés</th>
              <th>Peso bruto por palé (kg)</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <input
                    className="input-field h-9 w-28"
                    aria-label="Módulo"
                    value={row.module}
                    onChange={(event) => update(row.id, { module: event.target.value })}
                  />
                </td>
                <td>
                  <input
                    className="input-field h-9 w-24"
                    aria-label="Nivel"
                    value={row.level}
                    placeholder={row.placement === "suelo" ? "Suelo" : "1"}
                    onChange={(event) => update(row.id, { level: event.target.value })}
                  />
                </td>
                <td>
                  <select
                    className="input-field h-9"
                    aria-label="Ubicación"
                    value={row.placement}
                    onChange={(event) =>
                      update(row.id, { placement: event.target.value as Placement })
                    }
                  >
                    <option value="elevado">Sobre largueros</option>
                    <option value="suelo">En el suelo</option>
                  </select>
                </td>
                <td>
                  <input
                    className="input-field h-9 w-20"
                    aria-label="Palés"
                    inputMode="numeric"
                    value={row.pallets}
                    onChange={(event) => update(row.id, { pallets: event.target.value })}
                  />
                </td>
                <td>
                  <input
                    className="input-field h-9 w-32"
                    aria-label="Peso bruto por palé en kilogramos"
                    inputMode="decimal"
                    value={row.grossKgPerPallet}
                    onChange={(event) => update(row.id, { grossKgPerPallet: event.target.value })}
                  />
                </td>
                <td>
                  <button
                    className="button-ghost"
                    aria-label="Quitar fila"
                    onClick={() =>
                      setRows((current) => current.filter((item) => item.id !== row.id))
                    }
                  >
                    <X className="size-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="p-4">
          <button
            className="button-secondary"
            onClick={() => setRows((current) => [...current, newRow()])}
          >
            <Plus className="size-4" />
            Añadir fila
          </button>
        </div>
      </section>

      {plan.issues.length > 0 ? (
        <div className="mt-5">
          <Notice title="Filas excluidas del cálculo" tone="danger">
            <ul className="list-disc space-y-1 pl-5">
              {plan.issues.map((issue) => (
                <li key={issue.rowId}>{issue.message}</li>
              ))}
            </ul>
          </Notice>
        </div>
      ) : null}

      {plan.modules.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            title="Sin datos todavía"
            description="Rellena palés y peso bruto (palé incluido) para ver el peso previsto."
          />
        </div>
      ) : (
        <section className="panel mt-5 overflow-x-auto">
          <div className="p-5 pb-3">
            <p className="eyebrow">Resultado</p>
            <h2 className="mt-1 text-base font-semibold">Peso previsto, no capacidad</h2>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Módulo</th>
                <th>Nivel</th>
                <th>Ubicación</th>
                <th>Palés</th>
                <th>Peso previsto</th>
              </tr>
            </thead>
            <tbody>
              {plan.modules.flatMap((item) => [
                ...item.levels.map((level) => (
                  <tr key={`${item.module}-${level.placement}-${level.level}`}>
                    <td>{item.module}</td>
                    <td>{level.level}</td>
                    <td>{level.placement === "suelo" ? "Suelo" : "Sobre largueros"}</td>
                    <td className="mono-value">{level.pallets}</td>
                    <td className="mono-value">{formatNumber(level.plannedKg, " kg")}</td>
                  </tr>
                )),
                <tr key={`${item.module}-total`} className="font-semibold">
                  <td>{item.module}</td>
                  <td colSpan={2}>
                    Total del módulo ({formatNumber(item.elevatedKg, " kg")} sobre largueros ·{" "}
                    {formatNumber(item.floorKg, " kg")} en suelo)
                  </td>
                  <td className="mono-value">{item.elevatedPallets + item.floorPallets}</td>
                  <td className="mono-value">{formatNumber(item.totalKg, " kg")}</td>
                </tr>,
              ])}
            </tbody>
          </table>
        </section>
      )}

      <section className="panel mt-5 p-5">
        <p className="eyebrow">Contraste opcional</p>
        <h2 className="mt-1 text-base font-semibold">
          Comparar con una carga declarada y verificada
        </h2>
        {declaredOptions.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No hay cargas verificadas en kg con alcance «por nivel» o «por módulo». Los datos de
            demostración, las estimadas y las pendientes no sirven. Sin una carga verificada no se
            emite ninguna conclusión.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            <select
              className="input-field h-9 max-w-xl"
              aria-label="Carga declarada verificada"
              value={declaredId}
              onChange={(event) => {
                setDeclaredId(event.target.value);
                setConfirmed(false);
              }}
            >
              <option value="">Sin comparar</option>
              {declaredOptions.map((item) => {
                const source = snapshot.load_tables.find((candidate) => candidate.id === item.id);
                return (
                  <option key={item.id} value={item.id}>
                    {formatNumber(item.valueKg, " kg")} · {item.scope} ·{" "}
                    {relationLabel(snapshot.manufacturers, recordText(source, "manufacturer_id"))}
                  </option>
                );
              })}
            </select>
            {declared ? (
              <div className="space-y-3">
                <div className="rounded-md border p-3 text-sm">
                  <p className="font-medium">Condiciones y configuración de la fuente</p>
                  <pre className="mono-value mt-2 whitespace-pre-wrap">
                    {JSON.stringify(
                      { configuración: declared.configuration, condiciones: declared.conditions },
                      null,
                      2,
                    )}
                  </pre>
                </div>
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(event) => setConfirmed(event.target.checked)}
                  />
                  <span>
                    Confirmo que la configuración instalada, la base de carga y las condiciones
                    coinciden con las de esta fuente.
                  </span>
                </label>
                <ul className="space-y-1 text-sm">
                  {comparisons.map((item) => (
                    <li key={`${item.module}-${item.level ?? "modulo"}`}>
                      <span className="font-medium">
                        {item.module}
                        {item.level ? ` · nivel ${item.level}` : ""}
                      </span>
                      : {formatNumber(item.plannedKg, " kg")} previstos frente a{" "}
                      {formatNumber(item.declaredKg, " kg")} declarados.{" "}
                      {outcomeLabel(item.outcome)}.
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground">
                  Comparación informativa solo con los niveles elevados. No sustituye la
                  verificación de una persona competente.
                </p>
              </div>
            ) : null}
          </div>
        )}
      </section>

      <section className="panel mt-5 p-5">
        <p className="eyebrow">FreeCAD</p>
        <h2 className="mt-1 text-base font-semibold">Exportar un esquema de ejes paramétrico</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Genera una macro que crea en FreeCAD las líneas de eje de un módulo (montantes y
          largueros), una hoja de parámetros enlazada a la geometría, la hoja del peso previsto y
          tres vistas de TechDraw. <strong>No incluye secciones ni espesores</strong>: no es un
          plano de fabricación ni una verificación estructural.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {(
            [
              ["spanMm", "Vano (mm)", "Distancia entre bastidores"],
              ["depthMm", "Fondo (mm)", "Entre montantes de un bastidor"],
              ["heightMm", "Altura del montante (mm)", ""],
              ["firstBeamMm", "Primer larguero (mm)", "Altura sobre el suelo"],
              ["pitchMm", "Paso vertical (mm)", "Entre largueros"],
              ["levels", "Niveles", "Número de niveles de largueros"],
            ] as const
          ).map(([key, label, hint]) => (
            <label key={key} className="text-sm">
              <span className="font-medium">{label}</span>
              <input
                className="input-field mt-1 h-9 w-full"
                inputMode="decimal"
                value={geometryDraft[key]}
                onChange={(event) =>
                  setGeometryDraft((current) => ({ ...current, [key]: event.target.value }))
                }
              />
              {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
            </label>
          ))}
        </div>
        {geometryTouched && geometryResult.issues.length > 0 ? (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-destructive">
            {geometryResult.issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        ) : null}
        <div className="mt-4">
          <button
            className="button-secondary"
            disabled={!geometryResult.geometry}
            onClick={exportFreecad}
          >
            <Download className="size-4" />
            Descargar macro de FreeCAD
          </button>
        </div>
      </section>

      <details className="panel mt-5 p-5">
        <summary className="cursor-pointer text-sm font-semibold">Glosario</summary>
        <dl className="mt-3 space-y-2 text-sm">
          <div>
            <dt className="font-medium">Posición</dt>
            <dd className="text-muted-foreground">Lugar destinado a una unidad de carga.</dd>
          </div>
          <div>
            <dt className="font-medium">Nivel de carga</dt>
            <dd className="text-muted-foreground">
              Conjunto de posiciones a una misma altura dentro de un módulo.
            </dd>
          </div>
          <div>
            <dt className="font-medium">Módulo o vano</dt>
            <dd className="text-muted-foreground">Espacio entre dos bastidores consecutivos.</dd>
          </div>
          <div>
            <dt className="font-medium">Carga almacenada</dt>
            <dd className="text-muted-foreground">
              Peso de la mercancía más palé, contenedor y otros elementos que descansan sobre el
              sistema.
            </dd>
          </div>
          <div>
            <dt className="font-medium">Capacidad admisible</dt>
            <dd className="text-muted-foreground">
              Límite definido para una configuración concreta por el fabricante o mediante
              ingeniería.
            </dd>
          </div>
        </dl>
      </details>
    </div>
  );
}
