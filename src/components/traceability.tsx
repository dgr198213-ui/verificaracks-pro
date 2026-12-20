import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Download, FileClock, History, Search, Sigma } from "lucide-react";
import { catalogQueryOptions } from "../lib/queries";
import { recordObject, recordText, type CatalogRecord } from "../lib/domain";
import { canonicalJson, downloadJson, formatDate } from "../lib/export";
import { EmptyState, PageHeader, StatusBadge } from "./ui-kit";

function objectValue(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function auditDescription(entry: CatalogRecord): string {
  const details = recordObject(entry, "details");
  const previous = objectValue(details["old"]);
  const next = objectValue(details["new"]);
  const changed = [...new Set([...Object.keys(previous), ...Object.keys(next)])].filter(
    (key) => canonicalJson(previous[key]) !== canonicalJson(next[key]),
  );
  const fields =
    changed.length > 0
      ? ` · Campos: ${changed.slice(0, 6).join(", ")}${changed.length > 6 ? "…" : ""}`
      : "";
  return `Registro ${recordText(entry, "entity_id") || "sin identificador"}${fields}`;
}

interface TraceEvent {
  id: string;
  kind: "cálculo" | "auditoría";
  date: string;
  title: string;
  description: string;
  actor: string;
  status?: string;
  runId?: string;
}

export function Traceability({
  query,
  onQuery,
}: {
  query: string;
  onQuery: (query: string) => void;
}) {
  const { data: snapshot } = useSuspenseQuery(catalogQueryOptions());
  const events: TraceEvent[] = [
    ...snapshot.calculation_runs.map((run): TraceEvent => {
      const configuration = snapshot.configurations.find(
        (item) => item.id === recordText(run, "configuration_id"),
      );
      return {
        id: `run-${run.id}`,
        kind: "cálculo",
        date: recordText(run, "created_at"),
        title: recordText(configuration, "name") || "Ejecución APR",
        description: `${recordText(run, "engine")} · versión ${recordText(run, "engine_version")} · ID ${run.id}`,
        actor: recordText(run, "run_by"),
        status: recordText(run, "overall_status"),
        runId: run.id,
      };
    }),
    ...snapshot.audit_log.map((entry): TraceEvent => ({
      id: `audit-${entry.id}`,
      kind: "auditoría",
      date: recordText(entry, "created_at"),
      title: `${recordText(entry, "action").replaceAll("_", " ")} · ${recordText(entry, "entity_table")}`,
      description: auditDescription(entry),
      actor: recordText(entry, "actor"),
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const normalized = query.trim().toLocaleLowerCase("es");
  const filtered = events.filter(
    (event) => !normalized || JSON.stringify(event).toLocaleLowerCase("es").includes(normalized),
  );
  const revisedLoads = snapshot.load_tables.filter((row) => recordText(row, "supersedes_id"));
  const revisedDocuments = snapshot.technical_documents.filter((row) =>
    recordText(row, "supersedes_id"),
  );
  const revisedComponents = snapshot.components.filter((row) => recordText(row, "supersedes_id"));

  return (
    <div>
      <PageHeader
        eyebrow="Auditoría / ejecuciones / revisiones"
        title="Trazabilidad"
        description="Consulta quién ejecutó cada cálculo, qué versión del motor utilizó y cómo han cambiado los registros técnicos."
        actions={
          <button
            className="button-secondary"
            onClick={() => downloadJson(filtered, "verificaracks-trazabilidad.json")}
          >
            <Download className="size-4" />
            Exportar vista
          </button>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="panel p-4">
          <Sigma className="size-4 text-primary" />
          <p className="mt-3 font-mono text-2xl font-semibold">
            {snapshot.calculation_runs.length}
          </p>
          <p className="text-xs text-muted-foreground">Ejecuciones conservadas</p>
        </div>
        <div className="panel p-4">
          <History className="size-4 text-primary" />
          <p className="mt-3 font-mono text-2xl font-semibold">{snapshot.audit_log.length}</p>
          <p className="text-xs text-muted-foreground">Eventos de auditoría</p>
        </div>
        <div className="panel p-4">
          <FileClock className="size-4 text-primary" />
          <p className="mt-3 font-mono text-2xl font-semibold">
            {revisedLoads.length + revisedDocuments.length + revisedComponents.length}
          </p>
          <p className="text-xs text-muted-foreground">Nuevas revisiones enlazadas</p>
        </div>
        <div className="panel p-4">
          <p className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
            Integridad
          </p>
          <p className="mt-3 text-sm font-semibold">Historial sin sobrescritura</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Las revisiones nuevas apuntan al registro anterior.
          </p>
        </div>
      </div>

      <section className="panel mt-6 overflow-hidden">
        <div className="border-b p-4">
          <label htmlFor="trace-search" className="sr-only">
            Filtrar trazabilidad
          </label>
          <div className="relative max-w-xl">
            <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <input
              id="trace-search"
              className="input-field pl-9"
              value={query}
              onChange={(event) => onQuery(event.target.value)}
              placeholder="Filtrar por ID, motor, actor, tabla o acción…"
            />
          </div>
        </div>
        {filtered.length === 0 ? (
          <EmptyState
            title={events.length === 0 ? "Todavía no hay eventos" : "Ningún evento coincide"}
            description={
              events.length === 0
                ? "Las ejecuciones y las acciones de catálogo aparecerán aquí con su fecha y responsable."
                : "Prueba con otro término o limpia el filtro."
            }
          />
        ) : (
          <ol className="divide-y">
            {filtered.map((event) => (
              <li
                key={event.id}
                className="grid gap-3 px-5 py-4 md:grid-cols-[150px_minmax(0,1fr)_auto] md:items-start"
              >
                <div>
                  <p className="mono-value text-[11px]">{formatDate(event.date, true)}</p>
                  <p className="mt-1 font-mono text-[9px] tracking-wider text-muted-foreground uppercase">
                    {event.kind}
                  </p>
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold">{event.title}</h2>
                  <p className="mt-1 text-xs break-words text-muted-foreground">
                    {event.description}
                  </p>
                  <p className="mt-1.5 text-xs">
                    Responsable:{" "}
                    <span className="text-muted-foreground">{event.actor || "No indicado"}</span>
                  </p>
                  {event.runId ? (
                    <Link
                      to="/configurador"
                      search={{ run: event.runId }}
                      className="mt-2 inline-flex text-xs font-medium text-primary"
                    >
                      Abrir ejecución guardada
                    </Link>
                  ) : null}
                </div>
                {event.status ? <StatusBadge status={event.status} /> : null}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
