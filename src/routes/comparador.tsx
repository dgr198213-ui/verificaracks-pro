import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { LoadComparator } from "../components/load-comparator";
import { RouteError, RouteNotFound } from "../components/ui-kit";
import { appMeta } from "../lib/domain";
import { catalogQueryOptions } from "../lib/queries";

const comparatorSearchSchema = z.object({ ids: z.string().array().default([]).catch([]) });

export const Route = createFileRoute("/comparador")({
  validateSearch: comparatorSearchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions()),
  head: () => ({
    meta: appMeta(
      "Comparador",
      "Comparación documental de cargas declaradas con unidad, alcance, configuración y condiciones equivalentes.",
    ),
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ComparatorPage,
});

function ComparatorPage() {
  const { ids } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <LoadComparator ids={ids} onChange={(next) => navigate({ to: ".", search: { ids: next } })} />
  );
}
