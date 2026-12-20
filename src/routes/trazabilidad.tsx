import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { Traceability } from "../components/traceability";
import { RouteError, RouteNotFound } from "../components/ui-kit";
import { appMeta } from "../lib/domain";
import { catalogQueryOptions } from "../lib/queries";

const traceSearchSchema = z.object({ q: z.string().default("").catch("") });

export const Route = createFileRoute("/trazabilidad")({
  validateSearch: traceSearchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions()),
  head: () => ({
    meta: appMeta(
      "Trazabilidad",
      "Historial de cálculos, auditoría de cambios y revisiones de datos técnicos.",
    ),
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: TraceabilityPage,
});

function TraceabilityPage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <Traceability query={q} onQuery={(query) => navigate({ to: ".", search: { q: query } })} />
  );
}
