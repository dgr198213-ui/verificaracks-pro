import { createFileRoute } from "@tanstack/react-router";
import { appMeta, catalogSearchSchema, type CatalogSearch } from "../lib/domain";
import { catalogQueryOptions } from "../lib/queries";
import { CatalogPage } from "../components/catalog-page";
import { RouteError, RouteNotFound } from "../components/ui-kit";

export const Route = createFileRoute("/fabricantes")({
  validateSearch: catalogSearchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions()),
  head: () => ({
    meta: appMeta(
      "Fabricantes",
      "Fabricantes y proveedores de sistemas de almacenamiento que operan en España.",
    ),
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ManufacturersPage,
});

function ManufacturersPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const onSearch = (patch: Partial<CatalogSearch>) =>
    navigate({ to: ".", search: (previous) => ({ ...previous, ...patch }) });
  return <CatalogPage entity="manufacturers" search={search} onSearch={onSearch} />;
}
