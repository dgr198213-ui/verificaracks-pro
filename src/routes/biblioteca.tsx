import { createFileRoute } from "@tanstack/react-router";
import { appMeta } from "../lib/domain";
import { PersonalLibrary } from "../components/personal-library";
import { RouteError, RouteNotFound } from "../components/ui-kit";

export const Route = createFileRoute("/biblioteca")({
  head: () => ({
    meta: appMeta(
      "Biblioteca personal",
      "Fabricantes y documentos técnicos privados con copia local y almacenamiento seguro.",
    ),
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: PersonalLibrary,
});
