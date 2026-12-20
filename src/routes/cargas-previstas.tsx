import { createFileRoute } from "@tanstack/react-router";
import { PlannedLoads } from "../components/planned-loads";
import { RouteError, RouteNotFound } from "../components/ui-kit";
import { appMeta } from "../lib/domain";
import { catalogQueryOptions } from "../lib/queries";

export const Route = createFileRoute("/cargas-previstas")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions()),
  head: () => ({
    meta: appMeta(
      "Peso previsto",
      "Balance del peso que se prevé almacenar por nivel y módulo. No es una capacidad admisible.",
    ),
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: PlannedLoads,
});
