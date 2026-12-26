import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Download,
  FileJson,
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  ENTITY_CONFIG,
  VERIFICATION_STATUS_VALUES,
  VERSIONED_ENTITIES,
  recordBoolean,
  recordNumber,
  recordObject,
  recordText,
  relationLabel,
  verificationStatusLabel,
  type CatalogEntity,
  type CatalogRecord,
  type CatalogSearch,
  type CatalogSnapshot,
  type EntityField,
} from "../lib/domain";
import {
  deleteCatalogRecord,
  importCatalogRecords,
  saveCatalogRecord,
} from "../lib/catalog.functions";
import { downloadCsv, downloadJson, formatDate, formatNumber, parseCsv } from "../lib/export";
import { DemoBadge, EmptyState, Notice, StatusBadge } from "./ui-kit";

const catalogReadOnly = true;

interface CatalogManagerProps {
  entity: CatalogEntity;
  rows: CatalogRecord[];
  snapshot: CatalogSnapshot;
  search: CatalogSearch;
  onSearch: (patch: Partial<CatalogSearch>) => void;
  compact?: boolean;
}

function initialValues(
  fields: { key: string; kind: string; options?: string[] }[],
  record?: CatalogRecord,
) {
  const values: Record<string, string> = {};
  fields.forEach((field) => {
    const raw = record?.[field.key];
    if (field.kind === "json") values[field.key] = raw ? JSON.stringify(raw, null, 2) : "{}";
    else if (field.kind === "date")
      values[field.key] = typeof raw === "string" ? raw.slice(0, 10) : "";
    else if (field.kind === "select")
      values[field.key] = raw ? String(raw) : (field.options?.[0] ?? "");
    else values[field.key] = raw === null || raw === undefined ? "" : String(raw);
  });
  return values;
}

function relationOptions(
  entity: CatalogEntity,
  snapshot: CatalogSnapshot,
): { value: string; label: string }[] {
  return snapshot[entity].map((record) => ({
    value: record.id,
    label: relationLabel(snapshot[entity], record.id),
  }));
}

