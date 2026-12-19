import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { GlobalSearch } from "../components/global-search";
import { RouteError, RouteNotFound } from "../components/ui-kit";
import { appMeta } from "../lib/domain";
import { catalogQueryOptions } from "../lib/queries";

const searchSchema = z.object({ q: z.string().default("").catch("") });

export const Route = createFileRoute("/buscar")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ q: search.q }),
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions()),
  head: () => ({
    meta: appMeta(
      "Búsqueda",
      "Búsqueda unificada de fabricantes, modelos, componentes, documentos y cargas declaradas.",
    ),
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <GlobalSearch
      key={q}
      query={q}
      onNavigate={(query) => navigate({ to: "/buscar", search: { q: query } })}
    />
  );
}
