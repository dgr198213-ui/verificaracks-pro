import { createFileRoute } from "@tanstack/react-router";
import { appMeta, catalogSearchSchema, type CatalogSearch } from "../lib/domain";
import { catalogQueryOptions } from "../lib/queries";
import { CatalogPage } from "../components/catalog-page";
import { RouteError, RouteNotFound } from "../components/ui-kit";

export const Route = createFileRoute("/tablas-cargas")({
  validateSearch: catalogSearchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions()),
  head: () => ({
    meta: appMeta(
      "Tablas de cargas",
      "Capacidades declaradas por fabricante con unidad, alcance, configuración y fuente.",
    ),
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: LoadsPage,
});

function LoadsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const onSearch = (patch: Partial<CatalogSearch>) =>
    navigate({ to: ".", search: (previous) => ({ ...previous, ...patch }) });
  return <CatalogPage entity="load_tables" search={search} onSearch={onSearch} />;
}
