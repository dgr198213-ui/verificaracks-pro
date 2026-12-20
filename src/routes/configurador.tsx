import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { AprConfigurator, SavedCalculation } from "../components/apr-configurator";
import { RouteError, RouteNotFound } from "../components/ui-kit";
import { appMeta } from "../lib/domain";
import { calculationQueryOptions, catalogQueryOptions } from "../lib/queries";

const configuratorSearchSchema = z.object({ run: z.string().default("").catch("") });

export const Route = createFileRoute("/configurador")({
  validateSearch: configuratorSearchSchema,
  loaderDeps: ({ search }) => ({ run: search.run }),
  loader: async ({ context, deps }) => {
    await context.queryClient.ensureQueryData(catalogQueryOptions());
    if (deps.run) await context.queryClient.ensureQueryData(calculationQueryOptions(deps.run));
  },
  head: () => ({
    meta: appMeta(
      "Configurador APR",
      "Cálculo APR preliminar con entradas, hipótesis, ecuaciones, fuentes y bloqueo por datos insuficientes.",
    ),
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ConfiguratorPage,
});

function ConfiguratorPage() {
  const { run } = Route.useSearch();
  const navigate = Route.useNavigate();
  if (run) return <SavedCalculation id={run} />;
  return (
    <AprConfigurator
      onCalculated={(id) => navigate({ to: "/configurador", search: { run: id } })}
    />
  );
}
