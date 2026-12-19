import { createFileRoute } from "@tanstack/react-router";
import { appMeta, catalogSearchSchema, type CatalogSearch } from "../lib/domain";
import { catalogQueryOptions } from "../lib/queries";
import { CatalogPage } from "../components/catalog-page";
import { RouteError, RouteNotFound } from "../components/ui-kit";

export const Route = createFileRoute("/sistemas")({
  validateSearch: catalogSearchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions()),
  head: () => ({
    meta: appMeta(
      "Sistemas",
      "Familias de sistemas de almacenamiento y sus adaptadores de cálculo.",
    ),
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: SystemsPage,
});

function SystemsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const onSearch = (patch: Partial<CatalogSearch>) =>
    navigate({ to: ".", search: (previous) => ({ ...previous, ...patch }) });
  return <CatalogPage entity="system_families" search={search} onSearch={onSearch} />;
}