function CatalogForm({
  entity,
  record,
  snapshot,
  onClose,
  onSaved,
}: {
  entity: CatalogEntity;
  record?: CatalogRecord | undefined;
  snapshot: CatalogSnapshot;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const config = ENTITY_CONFIG[entity];
  const [values, setValues] = useState(() => initialValues(config.fields, record));
  const [error, setError] = useState("");
  const save = useServerFn(saveCatalogRecord);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (input: { entity: string; id?: string; values: Record<string, unknown> }) =>
      save({ data: input }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["catalog"] });
      onSaved(
        result.versionedCopy
          ? "Nueva revisión creada. La revisión anterior se conserva."
          : "Registro guardado correctamente.",
      );
    },
    onError: (cause) => setError(cause instanceof Error ? cause.message : "No se pudo guardar."),
  });
  const versioned = record && VERSIONED_ENTITIES.includes(entity);

  function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const input: { entity: string; id?: string; values: Record<string, unknown> } = {
      entity,
      values,
    };
    if (record) input.id = record.id;
    mutation.mutate(input);
  }

  function renderField(field: EntityField) {
    const id = `field-${entity}-${field.key}`;
    const value = values[field.key] ?? "";
    const update = (next: string) => setValues((current) => ({ ...current, [field.key]: next }));
    const common = {
      id,
      name: field.key,
      value,
      required: field.required,
      "aria-describedby": field.help ? `${id}-help` : undefined,
    };
    return (
      <div
        key={field.key}
        className={field.kind === "textarea" || field.kind === "json" ? "md:col-span-2" : ""}
      >
        <label className="field-label" htmlFor={id}>
          {field.label}
          {field.required ? <span className="text-destructive"> *</span> : null}
        </label>
        {field.kind === "textarea" || field.kind === "json" ? (
          <textarea
            {...common}
            rows={field.kind === "json" ? 5 : 3}
            onChange={(event) => update(event.target.value)}
            placeholder={field.placeholder}
            className={`input-field resize-y ${field.kind === "json" ? "font-mono text-xs" : ""}`}
          />
        ) : field.kind === "select" ? (
          <select
            {...common}
            onChange={(event) => update(event.target.value)}
            className="input-field"
          >
            {field.options?.map((option) => (
              <option key={option} value={option}>
                {option.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        ) : field.kind === "relation" && field.relation ? (
          <select
            {...common}
            onChange={(event) => update(event.target.value)}
            className="input-field"
          >
            <option value="">Sin vincular</option>
            {relationOptions(field.relation, snapshot).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            {...common}
            type={
              field.kind === "number"
                ? "number"
                : field.kind === "date"
                  ? "date"
                  : field.key === "url" || field.key === "website"
                    ? "url"
                    : "text"
            }
            step={field.kind === "number" ? "any" : undefined}
            min={field.kind === "number" ? "0" : undefined}
            onChange={(event) => update(event.target.value)}
            placeholder={field.placeholder}
            className="input-field"
          />
        )}
        {field.help ? (
          <p id={`${id}-help`} className="field-help">
            {field.help}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-sidebar/70 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="catalog-form-title"
        className="my-auto w-full max-w-3xl rounded-lg border bg-card shadow-xl"
      >
        <header className="flex items-start justify-between border-b px-5 py-4">
          <div>
            <p className="eyebrow mb-1">{record ? "Editar registro" : "Nuevo registro"}</p>
            <h2 id="catalog-form-title" className="text-lg font-semibold">
              {record ? relationLabel([record], record.id) : `Añadir ${config.singular}`}
            </h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Cerrar formulario">
            <X className="size-5" />
          </button>
        </header>
        <form onSubmit={submit}>
          <div className="max-h-[65vh] overflow-y-auto p-5">
            {recordBoolean(record, "is_demo") ? (
              <div className="mb-4">
                <DemoBadge />
              </div>
            ) : null}
            {versioned ? (
              <div className="mb-5">
                <Notice title="Edición mediante versionado">
                  No se sobrescribirá este registro. Se creará una revisión nueva enlazada con la
                  actual.
                </Notice>
              </div>
            ) : null}
            {error ? (
              <div className="mb-5">
                <Notice title="Revisa el registro" tone="danger">
                  {error}
                </Notice>
              </div>
            ) : null}
            <div className="grid gap-4 md:grid-cols-2">{config.fields.map(renderField)}</div>
            <p className="mt-5 text-xs leading-5 text-muted-foreground">
              No marques un dato como verificado sin fuente primaria, revisión, página y condiciones
              de aplicación. Los campos con * son obligatorios.
            </p>
          </div>
          <footer className="flex justify-end gap-2 border-t bg-surface-subtle px-5 py-4">
            <button type="button" className="button-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="button-primary" disabled={mutation.isPending}>
              {mutation.isPending
                ? "Guardando…"
                : versioned
                  ? "Crear nueva revisión"
                  : "Guardar registro"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

function ImportDialog({
  entity,
  onClose,
  onDone,
}: {
  entity: CatalogEntity;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [rows, setRows] = useState<CatalogRecord[]>([]);
  const [fileName, setFileName] = useState("");
  const [parseError, setParseError] = useState("");
  const importFn = useServerFn(importCatalogRecords);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => importFn({ data: { entity, rows } }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["catalog"] });
      if (result.errors.length === 0)
        onDone(`${result.imported} registros importados correctamente.`);
      else
        setParseError(
          `${result.imported} importados. Errores: ${result.errors.map((item) => `fila ${item.row}: ${item.message}`).join(" | ")}`,
        );
    },
    onError: (error) =>
      setParseError(error instanceof Error ? error.message : "No se pudo importar."),
  });

  async function readFile(file?: File) {
    if (!file) return;
    setParseError("");
    setFileName(file.name);
    try {
      const text = await file.text();
      if (file.name.toLowerCase().endsWith(".json")) {
        const parsed: unknown = JSON.parse(text);
        if (!Array.isArray(parsed))
          throw new Error("El JSON debe contener una lista de registros.");
        setRows(parsed as CatalogRecord[]);
      } else setRows(parseCsv(text));
    } catch (error) {
      setRows([]);
      setParseError(error instanceof Error ? error.message : "Archivo no válido.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-sidebar/70 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-title"
        className="w-full max-w-lg rounded-lg border bg-card shadow-xl"
      >
        <header className="flex items-center justify-between border-b p-5">
          <div>
            <p className="eyebrow mb-1">Importación validada</p>
            <h2 id="import-title" className="text-lg font-semibold">
              Importar {ENTITY_CONFIG[entity].title.toLowerCase()}
            </h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Cerrar importación">
            <X className="size-5" />
          </button>
        </header>
        <div className="space-y-4 p-5">
          <p className="text-sm leading-6 text-muted-foreground">
            Usa un CSV separado por punto y coma o un JSON con los mismos nombres de campo que la
            exportación. Se insertan registros nuevos; no se sobrescriben revisiones.
          </p>
          <label className="field-label" htmlFor="import-file">
            Archivo CSV o JSON
          </label>
          <input
            id="import-file"
            type="file"
            accept=".csv,.json,text/csv,application/json"
            className="input-field file:mr-3 file:rounded-sm file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-xs file:font-semibold"
            onChange={(event) => readFile(event.target.files?.[0])}
          />
          {fileName ? (
            <p className="text-xs text-muted-foreground">
              {fileName}:{" "}
              <strong className="text-foreground">{rows.length} registros preparados</strong>
            </p>
          ) : null}
          {parseError ? (
            <Notice title="Resultado de la importación" tone="danger">
              <span className="break-words">{parseError}</span>
            </Notice>
          ) : null}
          {mutation.isSuccess && mutation.data.errors.length > 0 ? (
            <button className="button-secondary w-full" onClick={onClose}>
              Cerrar y revisar catálogo
            </button>
          ) : null}
        </div>
        <footer className="flex justify-end gap-2 border-t bg-surface-subtle p-4">
          <button className="button-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button
            className="button-primary"
            disabled={rows.length === 0 || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? "Importando…" : `Importar ${rows.length || ""} registros`}
          </button>
        </footer>
      </section>
    </div>
  );
}

export function CatalogManager({
  entity,
  rows,
  snapshot,
  search,
  onSearch,
  compact = false,
}: CatalogManagerProps) {
  const config = ENTITY_CONFIG[entity];
  const [editing, setEditing] = useState<CatalogRecord | "new" | null>(null);
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const queryClient = useQueryClient();
  const deleteFn = useServerFn(deleteCatalogRecord);
  const deletion = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { entity, id } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["catalog"] });
      setMessage("Registro eliminado. La acción queda registrada en la auditoría.");
    },
    onError: (error) =>
      setDeleteError(error instanceof Error ? error.message : "No se pudo eliminar."),
  });

  const systemById = new Map(snapshot.manufacturer_systems.map((item) => [item.id, item]));
  const filtered = rows.filter((row) => {
    const systemId = recordText(row, "system_id");
    const system = systemById.get(systemId);
    const manufacturerId = recordText(row, "manufacturer_id") || recordText(row, "manufacturer_id");
    const familyId = recordText(row, "family_id") || recordText(system, "family_id");
    const rowStatus = recordText(row, "verification_status") || recordText(row, "status");
    const searchable =
      `${JSON.stringify(row)} ${relationLabel(snapshot.manufacturers, manufacturerId)} ${relationLabel(snapshot.system_families, familyId)}`.toLocaleLowerCase(
        "es",
      );
    return (
      (!search.q || searchable.includes(search.q.toLocaleLowerCase("es"))) &&
      (!search.status || rowStatus === search.status) &&
      (!search.manufacturer || manufacturerId === search.manufacturer) &&
      (!search.family || familyId === search.family)
    );
  });

  function cell(row: CatalogRecord, key: string) {
    const value = row[key];
    if (key === "manufacturer_id")
      return relationLabel(snapshot.manufacturers, String(value ?? ""));
    if (key === "family_id") return relationLabel(snapshot.system_families, String(value ?? ""));
    if (key === "system_id")
      return relationLabel(snapshot.manufacturer_systems, String(value ?? ""));
    if (key === "document_id")
      return relationLabel(snapshot.technical_documents, String(value ?? ""));
    if (key === "source_id") return relationLabel(snapshot.evidence_sources, String(value ?? ""));
    if (key === "verification_status" || key === "status")
      return <StatusBadge status={String(value ?? "pendiente")} />;
    if (key === "declared_value")
      return (
        <span className="mono-value text-sm font-semibold">
          {formatNumber(recordNumber(row, key))}{" "}
          <span className="text-muted-foreground">{recordText(row, "capacity_unit")}</span>
        </span>
      );
    if (key === "configuration") {
      const configuration = recordObject(row, key);
      const span = configuration["span_mm"];
      const height = configuration["height_mm"];
      return (
        <span className="mono-value" title={JSON.stringify(configuration)}>
          {span ? `L ${formatNumber(Number(span))} mm` : "Configuración JSON"}
          {height ? ` · H ${formatNumber(Number(height))} mm` : ""}
        </span>
      );
    }
    if (key === "revision")
      return (
        <span className="mono-value">
          {recordText(row, key) || "—"}
          {entity === "load_tables" ? ` / p. ${recordText(row, "page") || "—"}` : ""}
        </span>
      );
    if (key.endsWith("_at")) return formatDate(value);
    if (key === "calculation_adapter")
      return value ? (
        <span className="status-badge bg-success text-success-foreground">{String(value)}</span>
      ) : (
        <span className="text-xs text-muted-foreground">Documental · pendiente</span>
      );
    if (key === "notes" || key === "load_method")
      return (
        <span className="line-clamp-2 min-w-52 text-xs leading-5 text-muted-foreground">
          {recordText(row, key) || "—"}
        </span>
      );
    return <span className="text-xs leading-5">{recordText(row, key) || "—"}</span>;
  }

  const hasFilters = Boolean(search.q || search.status || search.manufacturer || search.family);

  return (
    <section className="panel overflow-hidden">
      {!compact ? (
        <div className="border-b p-4 md:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">{config.title}</h2>
              <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">
                {config.description}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Catálogo compartido en modo lectura. La publicación y edición requieren permisos
                de administración.
              </p>
            </div>
            <button
              className="button-primary"
              disabled={catalogReadOnly}
              title="La publicación del catálogo está reservada a administración."
              onClick={() => {
                setMessage("");
                setEditing("new");
              }}
            >
              <Plus className="size-4" />
              Añadir {config.singular}
            </button>
          </div>
          <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_180px_200px_190px_auto]">
            <div className="relative">
              <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
              <label className="sr-only" htmlFor={`filter-q-${entity}`}>
                Buscar en {config.title}
              </label>
              <input
                id={`filter-q-${entity}`}
                className="input-field h-9 pl-9"
                placeholder="Filtrar registros…"
                value={search.q}
                onChange={(event) => onSearch({ q: event.target.value })}
              />
            </div>
            <label className="sr-only" htmlFor={`filter-manufacturer-${entity}`}>
              Filtrar por fabricante
            </label>
            <select
              id={`filter-manufacturer-${entity}`}
              className="input-field h-9"
              value={search.manufacturer}
              onChange={(event) => onSearch({ manufacturer: event.target.value })}
            >
              <option value="">Todos los fabricantes</option>
              {snapshot.manufacturers.map((manufacturer) => (
                <option key={manufacturer.id} value={manufacturer.id}>
                  {recordText(manufacturer, "brand_name")}
                </option>
              ))}
            </select>
            <label className="sr-only" htmlFor={`filter-family-${entity}`}>
              Filtrar por familia
            </label>
            <select
              id={`filter-family-${entity}`}
              className="input-field h-9"
              value={search.family}
              onChange={(event) => onSearch({ family: event.target.value })}
            >
              <option value="">Todas las familias</option>
              {snapshot.system_families.map((family) => (
                <option key={family.id} value={family.id}>
                  {recordText(family, "name")}
                </option>
              ))}
            </select>
            {entity !== "data_conflicts" ? (
              <>
                <label className="sr-only" htmlFor={`filter-status-${entity}`}>
                  Filtrar por estado
                </label>
                <select
                  id={`filter-status-${entity}`}
                  className="input-field h-9"
                  value={search.status}
                  onChange={(event) => onSearch({ status: event.target.value })}
                >
                  <option value="">Todos los estados</option>
                  {[...VERIFICATION_STATUS_VALUES, "descatalogado"].map((status) => (
                    <option key={status} value={status}>
                      {verificationStatusLabel(status)}
                    </option>
                  ))}
                </select>
              </>
            ) : null}
            {hasFilters ? (
              <button
                className="button-ghost"
                onClick={() => onSearch({ q: "", status: "", manufacturer: "", family: "" })}
              >
                <X className="size-4" />
                Limpiar
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-surface-subtle/60 px-4 py-2.5">
        <p className="font-mono text-[11px] text-muted-foreground">
          <strong className="text-foreground">{filtered.length}</strong> de {rows.length} registros
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            className="button-ghost min-h-8 px-2 text-xs"
            disabled={catalogReadOnly}
            title="Importación reservada a administración."
            onClick={() => setImporting(true)}
          >
            <Upload className="size-3.5" />
            Importar
          </button>
          <button
            className="button-ghost min-h-8 px-2 text-xs"
            onClick={() => downloadCsv(filtered, `verificaracks-${entity}.csv`)}
          >
            <FileSpreadsheet className="size-3.5" />
            CSV
          </button>
          <button
            className="button-ghost min-h-8 px-2 text-xs"
            onClick={() => downloadJson(filtered, `verificaracks-${entity}.json`)}
          >
            <FileJson className="size-3.5" />
            JSON
          </button>
        </div>
      </div>

      {message ? (
        <div className="border-b bg-success/50 px-4 py-2 text-xs font-medium text-success-foreground">
          {message}
        </div>
      ) : null}
      {deleteError ? (
        <div className="border-b bg-destructive/10 px-4 py-2 text-xs text-destructive">
          {deleteError}
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          title={
            hasFilters ? "Ningún registro coincide con los filtros" : "Todavía no hay registros"
          }
          description={
            hasFilters
              ? "Prueba a ampliar la búsqueda o limpiar los filtros."
              : "Añade un registro o importa un archivo. No se generan capacidades automáticamente."
          }
          action={
            !hasFilters ? (
              <button
                className="button-secondary"
                disabled={catalogReadOnly}
                onClick={() => setEditing("new")}
              >
                <Plus className="size-4" />
                Añadir {config.singular}
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="data-table">
            <caption className="sr-only">{config.title}</caption>
            <thead>
              <tr>
                {config.columns.map((column) => (
                  <th key={column.key} scope="col">
                    {column.label}
                  </th>
                ))}
                <th scope="col">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const superseded = rows.some(
                  (candidate) => recordText(candidate, "supersedes_id") === row.id,
                );
                return (
                  <tr key={row.id}>
                    {config.columns.map((column, index) => (
                      <td key={column.key}>
                        {index === 0 ? (
                          <div className="min-w-40 font-medium">{cell(row, column.key)}</div>
                        ) : (
                          cell(row, column.key)
                        )}
                        {index === 0 ? (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {recordBoolean(row, "is_demo") ? <DemoBadge /> : null}
                            {superseded ? (
                              <span className="status-badge bg-secondary text-secondary-foreground">
                                Revisión anterior
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </td>
                    ))}
                    <td>
                      <div className="flex justify-end gap-1">
                        <button
                          className="icon-button"
                          disabled={catalogReadOnly}
                          title="Edición reservada a administración."
                          onClick={() => {
                            setMessage("");
                            setEditing(row);
                          }}
                          aria-label={`Editar ${relationLabel([row], row.id)}`}
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          className="icon-button hover:text-destructive"
                          disabled={catalogReadOnly || deletion.isPending}
                          onClick={() => {
                            setDeleteError("");
                            if (
                              window.confirm(
                                "¿Eliminar este registro? La acción quedará en auditoría.",
                              )
                            )
                              deletion.mutate(row.id);
                          }}
                          aria-label={`Eliminar ${relationLabel([row], row.id)}`}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <footer className="flex items-center gap-2 bg-surface-subtle/50 px-4 py-2 text-[10px] text-muted-foreground">
        <Download className="size-3" /> Las exportaciones incluyen exactamente los registros
        filtrados.
      </footer>

      {editing ? (
        <CatalogForm
          entity={entity}
          record={editing === "new" ? undefined : editing}
          snapshot={snapshot}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setEditing(null);
            setMessage(text);
          }}
        />
      ) : null}
      {importing ? (
        <ImportDialog
          entity={entity}
          onClose={() => setImporting(false)}
          onDone={(text) => {
            setImporting(false);
            setMessage(text);
          }}
        />
      ) : null}
    </section>
  );
}
