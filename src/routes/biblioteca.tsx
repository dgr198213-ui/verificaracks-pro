import { createFileRoute } from "@tanstack/react-router";
import { appMeta, catalogSearchSchema, type CatalogSearch } from "../lib/domain";
import { catalogQueryOptions } from "../lib/queries";
import { CatalogPage } from "../components/catalog-page";
import { RouteError, RouteNotFound } from "../components/ui-kit";

export const Route = createFileRoute("/biblioteca")({
  validateSearch: catalogSearchSchema,
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions()),
  head: () => ({
    meta: appMeta(
      "Biblioteca técnica",
      "Documentos técnicos, fuentes y evidencias con revisión y condiciones de uso.",
    ),
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: LibraryPage,
});

function LibraryPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const onSearch = (patch: Partial<CatalogSearch>) =>
    navigate({ to: ".", search: (previous) => ({ ...previous, ...patch }) });
  return (
    <CatalogPage
      entity="technical_documents"
      secondaryEntity="evidence_sources"
      search={search}
      onSearch={onSearch}
    />
  );
}
