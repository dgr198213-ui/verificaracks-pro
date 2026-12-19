import { createFileRoute } from "@tanstack/react-router";
import { NormativeScope } from "../components/normative-scope";
import { RouteError, RouteNotFound } from "../components/ui-kit";
import { appMeta } from "../lib/domain";

export const Route = createFileRoute("/alcance")({
  head: () => ({
    meta: appMeta(
      "Alcance normativo",
      "Qué comprobaciones realiza el motor preliminar y qué referencias normativas están pendientes de contraste.",
    ),
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: NormativeScope,
});
