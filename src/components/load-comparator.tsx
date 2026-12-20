import { useSuspenseQuery } from "@tanstack/react-query";
import { Download, GitCompareArrows, Plus, X } from "lucide-react";
import { catalogQueryOptions } from "../lib/queries";
import { recordBoolean, recordText, relationLabel, type CatalogRecord } from "../lib/domain";
import { downloadCsv, formatNumber } from "../lib/export";
import { haveSameLoadBasis, isCurrentRevision, loadBasis } from "../lib/load-comparison";
import { DemoBadge, EmptyState, Notice, PageHeader, StatusBadge } from "./ui-kit";

export function LoadComparator({
  ids,
  onChange,
}: {
  ids: string[];
  onChange: (ids: string[]) => void;
}) {
  const { data: snapshot } = useSuspenseQuery(catalogQueryOptions());
  const currentRows = snapshot.load_tables.filter((row) =>
    isCurrentRevision(row, snapshot.load_tables),
  );
  const requested = ids
    .map((id) => currentRows.find((row) => row.id === id))
    .filter((row): row is CatalogRecord => Boolean(row));
  const first = requested[0];
  const selected = first ? requested.filter((row) => haveSameLoadBasis(first, row)) : [];
  const basis = selected[0] ? loadBasis(selected[0]) : null;

  function add(id: string) {
    if (!id || selected.some((row) => row.id === id) || selected.length >= 4) return;
    const row = currentRows.find((candidate) => candidate.id === id);
    if (!row || (selected[0] && !haveSameLoadBasis(selected[0], row))) return;
    onChange([...selected.map((item) => item.id), id]);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Capacidades declaradas / comparación controlada"
        title="Comparador de cargas"
        description="Contrasta hasta cuatro registros vigentes sin ordenarlos ni convertir sus valores. Solo se admiten unidades, alcances, configuraciones y condiciones equivalentes."
        actions={
          selected.length > 0 ? (
            <button
              className="button-secondary"
              onClick={() => downloadCsv(selected, "verificaracks-comparacion.csv")}
            >
              <Download className="size-4" />
              Exportar comparación
            </button>
          ) : undefined
        }
      />
      <Notice title="No es un ranking de productos">
        Los valores son declaraciones documentales, no resultados de un cálculo independiente.
        Revisa la evidencia y la revisión de cada registro antes de utilizarlos.
      </Notice>

      <section className="panel mt-5 p-5">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div>
            <label htmlFor="comparison-record" className="field-label">
              Añadir registro comparable
            </label>
            <select
              id="comparison-record"
              className="input-field"
              value=""
              onChange={(event) => add(event.target.value)}
              disabled={selected.length >= 4 || currentRows.length === 0}
            >
              <option value="">
                {selected.length >= 4
                  ? "Máximo de cuatro registros alcanzado"
                  : "Selecciona una carga declarada…"}
              </option>
              {currentRows.map((row) => {
                const incompatible = Boolean(selected[0] && !haveSameLoadBasis(selected[0], row));
                const alreadySelected = selected.some((item) => item.id === row.id);
                const label = `${relationLabel(snapshot.manufacturers, recordText(row, "manufacturer_id"))} · ${formatNumber(Number(row["declared_value"]))} ${recordText(row, "capacity_unit")} · ${recordText(row, "scope")}`;
                return (
                  <option key={row.id} value={row.id} disabled={incompatible || alreadySelected}>
                    {label}
                    {incompatible
                      ? " · base no equivalente"
                      : alreadySelected
                        ? " · seleccionado"
                        : ""}
                  </option>
                );
              })}
            </select>
            <p className="field-help">
              Las opciones con otra base de comparación se desactivan al elegir el primer registro.
            </p>
          </div>
          {selected.length > 0 ? (
            <button className="button-ghost" onClick={() => onChange([])}>
              <X className="size-4" />
              Limpiar selección
            </button>
          ) : null}
        </div>
      </section>

      {selected.length === 0 ? (
        <div className="panel mt-5">
          <EmptyState
            title="Selecciona el primer registro"
            description={
              currentRows.length === 0
                ? "No hay cargas declaradas vigentes. Añade una en Tablas de cargas con su fuente y condiciones."
                : "El primer registro fija la unidad, el alcance, la configuración y las condiciones de la comparación."
            }
          />
        </div>
      ) : (
        <>
          <section className="panel mt-5 overflow-hidden">
            <header className="border-b bg-surface-subtle/60 px-5 py-3">
              <h2 className="text-sm font-semibold">Base común de comparación</h2>
            </header>
            <dl className="grid gap-4 p-5 text-xs md:grid-cols-2">
              <div>
                <dt className="font-semibold">Unidad</dt>
                <dd className="mono-value mt-1">{basis?.unit}</dd>
              </div>
              <div>
                <dt className="font-semibold">Alcance</dt>
                <dd className="mt-1">{basis?.scope}</dd>
              </div>
              <div className="md:col-span-2">
                <dt className="font-semibold">Configuración</dt>
                <dd className="mt-1 overflow-x-auto font-mono text-[11px] break-all text-muted-foreground">
                  {basis?.configuration}
                </dd>
              </div>
              <div className="md:col-span-2">
                <dt className="font-semibold">Condiciones</dt>
                <dd className="mt-1 overflow-x-auto font-mono text-[11px] break-all text-muted-foreground">
                  {basis?.conditions}
                </dd>
              </div>
            </dl>
          </section>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {selected.map((row) => {
              const document = snapshot.technical_documents.find(
                (item) => item.id === recordText(row, "document_id"),
              );
              const source = snapshot.evidence_sources.find(
                (item) => item.id === recordText(row, "source_id"),
              );
              return (
                <article key={row.id} className="panel relative p-5">
                  <button
                    className="icon-button absolute top-3 right-3"
                    onClick={() =>
                      onChange(selected.filter((item) => item.id !== row.id).map((item) => item.id))
                    }
                    aria-label={`Quitar ${relationLabel(snapshot.manufacturers, recordText(row, "manufacturer_id"))}`}
                  >
                    <X className="size-4" />
                  </button>
                  <div className="pr-8">
                    <p className="eyebrow">
                      {relationLabel(snapshot.manufacturers, recordText(row, "manufacturer_id"))}
                    </p>
                    <h2 className="mt-2 text-base font-semibold">
                      {relationLabel(snapshot.manufacturer_systems, recordText(row, "system_id"))}
                    </h2>
                  </div>
                  <p className="mt-5 font-mono text-3xl font-semibold">
                    {formatNumber(Number(row["declared_value"]))}{" "}
                    <span className="text-sm font-normal text-muted-foreground">
                      {recordText(row, "capacity_unit")}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Capacidad declarada · {recordText(row, "scope")}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <StatusBadge status={recordText(row, "verification_status")} />
                    {recordBoolean(row, "is_demo") ? <DemoBadge /> : null}
                  </div>
                  <dl className="mt-5 space-y-3 border-t pt-4 text-xs">
                    <div>
                      <dt className="font-semibold">Documento</dt>
                      <dd className="mt-1 leading-5 text-muted-foreground">
                        {recordText(document, "title") || "No vinculado"}
                      </dd>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <dt className="font-semibold">Revisión / página</dt>
                        <dd className="mono-value mt-1">
                          {recordText(row, "revision")} / {recordText(row, "page") || "—"}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold">Fecha de fuente</dt>
                        <dd className="mt-1">{recordText(row, "source_date") || "—"}</dd>
                      </div>
                    </div>
                    <div>
                      <dt className="font-semibold">Evidencia</dt>
                      <dd className="mt-1 leading-5 text-muted-foreground">
                        {recordText(source, "reference") || "No vinculada"}
                      </dd>
                    </div>
                  </dl>
                </article>
              );
            })}
          </div>
          {selected.length === 1 ? (
            <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
              <Plus className="size-4" />
              Añade otro registro con la misma base para contrastarlo.
            </div>
          ) : (
            <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
              <GitCompareArrows className="size-4" />
              {selected.length} registros en la misma base; no se calcula ningún ganador.
            </p>
          )}
        </>
      )}
    </div>
  );
}
