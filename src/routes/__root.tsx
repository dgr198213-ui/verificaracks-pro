import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  redirect,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AppShell } from "../components/app-shell";
import { getSiteAccess } from "../lib/gate.functions";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="panel max-w-md p-8 text-center">
        <p className="eyebrow">Error 404</p>
        <h1 className="mt-3 text-2xl font-semibold">Página no encontrada</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          La dirección no existe o el contenido se ha movido.
        </p>
        <Link to="/" className="button-primary mt-6">
          Volver al panel
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="panel max-w-md p-8 text-center">
        <h1 className="text-xl font-semibold tracking-tight">Esta página no se pudo cargar</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Ha ocurrido un problema al consultar los datos. Puedes reintentar o volver al panel.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="button-primary"
          >
            Reintentar
          </button>
          <Link to="/" className="button-secondary">
            Volver al panel
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: async ({ location }) => {
    if (location.pathname === "/unlock" || location.pathname === "/cuenta") return;
    const access = await getSiteAccess();
    if (!access.configured || !access.unlocked) throw redirect({ to: "/unlock" });
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "VerificaRacks · Capacidades de almacenamiento industrial" },
      {
        name: "description",
        content:
          "Catálogo técnico multimarca y cálculo trazable de capacidades de sistemas de almacenamiento industrial.",
      },
      { name: "author", content: "VerificaRacks" },
      { property: "og:title", content: "VerificaRacks" },
      {
        property: "og:description",
        content: "Capacidad con evidencia: catálogo técnico multimarca y cálculo APR preliminar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return (
    <QueryClientProvider client={queryClient}>
      {pathname === "/unlock" || pathname === "/cuenta" ? (
        <Outlet />
      ) : (
        <AppShell>
          <Outlet />
        </AppShell>
      )}
    </QueryClientProvider>
  );
}
