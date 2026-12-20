import { createFileRoute } from "@tanstack/react-router";
import { appMeta, catalogSearchSchema, type CatalogSearch } from "../lib/domain";
import { catalogQueryOptions } from "../lib/queries";
import { CatalogPage } from "../components/catalog-page";
import { RouteError, RouteNotFound } from "../components/ui-kit";

export const Route = createFileRoute("/modelos")({
  validateSearch: catalogSearchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions()),
  head: () => ({
    meta: appMeta(
      "Modelos y componentes",
      "Modelos, series y componentes con geometría, propiedades y evidencia.",
    ),
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ModelsPage,
});

function ModelsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const onSearch = (patch: Partial<CatalogSearch>) =>
    navigate({ to: ".", search: (previous) => ({ ...previous, ...patch }) });
  return (
    <CatalogPage
      entity="manufacturer_systems"
      secondaryEntity="components"
      search={search}
      onSearch={onSearch}
    />
  );
}
