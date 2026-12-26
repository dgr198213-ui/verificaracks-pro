import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useHydrated, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Boxes,
  Calculator,
  Component as ComponentIcon,
  Database,
  Factory,
  GitCompareArrows,
  History,
  LayoutDashboard,
  ListChecks,
  ClipboardList,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  TableProperties,
  UserRound,
  X,
} from "lucide-react";

const primaryNavigation = [
  { path: "/", label: "Inicio", icon: LayoutDashboard },
  { path: "/biblioteca", label: "Fabricantes y documentos", icon: Factory },
  { path: "/configurador", label: "Cálculos", icon: Calculator },
  { path: "/trazabilidad", label: "Revisión y trazabilidad", icon: History },
] as const;

const advancedNavigation = [
  { path: "/sistemas", label: "Familias de sistemas", icon: Boxes },
  { path: "/modelos", label: "Modelos y componentes", icon: ComponentIcon },
  { path: "/tablas-cargas", label: "Tablas de cargas", icon: TableProperties },
  { path: "/comparador", label: "Comparador", icon: GitCompareArrows },
  { path: "/cargas-previstas", label: "Peso previsto", icon: ClipboardList },
  { path: "/contradicciones", label: "Contradicciones", icon: GitCompareArrows },
  { path: "/alcance", label: "Alcance normativo", icon: ListChecks },
  { path: "/cuenta", label: "Cuenta y espacio local", icon: UserRound },
] as const;

