import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  CloudOff,
  Download,
  FileUp,
  FolderPlus,
  LockKeyhole,
  LogOut,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { supabase } from "../integrations/supabase/client";
import {
  enqueueSyncOperation,
  listLocalRecords,
  saveLocalRecord,
  type LocalWorkspaceRecord,
} from "../lib/local-first/indexed-db";
import { createJsonBackup, parseJsonBackup } from "../lib/local-first/backup";

export const Route = createFileRoute("/cuenta")({
  head: () => ({
    meta: [
      { title: "Cuenta y espacio de trabajo · VerificaRacks Pro" },
      {
        name: "description",
        content: "Cuenta personal, espacio de trabajo local y copias de seguridad.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AccountPage,
});

type Organization = { id: string; name: string; role: string };

function AccountPage() {
  const [user, setUser] = useState<{ id: string; email: string | undefined } | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authLoading, setAuthLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeOrganizationId, setActiveOrganizationId] = useState("");
  const [records, setRecords] = useState<LocalWorkspaceRecord[]>([]);
  const [online, setOnline] = useState(true);
  const [backupPassphrase, setBackupPassphrase] = useState("");
  const [importPassphrase, setImportPassphrase] = useState("");

  useEffect(() => {
    setOnline(navigator.onLine);
    const onlineHandler = () => setOnline(true);
    const offlineHandler = () => setOnline(false);
    window.addEventListener("online", onlineHandler);
    window.addEventListener("offline", offlineHandler);
    let active = true;
    try {
      void supabase.auth
        .getSession()
        .then(({ data, error: sessionError }) => {
          if (!active) return;
          if (sessionError) setError(sessionError.message);
          setUser(
            data.session?.user
              ? { id: data.session.user.id, email: data.session.user.email }
              : null,
          );
          setAuthLoading(false);
        })
        .catch((cause: unknown) => {
          if (!active) return;
          setError(
            cause instanceof Error ? cause.message : "No se pudo conectar con Supabase Auth.",
          );
          setAuthLoading(false);
        });
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!active) return;
        setUser(session?.user ? { id: session.user.id, email: session.user.email } : null);
      });
      return () => {
        active = false;
        data.subscription.unsubscribe();
        window.removeEventListener("online", onlineHandler);
        window.removeEventListener("offline", offlineHandler);
      };
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Configura la conexión de Supabase.");
      setAuthLoading(false);
      return () => {
        active = false;
        window.removeEventListener("online", onlineHandler);
        window.removeEventListener("offline", offlineHandler);
      };
    }
  }, []);

  const loadOrganizations = useCallback(async (userId: string) => {
    const { data: memberships, error: membershipError } = await supabase
      .from("organization_members")
      .select("organization_id, role")
      .eq("user_id", userId)
      .eq("status", "active");
    if (membershipError) throw membershipError;
    const ids = (memberships ?? []).map((membership) => membership.organization_id);
    if (ids.length === 0) {
      setOrganizations([]);
      setActiveOrganizationId("");
      return;
    }
    const { data: rows, error: organizationError } = await supabase
      .from("organizations")
      .select("id, name")
      .in("id", ids);
    if (organizationError) throw organizationError;
    const next = (rows ?? []).map((organization) => ({
      ...organization,
      role:
        memberships?.find((membership) => membership.organization_id === organization.id)?.role ??
        "viewer",
    }));
    setOrganizations(next);
    setActiveOrganizationId((current) =>
      next.some((item) => item.id === current) ? current : (next[0]?.id ?? ""),
    );
  }, []);

  useEffect(() => {
    if (!user) {
      setOrganizations([]);
      setRecords([]);
      setActiveOrganizationId("");
      return;
    }
    void loadOrganizations(user.id).catch((cause: unknown) => {
      setError(
        cause instanceof Error ? cause.message : "No se pudieron cargar las organizaciones.",
      );
    });
  }, [user, loadOrganizations]);

  const refreshRecords = useCallback(async () => {
    if (!user || !activeOrganizationId) {
      setRecords([]);
      return;
    }
    try {
      setRecords(await listLocalRecords(user.id, activeOrganizationId));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo abrir el almacenamiento local.",
      );
    }
  }, [user, activeOrganizationId]);

  useEffect(() => {
    void refreshRecords();
  }, [refreshRecords]);

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    try {
      if (authMode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: new URL(import.meta.env.BASE_URL, window.location.origin).toString(),
          },
        });
        if (authError) throw authError;
        if (!data.session || !data.user) {
          setMessage(
            "Cuenta creada. Revisa tu correo para confirmar la dirección antes de iniciar sesión.",
          );
        } else {
          setUser({ id: data.user.id, email: data.user.email });
          setMessage("Cuenta creada correctamente.");
        }
      } else {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (authError) throw authError;
        setUser({ id: data.user.id, email: data.user.email });
        setMessage("Sesión iniciada.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo completar la autenticación.");
    } finally {
      setBusy(false);
    }
  }

  async function createOrganization(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setBusy(true);
    setError("");
    setMessage("");
    const name = String(new FormData(event.currentTarget).get("organizationName") ?? "").trim();
    try {
      const { data: organization, error: createError } = await supabase
        .rpc("create_organization", { p_name: name })
        .single();
      if (createError) throw createError;
      if (!organization) throw new Error("La operación no devolvió la organización creada.");
      await loadOrganizations(user.id);
      setActiveOrganizationId(organization.id);
      setMessage("Espacio de trabajo creado.");
      event.currentTarget.reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo crear la organización.");
    } finally {
      setBusy(false);
    }
  }

  async function createLocalRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !activeOrganizationId) return;
    setBusy(true);
    setError("");
    const form = event.currentTarget;
    const values = new FormData(form);
    const now = new Date().toISOString();
    const record: LocalWorkspaceRecord = {
      id: crypto.randomUUID(),
      userId: user.id,
      organizationId: activeOrganizationId,
      recordType: "expediente",
      payload: {
        title: String(values.get("title") ?? "").trim(),
        notes: String(values.get("notes") ?? "").trim(),
      },
      createdAt: now,
      updatedAt: now,
      syncStatus: "pending",
    };
    try {
      await saveLocalRecord(record);
      await enqueueSyncOperation({
        id: crypto.randomUUID(),
        userId: user.id,
        organizationId: activeOrganizationId,
        recordId: record.id,
        operation: "upsert",
        queuedAt: now,
        attempts: 0,
      });
      form.reset();
      await refreshRecords();
      setMessage(
        "Registro guardado en este dispositivo. La sincronización remota aún no está activada.",
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el registro local.");
    } finally {
      setBusy(false);
    }
  }

  async function exportBackup() {
    if (!user) return;
    setBusy(true);
    setError("");
    try {
      const allRecords = await listLocalRecords(user.id);
      const json = await createJsonBackup(user.id, allRecords, backupPassphrase || undefined);
      const blob = new Blob([json], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "verificaracks-backup-" + new Date().toISOString().slice(0, 10) + ".json";
      anchor.click();
      URL.revokeObjectURL(url);
      setMessage("Copia JSON generada con " + allRecords.length + " registros.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo exportar la copia.");
    } finally {
      setBusy(false);
    }
  }

  async function importBackup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    const file = new FormData(event.currentTarget).get("backupFile") as File | null;
    if (!file) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const backup = await parseJsonBackup(
        await file.text(),
        user.id,
        importPassphrase || undefined,
      );
      const allowedOrganizations = new Set(organizations.map((organization) => organization.id));
      if (backup.records.some((record) => !allowedOrganizations.has(record.organizationId))) {
        throw new Error(
          "La copia incluye organizaciones en las que esta cuenta no tiene membresía activa.",
        );
      }
      const existingRecords = await listLocalRecords(user.id);
      const existingIds = new Set(existingRecords.map((record) => record.id));
      let importedCount = 0;
      let skippedCount = 0;
      for (const record of backup.records) {
        if (existingIds.has(record.id)) {
          skippedCount += 1;
          continue;
        }
        await saveLocalRecord({ ...record, deletedAt: record.deletedAt ?? null });
        importedCount += 1;
        if (record.syncStatus !== "synced") {
          await enqueueSyncOperation({
            id: crypto.randomUUID(),
            userId: user.id,
            organizationId: record.organizationId,
            recordId: record.id,
            operation: record.deletedAt ? "delete" : "upsert",
            queuedAt: new Date().toISOString(),
            attempts: 0,
          });
        }
      }
      await refreshRecords();
      setMessage(
        "Importación validada: " +
          importedCount +
          " registros restaurados; " +
          skippedCount +
          " duplicados omitidos para no sobrescribir datos locales.",
      );
      event.currentTarget.reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo importar la copia.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      setUser(null);
      setMessage("Sesión cerrada. Los datos locales se conservan en este dispositivo.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo cerrar la sesión.");
    } finally {
      setBusy(false);
    }
  }

  if (authLoading) {
    return (
      <main className="mx-auto flex min-h-screen max-w-3xl items-center justify-center p-6 text-sm text-muted-foreground">
        Comprobando sesión…
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-surface-subtle px-4 py-8 md:px-8">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Volver
        </Link>
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">VerificaRacks Pro · Cuenta</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Tu espacio de trabajo</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Datos locales por usuario, trabajo sin conexión y copias JSON portables. La
              sincronización en nube se activará en una fase posterior.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border bg-card px-3 py-2 text-xs">
            <CloudOff className="size-4" />
            {online ? "Con conexión" : "Sin conexión"}
          </div>
        </header>

        {error ? (
          <div
            className="mb-4 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
            role="alert"
          >
            {error}
          </div>
        ) : null}
        {message ? (
          <div
            className="mb-4 rounded-md border border-success/40 bg-success/5 p-3 text-sm"
            role="status"
          >
            {message}
          </div>
        ) : null}

        {!user ? (
          <section className="panel mx-auto max-w-md p-6 md:p-8">
            <div className="flex size-11 items-center justify-center rounded-md bg-accent text-accent-foreground">
              <ShieldCheck className="size-6" />
            </div>
            <h2 className="mt-5 text-xl font-semibold">
              {authMode === "login" ? "Iniciar sesión" : "Crear cuenta"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              La cuenta identifica tus datos y permite separar tu almacenamiento local del de otras
              personas.
            </p>
            <form className="mt-6 space-y-4" onSubmit={submitAuth}>
              <div>
                <label className="field-label" htmlFor="account-email">
                  Correo electrónico
                </label>
                <input
                  className="input-field"
                  id="account-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </div>
              <div>
                <label className="field-label" htmlFor="account-password">
                  Contraseña
                </label>
                <input
                  className="input-field"
                  id="account-password"
                  name="password"
                  type="password"
                  minLength={8}
                  autoComplete={authMode === "login" ? "current-password" : "new-password"}
                  required
                />
              </div>
              <button className="button-primary w-full" type="submit" disabled={busy}>
                <LockKeyhole className="size-4" />{" "}
                {busy ? "Procesando…" : authMode === "login" ? "Entrar" : "Crear cuenta"}
              </button>
            </form>
            <button
              className="mt-4 w-full text-sm text-muted-foreground underline underline-offset-4"
              onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}
            >
              {authMode === "login"
                ? "No tengo cuenta: registrarme"
                : "Ya tengo cuenta: iniciar sesión"}
            </button>
            <p className="mt-5 text-xs leading-5 text-muted-foreground">
              Si la confirmación por correo está activada en Supabase, deberás confirmar tu
              dirección antes de iniciar sesión.
            </p>
          </section>
        ) : (
          <>
            <section className="panel mb-6 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="eyebrow">Sesión individual</p>
                  <p className="mt-1 font-medium">{user.email}</p>
                  <p className="mt-1 font-mono text-[10px] text-muted-foreground">{user.id}</p>
                </div>
                <button className="button-secondary" onClick={signOut} disabled={busy}>
                  <LogOut className="size-4" /> Cerrar sesión
                </button>
              </div>
            </section>

            <section className="panel mb-6 p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Organizaciones</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Tus espacios de trabajo y sus permisos.
                  </p>
                </div>
              </div>
              {organizations.length > 0 ? (
                <div className="mb-4">
                  <label className="field-label" htmlFor="active-organization">
                    Espacio activo
                  </label>
                  <select
                    id="active-organization"
                    className="input-field"
                    value={activeOrganizationId}
                    onChange={(event) => setActiveOrganizationId(event.target.value)}
                  >
                    {organizations.map((organization) => (
                      <option key={organization.id} value={organization.id}>
                        {organization.name} · {organization.role}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <p className="mb-4 text-sm text-muted-foreground">
                  Todavía no perteneces a ninguna organización.
                </p>
              )}
              <form className="flex flex-col gap-2 sm:flex-row" onSubmit={createOrganization}>
                <input
                  className="input-field"
                  name="organizationName"
                  placeholder="Nombre de empresa o espacio personal"
                  minLength={2}
                  maxLength={160}
                  required
                />
                <button className="button-secondary shrink-0" type="submit" disabled={busy}>
                  <FolderPlus className="size-4" /> Crear espacio
                </button>
              </form>
            </section>

            {activeOrganizationId ? (
              <section className="panel mb-6 p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">Registros locales</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {records.length} registros en este dispositivo y organización.
                    </p>
                  </div>
                  <span className="rounded-full bg-warning/40 px-3 py-1 text-xs font-medium">
                    Pendiente de sincronización
                  </span>
                </div>
                <form
                  className="mb-5 grid gap-3 md:grid-cols-[1fr_2fr_auto]"
                  onSubmit={createLocalRecord}
                >
                  <input
                    className="input-field"
                    name="title"
                    placeholder="Título del expediente"
                    required
                    maxLength={160}
                  />
                  <input
                    className="input-field"
                    name="notes"
                    placeholder="Descripción breve o notas"
                    maxLength={2000}
                  />
                  <button className="button-primary" type="submit" disabled={busy}>
                    <Plus className="size-4" /> Guardar local
                  </button>
                </form>
                {records.length ? (
                  <ul className="divide-y">
                    {records.map((record) => {
                      const payload = record.payload as { title?: string; notes?: string };
                      return (
                        <li key={record.id} className="py-3">
                          <p className="text-sm font-medium">
                            {payload.title || "Registro sin título"}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {payload.notes || record.recordType} · {record.syncStatus}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                    Aún no hay registros locales en este espacio.
                  </p>
                )}
              </section>
            ) : null}

            <section className="panel p-5">
              <h2 className="text-lg font-semibold">Copias de seguridad JSON</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                La exportación incluye los registros locales de todas tus organizaciones. La
                importación valida la cuenta, la versión, la integridad y las membresías antes de
                restaurar.
              </p>
              <div className="mt-5 grid gap-6 md:grid-cols-2">
                <div>
                  <h3 className="text-sm font-semibold">Exportar</h3>
                  <label className="field-label mt-3" htmlFor="backup-passphrase">
                    Contraseña de cifrado (opcional)
                  </label>
                  <input
                    className="input-field"
                    id="backup-passphrase"
                    type="password"
                    minLength={12}
                    placeholder="Mínimo 12 caracteres"
                    value={backupPassphrase}
                    onChange={(event) => setBackupPassphrase(event.target.value)}
                  />
                  <button
                    className="button-primary mt-3 w-full"
                    onClick={exportBackup}
                    disabled={busy}
                  >
                    <Download className="size-4" /> Descargar copia JSON
                  </button>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Sin contraseña: JSON legible. Con contraseña: AES-256-GCM. Guarda la contraseña
                    por separado.
                  </p>
                </div>
                <form onSubmit={importBackup}>
                  <h3 className="text-sm font-semibold">Importar y restaurar</h3>
                  <label className="field-label mt-3" htmlFor="backup-file">
                    Archivo JSON
                  </label>
                  <input
                    className="input-field"
                    id="backup-file"
                    name="backupFile"
                    type="file"
                    accept=".json,application/json"
                    required
                  />
                  <label className="field-label mt-3" htmlFor="import-passphrase">
                    Contraseña si está cifrado
                  </label>
                  <input
                    className="input-field"
                    id="import-passphrase"
                    type="password"
                    value={importPassphrase}
                    onChange={(event) => setImportPassphrase(event.target.value)}
                  />
                  <button className="button-secondary mt-3 w-full" type="submit" disabled={busy}>
                    <FileUp className="size-4" /> Validar e importar
                  </button>
                </form>
              </div>
            </section>
          </>
        )}
        <footer className="mt-8 text-center text-xs leading-5 text-muted-foreground">
          El cierre de sesión no elimina los datos locales. La copia JSON es una vía de
          recuperación; todavía no sustituye a una sincronización remota ni a una política de backup
          gestionada.
        </footer>
      </div>
    </main>
  );
}
