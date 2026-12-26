import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { getSiteAccess, unlockSite } from "../lib/gate.functions";

export const Route = createFileRoute("/unlock")({
  loader: () => getSiteAccess(),
  head: () => ({
    meta: [
      { title: "Acceso interno · VerificaRacks" },
      { name: "description", content: "Acceso compartido a la herramienta interna VerificaRacks." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Acceso interno · VerificaRacks" },
      {
        property: "og:description",
        content: "Acceso compartido a la herramienta interna VerificaRacks.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: UnlockPage,
});

function UnlockPage() {
  const access = Route.useLoaderData();
  const router = useRouter();
  const unlock = useServerFn(unlockSite);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    try {
      const result = await unlock({ data: { password } });
      if (!result.ok) {
        setError(
          result.configured
            ? "La contraseña no es correcta."
            : "El acceso todavía no está configurado.",
        );
        return;
      }
      await router.navigate({ to: "/" });
    } catch {
      setError("No se pudo comprobar el acceso. Vuelve a intentarlo.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-subtle px-4 py-10">
      <section className="panel w-full max-w-md p-7 md:p-8" aria-labelledby="unlock-title">
        <div className="flex size-11 items-center justify-center rounded-md bg-accent text-accent-foreground">
          <ShieldCheck className="size-6" aria-hidden="true" />
        </div>
        <p className="eyebrow mt-6">VerificaRacks · herramienta interna</p>
        <h1 id="unlock-title" className="mt-2 text-2xl font-semibold tracking-tight">
          Acceso compartido
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Introduce la contraseña de oficina para consultar el catálogo, los cálculos y la
          trazabilidad.
        </p>
        {access.configured ? (
          <form className="mt-6" onSubmit={submit}>
            <label className="field-label" htmlFor="site-password">
              Contraseña de acceso
            </label>
            <input
              id="site-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              autoFocus
              className="input-field"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "unlock-error" : undefined}
            />
            {error ? (
              <p id="unlock-error" role="alert" className="mt-2 text-xs text-destructive">
                {error}
              </p>
            ) : null}
            <button type="submit" className="button-primary mt-5 w-full" disabled={pending}>
              <LockKeyhole className="size-4" aria-hidden="true" />
              {pending ? "Comprobando…" : "Entrar en VerificaRacks"}
            </button>
          </form>
        ) : (
          <div className="mt-6 rounded-md border border-warning/60 bg-warning/30 p-4" role="status">
            <h2 className="text-sm font-semibold">Acceso pendiente de configuración</h2>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              La persona responsable debe añadir SITE_PASSWORD en Project Settings → Secrets. Hasta
              entonces, el contenido interno permanece bloqueado.
            </p>
          </div>
        )}
        <p className="mt-5 text-center text-xs text-muted-foreground">
          \n ¿Tienes cuenta personal?{" "}
          <Link to="/cuenta" className="font-medium text-primary underline underline-offset-4">
            Accede a tu espacio de trabajo
          </Link>
          .\n{" "}
        </p>
        \n{" "}
        <p className="mt-6 text-[11px] leading-5 text-muted-foreground">
          La sesión desbloqueada se conserva durante siete días en este navegador. Esta contraseña
          compartida no identifica a cada persona usuaria.
        </p>
      </section>
    </main>
  );
}