const navigation = [...primaryNavigation, ...advancedNavigation];

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const current =
    navigation.find((item) => item.path !== "/" && pathname.startsWith(item.path)) ??
    navigation[0]!;

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const q = String(form.get("q") ?? "").trim();
    navigate({ to: "/buscar", search: { q } });
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div
        className={`flex h-16 shrink-0 items-center border-b border-sidebar-border ${collapsed ? "justify-center px-2" : "justify-between px-5"}`}
      >
        <Link
          to="/"
          className="flex min-w-0 items-center gap-3"
          aria-label="VerificaRacks, panel de control"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <ShieldCheck className="size-5" strokeWidth={1.8} aria-hidden="true" />
          </span>
          {!collapsed ? (
            <span className="min-w-0">
              <span className="block truncate text-[17px] font-semibold tracking-tight">
                VerificaRacks
              </span>
              <span className="block font-mono text-[9px] tracking-[0.12em] text-sidebar-muted uppercase">
                Capacidad con evidencia
              </span>
            </span>
          ) : null}
        </Link>
        <button
          className="icon-button shrink-0 text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Cerrar navegación"
        >
          <X className="size-5" />
        </button>
      </div>

      <div className={`py-4 ${collapsed ? "px-2" : "px-3"}`}>
        {!collapsed ? (
          <p className="mb-2 px-2 font-mono text-[9px] tracking-[0.16em] text-sidebar-muted uppercase">
            Espacio de trabajo
          </p>
        ) : null}
        <nav className="space-y-1" aria-label="Navegación principal">
          {primaryNavigation.map((item) => {
            const active = item.path === "/" ? pathname === "/" : pathname.startsWith(item.path);
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.label : undefined}
                className={`flex min-h-10 items-center rounded-md text-[13px] font-medium transition-colors ${collapsed ? "justify-center px-2" : "gap-3 px-3"} ${active ? "bg-sidebar-accent text-sidebar-foreground shadow-xs" : "text-sidebar-muted hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"}`}
              >
                <Icon
                  className={`size-[17px] shrink-0 ${active ? "text-accent" : ""}`}
                  strokeWidth={1.7}
                  aria-hidden="true"
                />
                {!collapsed ? <span className="truncate">{item.label}</span> : null}
              </Link>
            );
          })}
          <details
            className="mt-3"
            open={advancedNavigation.some((item) => pathname.startsWith(item.path))}
          >
            <summary
              className="flex min-h-9 cursor-pointer items-center rounded-md px-3 text-[11px] font-semibold text-sidebar-muted hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"
            >
              Herramientas avanzadas
            </summary>
            <div className="mt-1 space-y-1">
              {advancedNavigation.map((item) => {
                const active = pathname.startsWith(item.path);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed ? item.label : undefined}
                    className={`flex min-h-9 items-center rounded-md text-[12px] transition-colors ${collapsed ? "justify-center px-2" : "gap-3 pl-5 pr-3"} ${active ? "bg-sidebar-accent text-sidebar-foreground" : "text-sidebar-muted hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"}`}
                  >
                    <Icon className="size-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
                    {!collapsed ? <span className="truncate">{item.label}</span> : null}
                  </Link>
                );
              })}
            </div>
          </details>
        </nav>
      </div>

      <div className="mt-auto p-3">
        {!collapsed ? (
          <div className="mb-3 rounded-md border border-sidebar-border bg-sidebar-accent/50 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Database className="size-3.5 text-accent" aria-hidden="true" />
              Persistencia activa
            </div>
            <p className="mt-1.5 text-[11px] leading-5 text-sidebar-muted">
              Los fabricantes y documentos se guardan en una nube privada; IndexedDB conserva una
              copia local de los metadatos y archivos descargados.
            </p>
          </div>
        ) : null}
        <button
          className={`hidden min-h-9 w-full items-center rounded-md text-xs text-sidebar-muted transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground lg:flex ${collapsed ? "justify-center" : "gap-2 px-3"}`}
          onClick={() => setCollapsed((value) => !value)}
          aria-label={collapsed ? "Expandir navegación" : "Contraer navegación"}
        >
          {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
          {!collapsed ? <span>Contraer navegación</span> : null}
        </button>
        {!collapsed ? (
          <p className="mt-3 px-2 text-[10px] leading-4 text-sidebar-muted">
            Herramienta de apoyo. No sustituye proyecto ni revisión de un técnico competente.
          </p>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen" data-testid="app-shell" aria-busy={!hydrated}>
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 hidden transition-[width] lg:block ${collapsed ? "w-[76px]" : "w-[252px]"}`}
      >
        {sidebar}
      </aside>
      {mobileOpen ? (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 size-full bg-sidebar/70"
            onClick={() => setMobileOpen(false)}
            aria-label="Cerrar navegación"
          />
          <aside className="relative h-full w-[286px] shadow-xl">{sidebar}</aside>
        </div>
      ) : null}

      <div
        className={`min-h-screen transition-[padding] ${collapsed ? "lg:pl-[76px]" : "lg:pl-[252px]"}`}
      >
        <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-card/95 px-4 backdrop-blur md:px-6">
          <button
            className="icon-button lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir navegación"
          >
            <Menu className="size-5" />
          </button>
          <div className="hidden min-w-0 md:block">
            <p className="truncate text-sm font-semibold">{current.label}</p>
            <p className="font-mono text-[9px] tracking-wider text-muted-foreground uppercase">
              VerificaRacks / catálogo técnico
            </p>
          </div>
          <form
            onSubmit={submitSearch}
            className="ml-auto flex w-full max-w-md items-center gap-2"
            role="search"
          >
            <label htmlFor="global-search" className="sr-only">
              Buscar en todo el catálogo
            </label>
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="global-search"
                name="q"
                className="input-field h-9 pr-3 pl-9"
                placeholder="Fabricante, modelo, documento, referencia…"
              />
            </div>
            <button type="submit" className="button-secondary hidden sm:inline-flex">
              Buscar
            </button>
          </form>
          <span className="hidden shrink-0 items-center gap-2 rounded-full bg-success px-2.5 py-1 text-[10px] font-semibold text-success-foreground xl:flex">
            <span className="size-1.5 rounded-full bg-success-foreground" /> Cloud conectado
          </span>
        </header>
        <main className="print-full mx-auto max-w-[1600px] p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
