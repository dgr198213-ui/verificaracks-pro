import { useState, type FormEvent } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Search } from "lucide-react";
import { catalogQueryOptions } from "../lib/queries";
import { recordText, relationLabel, type CatalogRecord } from "../lib/domain";
import { DemoBadge, EmptyState, PageHeader, StatusBadge } from "./ui-kit";

interface SearchGroup {
  title: string;
  rows: CatalogRecord[];
  to: "/fabricantes" | "/modelos" | "/biblioteca" | "/tablas-cargas";
  detail: (row: CatalogRecord) => string;
}

export function GlobalSearch({
  query,
  onNavigate,
}: {
  query: string;
  onNavigate: (query: string) => void;
}) {
  const { data: snapshot } = useSuspenseQuery(catalogQueryOptions());
  const [value, setValue] = useState(query);
  const normalized = query.trim().toLocaleLowerCase("es");
  const matches = (row: CatalogRecord) =>
    !normalized || JSON.stringify(row).toLocaleLowerCase("es").includes(normalized);
  const groups: SearchGroup[] = [
    {
      title: "Fabricantes",
      rows: snapshot.manufacturers.filter(matches),
      to: "/fabricantes",
      detail: (row) =>
        `${recordText(row, "country") || "País no indicado"} · ${recordText(row, "legal_name") || "Razón social no indicada"}`,
    },
    {
      title: "Sistemas y modelos",
      rows: snapshot.manufacturer_systems.filter(matches),
      to: "/modelos",
      detail: (row) =>
        `${relationLabel(snapshot.manufacturers, recordText(row, "manufacturer_id"))} · ${recordText(row, "model_series") || "Serie no indicada"}`,
    },
    {
      title: "Documentos técnicos",
      rows: snapshot.technical_documents.filter(matches),
      to: "/biblioteca",
      detail: (row) =>
        `${recordText(row, "document_type")} · ${recordText(row, "issuer")} · rev. ${recordText(row, "revision")}`,
    },
    {
      title: "Cargas declaradas",
      rows: snapshot.load_tables.filter(matches),
      to: "/tablas-cargas",
      detail: (row) =>
        `${recordText(row, "declared_value")} ${recordText(row, "capacity_unit")} · ${recordText(row, "scope")} · rev. ${recordText(row, "revision")}`,
    },
    {
      title: "Componentes",
      rows: snapshot.components.filter(matches),
      to: "/modelos",
      detail: (row) =>
        `${recordText(row, "component_type")} · ${relationLabel(snapshot.manufacturers, recordText(row, "manufacturer_id"))} · rev. ${recordText(row, "revision")}`,
    },
  ];
  const visibleGroups = normalized ? groups.filter((group) => group.rows.length > 0) : [];
  const resultCount = visibleGroups.reduce((total, group) => total + group.rows.length, 0);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = String(form.get("q") ?? "").trim();
    setValue(next);
    onNavigate(next);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Catálogo / búsqueda unificada"
        title="Buscar en VerificaRacks"
        description="Localiza fabricantes, modelos, componentes, documentos y cargas declaradas desde una misma consulta."
      />
      <form onSubmit={submit} className="panel flex flex-col gap-2 p-4 sm:flex-row" role="search">
        <label htmlFor="catalog-search" className="sr-only">
          Buscar en el catálogo unificado
        </label>
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <input
            id="catalog-search"
            name="q"
            className="input-field pl-9"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="Marca, referencia, revisión, modelo…"
            autoFocus
          />
        </div>
        <button type="submit" className="button-primary">
          Buscar en el catálogo
        </button>
      </form>

      {!normalized ? (
        <div className="panel mt-6">
          <EmptyState
            title="Escribe un término de búsqueda"
            description="La búsqueda recorre los datos guardados y sus referencias. No genera información técnica ausente."
          />
        </div>
      ) : resultCount === 0 ? (
        <div className="panel mt-6">
          <EmptyState
            title={`Sin resultados para «${query}»`}
            description="Prueba con otra marca, denominación, referencia o revisión."
          />
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          <p className="font-mono text-xs text-muted-foreground">
            <strong className="text-foreground">{resultCount}</strong> resultados para «{query}»
          </p>
          {visibleGroups.map((group) => (
            <section key={group.title} className="panel overflow-hidden">
              <header className="flex items-center justify-between border-b bg-surface-subtle/60 px-5 py-3">
                <h2 className="text-sm font-semibold">
                  {group.title}{" "}
                  <span className="ml-1 font-mono text-xs font-normal text-muted-foreground">
                    {group.rows.length}
                  </span>
                </h2>
                <Link
                  to={group.to}
                  search={{ q: query, status: "", manufacturer: "", family: "" }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary"
                >
                  Abrir catálogo
                  <ArrowRight className="size-3.5" />
                </Link>
              </header>
              <div className="divide-y">
                {group.rows.map((row) => (
                  <div key={row.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-medium">{relationLabel([row], row.id)}</h3>
                      {recordText(row, "is_demo") === "true" || row["is_demo"] === true ? (
                        <DemoBadge />
                      ) : null}
                      {recordText(row, "verification_status") || recordText(row, "status") ? (
                        <StatusBadge
                          status={
                            recordText(row, "verification_status") || recordText(row, "status")
                          }
                        />
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {group.detail(row)}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
