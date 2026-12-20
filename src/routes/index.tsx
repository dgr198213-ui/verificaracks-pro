import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "../components/dashboard";
import { RouteError, RouteNotFound } from "../components/ui-kit";
import { appMeta } from "../lib/domain";
import { catalogQueryOptions } from "../lib/queries";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions()),
  head: () => ({
    meta: appMeta(
      "Panel de control",
      "Catálogo técnico multimarca, cargas declaradas y cálculo APR preliminar con trazabilidad.",
    ),
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: Dashboard,
});
