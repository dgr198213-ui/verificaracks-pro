import type { ReactNode } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock3,
  FlaskConical,
  GitCompareArrows,
  Info,
  XCircle,
} from "lucide-react";
import { verificationStatusLabel } from "../lib/domain";
import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 grid grid-cols-[minmax(0,1fr)] gap-4 md:flex md:items-end md:justify-between">
      <div className="min-w-0">
        <p className="eyebrow mb-2">{eyebrow}</p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-[28px]">
          {title}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const isVerified = normalized === "verificado" || normalized === "cumple_preliminar";
  const isFailure =
    normalized === "rechazado" ||
    normalized === "no_cumple_preliminar" ||
    normalized === "contradictorio";
  const isInfo = normalized === "en_revision" || normalized === "documentado_no_validado";
  const Icon = isVerified
    ? Check
    : normalized === "contradictorio"
      ? GitCompareArrows
      : isFailure
        ? XCircle
        : isInfo
          ? Info
          : Clock3;
  const label =
    normalized === "cumple_preliminar"
      ? "Cumple · preliminar"
      : normalized === "no_cumple_preliminar"
        ? "No cumple · preliminar"
        : normalized === "no_evaluable"
          ? "No evaluable"
          : verificationStatusLabel(normalized) || "Pendiente";
  return (
    <span
      className={`status-badge ${isVerified ? "bg-success text-success-foreground" : isFailure ? "bg-destructive text-destructive-foreground" : isInfo ? "bg-info text-info-foreground" : "bg-warning text-warning-foreground"}`}
    >
      <Icon className="size-3" aria-hidden="true" />
      {label}
    </span>
  );
}

export function DemoBadge() {
  return (
    <span className="status-badge bg-info text-info-foreground">
      <FlaskConical className="size-3" aria-hidden="true" />
      Ficticio · demo
    </span>
  );
}

export function Notice({
  title,
  children,
  tone = "info",
}: {
  title: string;
  children: ReactNode;
  tone?: "info" | "warning" | "danger";
}) {
  return (
    <div
      className={`rounded-md border p-4 ${tone === "danger" ? "border-destructive/40 bg-destructive/5" : tone === "warning" ? "border-accent/60 bg-warning/45" : "bg-info/45"}`}
    >
      <div className="flex gap-3">
        <AlertCircle
          className={`mt-0.5 size-4 shrink-0 ${tone === "danger" ? "text-destructive" : tone === "warning" ? "text-warning-foreground" : "text-info-foreground"}`}
          aria-hidden="true"
        />
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <div className="mt-1 text-sm leading-6 text-muted-foreground">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 flex size-10 items-center justify-center rounded-md bg-secondary text-primary">
        <Info className="size-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="panel mx-auto my-16 max-w-lg p-8 text-center">
      <AlertCircle className="mx-auto size-8 text-destructive" aria-hidden="true" />
      <h1 className="mt-4 text-xl font-semibold">No se pudo cargar esta vista</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {error instanceof Error ? error.message : "Revisa la conexión y vuelve a intentarlo."}
      </p>
      <button
        className="button-primary mt-6"
        onClick={() => {
          router.invalidate();
          reset();
        }}
      >
        Reintentar
      </button>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="panel mx-auto my-16 max-w-lg p-8 text-center">
      <h1 className="text-xl font-semibold">Registro no encontrado</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Puede haberse eliminado o la dirección no es correcta.
      </p>
      <Link to="/" className="button-secondary mt-6">
        <ArrowLeft className="size-4" />
        Volver al panel
      </Link>
    </div>
  );
}
