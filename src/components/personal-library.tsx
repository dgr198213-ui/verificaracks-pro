import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  Cloud,
  CloudOff,
  Download,
  FilePlus2,
  FileText,
  Factory,
  HardDrive,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { supabase } from "../integrations/supabase/client";
import {
  listLocalRecords,
  saveLocalFile,
  saveLocalRecord,
  getLocalFile,
  type LocalWorkspaceRecord,
} from "../lib/local-first/indexed-db";
import { PageHeader } from "./ui-kit";

const BUCKET = "manufacturer-documents";
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "csv",
  "png",
  "jpg",
  "jpeg",
  "tif",
  "tiff",
  "dwg",
  "dxf",
  "zip",
]);

type Manufacturer = { id: string; name: string; website: string; country: string; notes: string };
type TechnicalDocument = {
  id: string;
  manufacturerId: string;
  title: string;
  documentType: string;
  revision: string;
  documentDate: string;
  rightsUsage: string;
  fileName: string;
  filePath: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  createdAt: string;
  verificationStatus: string;
};
type Organization = { id: string; name: string };

function payloadOf<T>(record: LocalWorkspaceRecord): T {
  return record.payload as T;
}

function safeFileName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^\.+/, "")
    .slice(-160);
}

async function sha256(file: File): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, "0")).join("");
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function PersonalLibrary() {
  const [userId, setUserId] = useState("");
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [documents, setDocuments] = useState<TechnicalDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    let resolvedUserId = userId;
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const user = sessionData.session?.user;
      if (!user) throw new Error("Inicia sesión para abrir tu biblioteca personal.");
      setUserId(user.id);
      resolvedUserId = user.id;

      const { data: memberships, error: membershipError } = await supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", user.id)
        .eq("status", "active");
      if (membershipError) throw membershipError;
      const organizationIds = (memberships ?? []).map((item) => item.organization_id);
      if (organizationIds.length === 0) {
        setOrganization(null);
        setManufacturers([]);
        setDocuments([]);
        throw new Error("Primero crea tu espacio personal desde Cuenta y espacio de trabajo.");
      }

      const { data: organizations, error: organizationError } = await supabase
        .from("organizations")
        .select("id, name")
        .in("id", organizationIds);
      if (organizationError) throw organizationError;
      const activeOrganization = organizations?.[0];
      if (!activeOrganization) throw new Error("No se pudo resolver tu espacio de trabajo.");
      setOrganization(activeOrganization);

      const { data: cloudRows, error: recordsError } = await supabase
        .from("workspace_records")
        .select(
          "id, owner_id, organization_id, record_type, payload, local_updated_at, server_updated_at, deleted_at",
        )
        .eq("organization_id", activeOrganization.id)
        .in("record_type", ["manufacturer", "manufacturer_document"])
        .is("deleted_at", null)
        .order("server_updated_at", { ascending: false });

      if (recordsError) throw recordsError;
      const localRows: LocalWorkspaceRecord[] = (cloudRows ?? []).map((row) => ({
        id: row.id,
        userId: row.owner_id,
        organizationId: row.organization_id,
        recordType: row.record_type,
        payload: row.payload,
        createdAt: row.local_updated_at,
        updatedAt: row.local_updated_at,
        deletedAt: row.deleted_at,
        syncStatus: "synced",
      }));
      for (const row of localRows) await saveLocalRecord(row);
      const manufacturerRows = localRows.filter((row) => row.recordType === "manufacturer");
      const documentRows = localRows.filter((row) => row.recordType === "manufacturer_document");
      setManufacturers(
        manufacturerRows.map((row) => ({
          id: row.id,
          ...payloadOf<Omit<Manufacturer, "id">>(row),
        })),
      );
      setDocuments(
        documentRows.map((row) => ({
          id: row.id,
          ...payloadOf<Omit<TechnicalDocument, "id">>(row),
        })),
      );
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "No se pudo cargar la biblioteca.";
      if (resolvedUserId) {
        try {
          const localRows = await listLocalRecords(resolvedUserId);
          const manufacturerRows = localRows.filter(
            (row) => row.recordType === "manufacturer" && !row.deletedAt,
          );
          const documentRows = localRows.filter(
            (row) => row.recordType === "manufacturer_document" && !row.deletedAt,
          );
          setManufacturers(
            manufacturerRows.map((row) => ({
              id: row.id,
              ...payloadOf<Omit<Manufacturer, "id">>(row),
            })),
          );
          setDocuments(
            documentRows.map((row) => ({
              id: row.id,
              ...payloadOf<Omit<TechnicalDocument, "id">>(row),
            })),
          );
          setMessage(
            "Mostrando la copia local. Para subir o sincronizar documentos necesitas conexión.",
          );
        } catch {
          setError(message);
        }
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    void refresh();
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [refresh]);

  const visibleDocuments = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("es");
    if (!query) return documents;
    return documents.filter((document) => {
      const manufacturer = manufacturers.find((item) => item.id === document.manufacturerId);
      return `${document.title} ${document.fileName} ${document.documentType} ${manufacturer?.name ?? ""}`
        .toLocaleLowerCase("es")
        .includes(query);
    });
  }, [documents, manufacturers, search]);

  async function addManufacturer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || !organization || !online) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    if (!name) return;
    if (
      manufacturers.some(
        (item) => item.name.toLocaleLowerCase("es") === name.toLocaleLowerCase("es"),
      )
    ) {
      setError("Ese fabricante ya existe en tu biblioteca.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const payload = {
      name,
      website: String(form.get("website") ?? "").trim(),
      country: String(form.get("country") ?? "").trim(),
      notes: String(form.get("notes") ?? "").trim(),
      verificationStatus: "pendiente",
    };
    try {
      const { error: insertError } = await supabase.from("workspace_records").insert({
        id,
        organization_id: organization.id,
        owner_id: userId,
        record_type: "manufacturer",
        payload,
        local_updated_at: now,
      });
      if (insertError) throw insertError;
      await saveLocalRecord({
        id,
        userId,
        organizationId: organization.id,
        recordType: "manufacturer",
        payload,
        createdAt: now,
        updatedAt: now,
        syncStatus: "synced",
      });
      setManufacturers((current) =>
        [...current, { id, ...payload }].sort((a, b) => a.name.localeCompare(b.name, "es")),
      );
      event.currentTarget.reset();
      setMessage("Fabricante guardado en tu espacio privado.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el fabricante.");
    } finally {
      setBusy(false);
    }
  }

  async function addDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId || !organization || !online) return;
    const form = new FormData(event.currentTarget);
    const manufacturerId = String(form.get("manufacturerId") ?? "");
    const title = String(form.get("title") ?? "").trim();
    const file = selectedFile;
    if (!manufacturerId || !title || !file) {
      setError("Selecciona fabricante, título y archivo.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("El archivo supera el límite de 50 MB.");
      return;
    }
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED_EXTENSIONS.has(extension)) {
      setError("Formato no admitido. Usa PDF, Office, CSV, imagen, DWG, DXF o ZIP.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const filePath = `${userId}/${organization.id}/${id}/${safeFileName(file.name)}`;
    const mimeType = file.type || "application/octet-stream";
    let uploaded = false;
    try {
      const { error: uploadError } = await supabase.storage.from(BUCKET).upload(filePath, file, {
        contentType: mimeType,
        cacheControl: "3600",
        upsert: false,
      });
      if (uploadError) throw uploadError;
      uploaded = true;
      const payload: Omit<TechnicalDocument, "id"> = {
        manufacturerId,
        title,
        documentType: String(form.get("documentType") ?? "otro"),
        revision: String(form.get("revision") ?? "").trim(),
        documentDate: String(form.get("documentDate") ?? ""),
        rightsUsage: String(form.get("rightsUsage") ?? "").trim(),
        fileName: file.name,
        filePath,
        mimeType,
        sizeBytes: file.size,
        sha256: await sha256(file),
        createdAt: now,
        verificationStatus: "pendiente_revision",
      };
      const { error: insertError } = await supabase.from("workspace_records").insert({
        id,
        organization_id: organization.id,
        owner_id: userId,
        record_type: "manufacturer_document",
        payload,
        local_updated_at: now,
      });
      if (insertError) throw insertError;
      let localCopyAvailable = true;
      try {
        const localRecord: LocalWorkspaceRecord = {
          id,
          userId,
          organizationId: organization.id,
          recordType: "manufacturer_document",
          payload,
          createdAt: now,
          updatedAt: now,
          syncStatus: "synced",
        };
        await saveLocalRecord(localRecord);
        await saveLocalFile({
          id,
          userId,
          organizationId: organization.id,
          fileName: file.name,
          mimeType,
          blob: file,
          updatedAt: now,
        });
      } catch {
        localCopyAvailable = false;
      }
      setDocuments((current) => [{ id, ...payload }, ...current]);
      setSelectedFile(null);
      event.currentTarget.reset();
      setMessage(
        localCopyAvailable
          ? "Documento subido, vinculado al fabricante y guardado en la copia local de este dispositivo."
          : "Documento subido y vinculado en la nube privada. No se pudo guardar la copia local; descárgalo para conservarlo sin conexión.",
      );
    } catch (cause) {
      if (uploaded) await supabase.storage.from(BUCKET).remove([filePath]);
      setError(cause instanceof Error ? cause.message : "No se pudo adjuntar el documento.");
    } finally {
      setBusy(false);
    }
  }

  async function downloadDocument(item: TechnicalDocument) {
    setError("");
    try {
      let blob = await getLocalFile(userId, item.id);
      if (!blob) {
        if (!online)
          throw new Error(
            "Este archivo no está descargado en este dispositivo. Conéctate para guardarlo sin conexión.",
          );
        const { data, error: downloadError } = await supabase.storage
          .from(BUCKET)
          .download(item.filePath);
        if (downloadError) throw downloadError;
        blob = data;
        await saveLocalFile({
          id: item.id,
          userId,
          organizationId: organization?.id ?? "",
          fileName: item.fileName,
          mimeType: item.mimeType,
          blob,
          updatedAt: new Date().toISOString(),
        });
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = item.fileName;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo descargar el documento.");
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Espacio privado · documentación de fabricantes"
        title="Biblioteca personal"
        description="Registra fabricantes y adjunta sus catálogos, tablas de cargas, manuales, certificados y planos. Los documentos no se publican ni se comparten con otras cuentas."
        actions={
          <button
            className="button-secondary"
            onClick={() => void refresh()}
            disabled={loading || busy}
          >
            <RefreshCw className="size-4" /> Actualizar
          </button>
        }
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3 text-sm">
        <div className="flex items-center gap-2">
          {online ? (
            <Cloud className="size-4 text-success-foreground" />
          ) : (
            <CloudOff className="size-4 text-warning-foreground" />
          )}
          <span>
            {online
              ? "Conectado · almacenamiento privado en nube"
              : "Sin conexión · consulta de la copia local"}
          </span>
        </div>
        <span className="text-xs text-muted-foreground">
          {organization?.name ?? "Espacio no disponible"} · {manufacturers.length} fabricantes ·{" "}
          {documents.length} documentos
        </span>
      </div>
      {error ? (
        <div
          role="alert"
          className="mb-4 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {error}
        </div>
      ) : null}
      {message ? (
        <div
          role="status"
          className="mb-4 rounded-md border border-success/40 bg-success/5 p-3 text-sm"
        >
          {message}
        </div>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="panel p-5">
          <div className="mb-4 flex items-center gap-2">
            <Factory className="size-5 text-primary" />
            <h2 className="text-base font-semibold">Mis fabricantes</h2>
          </div>
          <form onSubmit={addManufacturer} className="grid gap-3 sm:grid-cols-2">
            <label className="field-label sm:col-span-2">
              Nombre comercial
              <input
                className="input-field mt-1"
                name="name"
                placeholder="Ej. fabricante o proveedor"
                required
                maxLength={160}
              />
            </label>
            <label className="field-label">
              País
              <input className="input-field mt-1" name="country" placeholder="España" />
            </label>
            <label className="field-label">
              Web
              <input
                className="input-field mt-1"
                name="website"
                type="url"
                placeholder="https://…"
              />
            </label>
            <label className="field-label sm:col-span-2">
              Notas
              <textarea
                className="input-field mt-1 min-h-20"
                name="notes"
                placeholder="Datos de contacto, observaciones…"
              />
            </label>
            <button
              className="button-primary sm:col-span-2"
              type="submit"
              disabled={busy || !online || !organization}
            >
              <Plus className="size-4" /> Añadir fabricante
            </button>
          </form>
          <div className="mt-5 space-y-2">
            {manufacturers.length === 0 ? (
              <p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
                Todavía no tienes fabricantes privados. Añade el primero para comenzar.
              </p>
            ) : (
              manufacturers.map((item) => (
                <div key={item.id} className="rounded-md border p-3">
                  <p className="font-medium">{item.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {[item.country, item.website].filter(Boolean).join(" · ") ||
                      "Sin datos complementarios"}{" "}
                    · Pendiente de revisión
                  </p>
                  {item.notes ? (
                    <p className="mt-2 text-xs leading-5 text-muted-foreground">{item.notes}</p>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </section>

        <section className="panel p-5">
          <div className="mb-4 flex items-center gap-2">
            <FilePlus2 className="size-5 text-primary" />
            <h2 className="text-base font-semibold">Adjuntar documentación</h2>
          </div>
          <form onSubmit={addDocument} className="space-y-3">
            <label className="field-label">
              Fabricante
              <select className="input-field mt-1" name="manufacturerId" required defaultValue="">
                <option value="" disabled>
                  Selecciona fabricante
                </option>
                {manufacturers.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-label">
              Título del documento
              <input
                className="input-field mt-1"
                name="title"
                placeholder="Catálogo técnico, tabla de cargas…"
                required
                maxLength={200}
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="field-label">
                Tipo
                <select className="input-field mt-1" name="documentType">
                  <option value="catálogo">Catálogo</option>
                  <option value="tabla de cargas">Tabla de cargas</option>
                  <option value="manual">Manual</option>
                  <option value="certificado">Certificado</option>
                  <option value="ensayo">Ensayo</option>
                  <option value="plano CAD">Plano CAD</option>
                  <option value="otro">Otro</option>
                </select>
              </label>
              <label className="field-label">
                Revisión
                <input className="input-field mt-1" name="revision" placeholder="Rev. / edición" />
              </label>
              <label className="field-label">
                Fecha del documento
                <input className="input-field mt-1" name="documentDate" type="date" />
              </label>
              <label className="field-label">
                Archivo
                <input
                  className="input-field mt-1"
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.tif,.tiff,.dwg,.dxf,.zip"
                  onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
                  required
                />
              </label>
            </div>
            <label className="field-label">
              Derechos y condiciones de uso
              <textarea
                className="input-field mt-1 min-h-20"
                name="rightsUsage"
                placeholder="Uso interno, autorización del fabricante, restricciones…"
              />
            </label>
            <p className="text-xs leading-5 text-muted-foreground">
              Máximo 50 MB. Se calcula SHA-256 para identificar el archivo. Se conserva el original
              tal como se adjunta; no se interpreta ni valida automáticamente.
            </p>
            <button
              className="button-primary w-full"
              type="submit"
              disabled={busy || !online || !organization || manufacturers.length === 0}
            >
              <FilePlus2 className="size-4" /> {busy ? "Guardando…" : "Subir y vincular documento"}
            </button>
          </form>
        </section>
      </div>

      <section className="panel mt-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div>
            <h2 className="font-semibold">Documentos guardados</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Metadatos sincronizados y archivos privados; los archivos descargados quedan
              disponibles en este dispositivo sin conexión.
            </p>
          </div>
          <input
            className="input-field h-9 max-w-xs"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar documento o fabricante…"
          />
        </div>
        {loading ? (
          <p className="p-6 text-sm text-muted-foreground">Cargando biblioteca…</p>
        ) : visibleDocuments.length === 0 ? (
          <div className="p-8 text-center">
            <FileText className="mx-auto size-7 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">No hay documentos todavía</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Adjunta el primer documento desde el formulario superior.
            </p>
          </div>
        ) : (
          <div className="divide-y">
            {visibleDocuments.map((item) => {
              const manufacturer = manufacturers.find((entry) => entry.id === item.manufacturerId);
              return (
                <div key={item.id} className="flex flex-wrap items-center gap-3 p-4">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-secondary">
                    <FileText className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {manufacturer?.name ?? "Fabricante no encontrado"} · {item.documentType} ·
                      Rev. {item.revision || "—"}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                      {item.fileName} · {formatSize(item.sizeBytes)} · SHA-256{" "}
                      {item.sha256.slice(0, 12)}…
                    </p>
                  </div>
                  <span className="rounded-full border px-2 py-1 text-[10px] text-muted-foreground">
                    Pendiente de revisión
                  </span>
                  <button className="button-secondary" onClick={() => void downloadDocument(item)}>
                    <Download className="size-4" /> Descargar
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
      <div className="mt-5 flex items-start gap-2 rounded-md border p-3 text-xs leading-5 text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" />
        <p>
          Los registros y archivos de esta biblioteca están aislados por usuario y organización
          mediante RLS. El estado «pendiente de revisión» no acredita la validez técnica de su
          contenido. Para trabajar desde otro dispositivo, inicia sesión con la misma cuenta; los
          archivos se descargan a la copia local cuando los abres.
        </p>
      </div>
      {!organization ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Configura tu espacio en{" "}
          <Link to="/cuenta" className="underline">
            Cuenta y espacio de trabajo
          </Link>
          .
        </p>
      ) : null}
      <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
        <HardDrive className="size-3.5" /> Copia local de metadatos y archivos descargados · nube
        privada para el original adjunto
      </div>
    </div>
  );
}
