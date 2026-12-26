import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  FileText,
  GitCompareArrows,
  PackageSearch,
  ShieldAlert,
} from "lucide-react";
import { catalogQueryOptions } from "../lib/queries";
import { recordText } from "../lib/domain";
import { formatDate } from "../lib/export";
import { isCurrentRevision } from "../lib/load-comparison";
import { PageHeader, StatusBadge } from "./ui-kit";

function Metric({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="panel p-5">
      <p className="font-mono text-[10px] tracking-[0.1em] text-muted-foreground uppercase">
        {label}
      </p>
      <p className="mt-3 font-mono text-3xl font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}

export function Dashboard() {
  const { data: snapshot } = useSuspenseQuery(catalogQueryOptions());
  const currentLoads = snapshot.load_tables.filter((row) =>
    isCurrentRevision(row, snapshot.load_tables),
  );
  const verifiedLoads = currentLoads.filter(
    (row) => recordText(row, "verification_status") === "verificado",
  );
  const recentRuns = snapshot.calculation_runs.slice(0, 5);

  return (
    <div>
      <PageHeader
        eyebrow="Capacidad con evidencia"
        title="Panel de control técnico"
        description="Consulta capacidades declaradas, documenta su procedencia y ejecuta comprobaciones APR preliminares sin confundir ambos planos."
        actions={
          <Link to="/configurador" search={{ run: "" }} className="button-primary">
            <Calculator className="size-4" />
            Nuevo cálculo APR
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          label="Fabricantes"
          value={snapshot.manufacturers.length}
          detail="Registros publicados en el catálogo común"
        />
        <Metric
          label="Sistemas y modelos"
          value={snapshot.manufacturer_systems.length}
          detail={`${snapshot.system_families.length} familias clasificadas`}
        />
        <Metric
          label="Cargas vigentes"
          value={currentLoads.length}
          detail={`${verifiedLoads.length} con verificación documental`}
        />
        <Metric
          label="Cálculos guardados"
          value={snapshot.calculation_runs.length}
          detail="Entradas y resultados conservados"
        />
      </div>

      <section className="panel mt-6 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow mb-1">Guía de inicio</p>
            <h2 className="text-base font-semibold">Cómo empezar a trabajar</h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-muted-foreground">
              No necesitas completar todos los apartados. Sigue este orden y utiliza las
              herramientas avanzadas solo cuando las necesites.
            </p>
          </div>
          <Link
            to="/biblioteca"
            search={{ q: "", status: "", manufacturer: "", family: "" }}
            className="button-primary"
          >
            Abrir biblioteca técnica
            <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <div className="rounded-md border p-4">
            <span className="font-mono text-xs text-muted-foreground">01 · REGISTRAR</span>
            <h3 className="mt-2 text-sm font-semibold">Fabricante y documentación</h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Registra el fabricante y adjunta sus manuales, catálogos, tablas y fichas originales.
            </p>
          </div>
          <div className="rounded-md border p-4">
            <span className="font-mono text-xs text-muted-foreground">02 · DOCUMENTAR</span>
            <h3 className="mt-2 text-sm font-semibold">Extraer datos y evidencias</h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Identifica modelo, componente, parámetro, unidad, revisión y página de origen. La
              aplicación no extrae automáticamente los datos del documento.
            </p>
          </div>
          <div className="rounded-md border p-4">
            <span className="font-mono text-xs text-muted-foreground">03 · REVISAR Y UTILIZAR</span>
            <h3 className="mt-2 text-sm font-semibold">Validación y cálculo</h3>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Revisa cada evidencia antes de utilizarla. Los cálculos disponibles son preliminares
              y pueden quedar como no evaluables.
            </p>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.65fr)]">
        <section className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <div>
              <h2 className="text-base font-semibold">Cálculos recientes</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Cada ejecución conserva su motor, versión y estado.
              </p>
            </div>
            <Link to="/trazabilidad" search={{ q: "" }} className="button-ghost text-xs">
              Ver trazabilidad
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
          {recentRuns.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <Calculator className="mx-auto size-7 text-muted-foreground" />
              <h3 className="mt-3 text-sm font-semibold">Todavía no hay cálculos</h3>
              <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-muted-foreground">
                Introduce una configuración APR. Las comprobaciones sin datos suficientes quedarán
                como no evaluables.
              </p>
              <Link to="/configurador" search={{ run: "" }} className="button-secondary mt-4">
                Abrir configurador
              </Link>
            </div>
          ) : (
            <div className="divide-y">
              {recentRuns.map((run) => {
                const configuration = snapshot.configurations.find(
                  (item) => item.id === recordText(run, "configuration_id"),
                );
                return (
                  <Link
                    key={run.id}
                    to="/configurador"
                    search={{ run: run.id }}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-4 transition-colors hover:bg-secondary/35"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {recordText(configuration, "name") || "Configuración APR"}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                        {recordText(run, "engine")} · v{recordText(run, "engine_version")} ·{" "}
                        {formatDate(recordText(run, "created_at"), true)}
                      </p>
                    </div>
                    <StatusBadge status={recordText(run, "overall_status")} />
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="panel p-5">
          <h2 className="text-base font-semibold">Accesos de consulta</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Accesos directos para consultar información ya registrada.
          </p>
          <div className="mt-5 space-y-2">
            <Link
              to="/tablas-cargas"
              search={{ q: "", status: "", manufacturer: "", family: "" }}
              className="flex items-center gap-3 rounded-md border p-3 transition-colors hover:bg-secondary/40"
            >
              <PackageSearch className="size-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">Consultar cargas declaradas</span>
                <span className="block text-xs text-muted-foreground">
                  Unidad, alcance y fuente visibles
                </span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
            <Link
              to="/biblioteca"
              search={{ q: "", status: "", manufacturer: "", family: "" }}
              className="flex items-center gap-3 rounded-md border p-3 transition-colors hover:bg-secondary/40"
            >
              <FileText className="size-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">Revisar evidencias</span>
                <span className="block text-xs text-muted-foreground">
                  Página, revisión y condiciones
                </span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
            <Link
              to="/comparador"
              search={{ ids: [] }}
              className="flex items-center gap-3 rounded-md border p-3 transition-colors hover:bg-secondary/40"
            >
              <GitCompareArrows className="size-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">Comparar sin rankings</span>
                <span className="block text-xs text-muted-foreground">
                  Solo configuraciones equivalentes
                </span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </div>
        </section>
      </div>

      <section className="panel mt-6 p-5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-warning-foreground" />
          <div>
            <h2 className="text-sm font-semibold">Alcance del resultado</h2>
            <p className="mt-1 max-w-4xl text-xs leading-5 text-muted-foreground">
              Una capacidad declarada procede del fabricante; un cálculo preliminar aplica las
              hipótesis mostradas; una validación exige revisión competente. VerificaRacks no emite
              una capacidad global de bastidor ni declara conformidad normativa.
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="size-3.5 text-success-foreground" />
            Datos con procedencia
          </span>
        </div>
      </section>
    </div>
  );
}
