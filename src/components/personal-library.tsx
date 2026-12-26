import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  Cloud,
  CloudOff,
  ClipboardCheck,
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
import {
  EVIDENCE_ORIGINS,
  EVIDENCE_RIGHTS_SCOPES,
  type ManufacturerParameterEvidence,
} from "../engineering/core/evidence";
import {
  beginManufacturerEvidenceReview,
  resolveManufacturerEvidenceReview,
  type EvidenceReviewDecision,
} from "../engineering/core/parameter-review";
import {
  ENGINEERING_UNITS,
  ENGINEERING_UNIT_IDS,
  type EngineeringUnitId,
} from "../engineering/core/units";
import { buildManufacturerParameterEvidence } from "../lib/manufacturer-evidence";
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
  const [parameterEvidence, setParameterEvidence] = useState<ManufacturerParameterEvidence[]>([]);
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);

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
        setParameterEvidence([]);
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
        .in("record_type", [
          "manufacturer",
          "manufacturer_document",
          "manufacturer_parameter_evidence",
        ])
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
      const parameterRows = localRows.filter(
        (row) => row.recordType === "manufacturer_parameter_evidence",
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
      setParameterEvidence(
        parameterRows.map((row) => payloadOf<ManufacturerParameterEvidence>(row)),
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
          const parameterRows = localRows.filter(
            (row) => row.recordType === "manufacturer_parameter_evidence" && !row.deletedAt,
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
          setParameterEvidence(
            parameterRows.map((row) => payloadOf<ManufacturerParameterEvidence>(row)),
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

  async function addParameterEvidence(event: FormEvent<HTMLFormElement>, item: TechnicalDocument) {
    event.preventDefault();
    if (!userId || !organization || !online) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const manufacturer = manufacturers.find((entry) => entry.id === item.manufacturerId);
    if (!manufacturer) {
      setError("No se encuentra el fabricante vinculado al documento.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");
    try {
      const unitValue = String(form.get("unit") ?? "").trim();
      const evidence = buildManufacturerParameterEvidence(
        {
          id: item.id,
          manufacturerId: item.manufacturerId,
          manufacturerName: manufacturer.name,
          title: item.title,
          revision: item.revision,
          documentDate: item.documentDate,
          sha256: item.sha256,
        },
        {
          systemFamilyCode: String(form.get("systemFamilyCode") ?? "").trim(),
          systemModel: String(form.get("systemModel") ?? "").trim(),
          componentCode: String(form.get("componentCode") ?? "").trim(),
          parameterKey: String(form.get("parameterKey") ?? "").trim(),
          parameterValue: String(form.get("parameterValue") ?? "").trim(),
          unit: unitValue ? (unitValue as EngineeringUnitId) : null,
          origin: String(
            form.get("origin") ?? "manufacturer_declaration",
          ) as (typeof EVIDENCE_ORIGINS)[number],
          sourcePage: String(form.get("sourcePage") ?? "").trim(),
          applicationConditions: String(form.get("applicationConditions") ?? "").trim(),
          configurationJson: String(form.get("configurationJson") ?? "{}"),
          limitationsText: String(form.get("limitationsText") ?? ""),
          rightsScope: String(
            form.get("rightsScope") ?? "unknown",
          ) as (typeof EVIDENCE_RIGHTS_SCOPES)[number],
          rightsNotes: String(form.get("rightsNotes") ?? "").trim(),
        },
        crypto.randomUUID(),
        new Date().toISOString(),
      );

      const { error: insertError } = await supabase.from("workspace_records").insert({
        id: evidence.id,
        organization_id: organization.id,
        owner_id: userId,
        record_type: "manufacturer_parameter_evidence",
        payload: evidence,
        local_updated_at: evidence.retrievedAt,
      });
      if (insertError) throw insertError;

      await saveLocalRecord({
        id: evidence.id,
        userId,
        organizationId: organization.id,
        recordType: "manufacturer_parameter_evidence",
        payload: evidence,
        createdAt: evidence.retrievedAt,
        updatedAt: evidence.retrievedAt,
        syncStatus: "synced",
      });
      setParameterEvidence((current) => [evidence, ...current]);
      setActiveDocumentId(null);
      formElement.reset();
      setMessage(
        "Parámetro guardado como documentado, no validado. No se utilizará en cálculos hasta completar la revisión técnica y de derechos.",
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo registrar el parámetro.");
    } finally {
      setBusy(false);
    }
  }

  async function persistParameterEvidenceUpdate(
    evidence: ManufacturerParameterEvidence,
  ): Promise<boolean> {
    if (!userId || !organization || !online) {
      throw new Error("Conéctate y accede a tu espacio para guardar la revisión.");
    }

    const now = new Date().toISOString();
    const { data: updatedRecord, error: updateError } = await supabase
      .from("workspace_records")
      .update({ payload: evidence, local_updated_at: now })
      .eq("id", evidence.id)
      .eq("organization_id", organization.id)
      .eq("owner_id", userId)
      .eq("record_type", "manufacturer_parameter_evidence")
      .select("id")
      .single();
    if (updateError) throw updateError;
    if (!updatedRecord) {
      throw new Error("No se encontró el registro autorizado para guardar la revisión.");
    }

    setParameterEvidence((current) =>
      current.map((entry) => (entry.id === evidence.id ? evidence : entry)),
    );

    try {
      await saveLocalRecord({
        id: evidence.id,
        userId,
        organizationId: organization.id,
        recordType: "manufacturer_parameter_evidence",
        payload: evidence,
        createdAt: evidence.retrievedAt,
        updatedAt: now,
        syncStatus: "synced",
      });
      return true;
    } catch {
      return false;
    }
  }

  async function startParameterEvidenceReview(entry: ManufacturerParameterEvidence) {
    if (!online || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const updated = beginManufacturerEvidenceReview(entry);
      const localSaved = await persistParameterEvidenceUpdate(updated);
      setMessage(
        localSaved
          ? "Revisión iniciada y guardada en la nube y en la copia local. Comprueba el dato contra el documento original."
          : "Revisión iniciada en la nube privada, pero no se pudo actualizar la copia local.",
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo iniciar la revisión.");
    } finally {
      setBusy(false);
    }
  }

  async function resolveParameterEvidenceReview(
    event: FormEvent<HTMLFormElement>,
    entry: ManufacturerParameterEvidence,
  ) {
    event.preventDefault();
    if (!online || busy) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const decision = String(form.get("decision") ?? "") as EvidenceReviewDecision;
    const reviewer = String(form.get("reviewer") ?? "").trim();
    const notes = String(form.get("reviewNotes") ?? "").trim();

    if (!["verified", "contradictory", "rejected"].includes(decision)) {
      setError("Selecciona una decisión de revisión.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");
    try {
      const updated = resolveManufacturerEvidenceReview(
        entry,
        decision,
        reviewer,
        new Date().toISOString(),
        notes,
      );
      const localSaved = await persistParameterEvidenceUpdate(updated);
      const decisionMessage =
        decision === "verified"
          ? "Parámetro verificado técnicamente. El permiso comercial continúa siendo un control independiente."
          : decision === "contradictory"
            ? "Contradicción registrada. El parámetro no puede utilizarse como evidencia verificada."
            : "Parámetro rechazado. El motivo queda registrado y no podrá utilizarse en cálculos.";
      setMessage(
        localSaved
          ? `${decisionMessage} Cambios guardados también en la copia local.`
          : `${decisionMessage} La nube está actualizada, pero falló la copia local.`,
      );
      formElement.reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo guardar la decisión.");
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
        description="Registra fabricantes y adjunta sus catálogos, tablas de cargas, manuales, certificados y
          planos. Los documentos no se publican ni se comparten con otras cuentas."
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
      <section className="panel mb-5 p-4">
        <h2 className="text-sm font-semibold">Orden recomendado para alimentar la biblioteca</h2>
        <ol className="mt-2 grid gap-2 text-xs leading-5 text-muted-foreground md:grid-cols-3">
          <li>
            <strong className="text-foreground">1. Fabricante.</strong> Regístralo una sola vez
            con su web y país.
          </li>
          <li>
            <strong className="text-foreground">2. Documento.</strong> Adjunta el archivo original
            y vincúlalo al fabricante.
          </li>
          <li>
            <strong className="text-foreground">3. Parámetros.</strong> Extrae cada dato indicando
            modelo, componente, unidad, página y condiciones; después inicia su revisión.
          </li>
        </ol>
        <p className="mt-3 rounded-md bg-muted/50 p-3 text-xs leading-5 text-muted-foreground">
          Importante: «Subir y vincular documento» conserva el Excel como un único archivo
          documental. No importa automáticamente sus filas ni crea fabricantes o parámetros. La
          importación estructurada de libros Excel todavía debe incorporarse.
        </p>
      </section>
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
          {documents.length} documentos · {parameterEvidence.length} parámetros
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
              const documentEvidence = parameterEvidence.filter(
                (entry) => entry.sourceDocumentId === item.id,
              );
              return (
                <div key={item.id} className="border-b last:border-b-0">
                  <div className="flex flex-wrap items-center gap-3 p-4">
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
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {documentEvidence.length} parámetros registrados
                      </p>
                    </div>
                    <span className="rounded-full border px-2 py-1 text-[10px] text-muted-foreground">
                      Pendiente de revisión
                    </span>
                    <button
                      className="button-secondary"
                      onClick={() =>
                        setActiveDocumentId((current) => (current === item.id ? null : item.id))
                      }
                      disabled={!online || busy}
                    >
                      <Plus className="size-4" /> Registrar parámetro
                    </button>
                    <button
                      className="button-secondary"
                      onClick={() => void downloadDocument(item)}
                    >
                      <Download className="size-4" /> Descargar
                    </button>
                  </div>
                  {activeDocumentId === item.id ? (
                    <form
                      onSubmit={(event) => void addParameterEvidence(event, item)}
                      className="grid gap-3 border-t bg-muted/20 p-4 md:grid-cols-2"
                    >
                      <p className="text-sm font-semibold md:col-span-2">
                        Nuevo parámetro · {item.title}
                      </p>
                      <label className="field-label">
                        Familia de sistema
                        <input
                          className="input-field mt-1"
                          name="systemFamilyCode"
                          placeholder="APR"
                          required
                        />
                      </label>
                      <label className="field-label">
                        Modelo o serie
                        <input className="input-field mt-1" name="systemModel" required />
                      </label>
                      <label className="field-label">
                        Código de componente
                        <input className="input-field mt-1" name="componentCode" required />
                      </label>
                      <label className="field-label">
                        Clave del parámetro
                        <input
                          className="input-field mt-1"
                          name="parameterKey"
                          placeholder="beam.inertia_y"
                          required
                        />
                      </label>
                      <label className="field-label">
                        Valor original
                        <input className="input-field mt-1" name="parameterValue" required />
                      </label>
                      <label className="field-label">
                        Unidad
                        <select className="input-field mt-1" name="unit" defaultValue="">
                          <option value="">Texto / sin unidad</option>
                          {ENGINEERING_UNIT_IDS.map((unit) => (
                            <option key={unit} value={unit}>
                              {ENGINEERING_UNITS[unit].symbol}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="field-label">
                        Página o tabla
                        <input
                          className="input-field mt-1"
                          name="sourcePage"
                          placeholder="14 / Tabla 3"
                        />
                      </label>
                      <label className="field-label">
                        Origen del dato
                        <select
                          className="input-field mt-1"
                          name="origin"
                          defaultValue="manufacturer_declaration"
                        >
                          {EVIDENCE_ORIGINS.map((origin) => (
                            <option key={origin} value={origin}>
                              {origin}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="field-label md:col-span-2">
                        Condiciones de aplicación
                        <textarea
                          className="input-field mt-1 min-h-16"
                          name="applicationConditions"
                          placeholder="Luz, apoyos, distribución, orientación, temperatura…"
                          required
                        />
                      </label>
                      <label className="field-label md:col-span-2">
                        Configuración (JSON)
                        <textarea
                          className="input-field mt-1 min-h-16 font-mono text-xs"
                          name="configurationJson"
                          defaultValue="{}"
                          required
                        />
                      </label>
                      <label className="field-label md:col-span-2">
                        Limitaciones (una por línea)
                        <textarea className="input-field mt-1 min-h-16" name="limitationsText" />
                      </label>
                      <label className="field-label">
                        Alcance de derechos
                        <select
                          className="input-field mt-1"
                          name="rightsScope"
                          defaultValue="unknown"
                        >
                          {EVIDENCE_RIGHTS_SCOPES.map((scope) => (
                            <option key={scope} value={scope}>
                              {scope}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="field-label">
                        Notas del permiso
                        <input
                          className="input-field mt-1"
                          name="rightsNotes"
                          placeholder="Referencia del permiso o condición aplicable"
                          required
                        />
                      </label>
                      <div className="flex flex-wrap gap-2 md:col-span-2">
                        <button className="button-primary" type="submit" disabled={busy || !online}>
                          Guardar parámetro
                        </button>
                        <button
                          className="button-secondary"
                          type="button"
                          onClick={() => setActiveDocumentId(null)}
                          disabled={busy}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>
      <section className="panel mt-5 overflow-hidden">
        <div className="border-b p-4">
          <h2 className="font-semibold">Parámetros documentados</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Valores capturados manualmente desde documentos. Permanecen como documentados, no
            validados, hasta su revisión técnica.
          </p>
        </div>
        {parameterEvidence.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">
            Todavía no has registrado parámetros de fabricante.
          </p>
        ) : (
          <div className="divide-y">
            {parameterEvidence.map((entry) => {
              const statusLabels: Record<string, string> = {
                documented_not_validated: "Documentado · no validado",
                in_review: "En revisión",
                verified: "Verificado técnicamente",
                contradictory: "Contradictorio · bloqueado",
                rejected: "Rechazado · bloqueado",
                estimated: "Estimación · no validada",
                pending: "Pendiente",
              };
              return (
                <div key={entry.id} className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">
                        {entry.parameterKey}: {entry.parameterValue}
                        {entry.unit ? ` ${ENGINEERING_UNITS[entry.unit].symbol}` : ""}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {entry.manufacturerName} · {entry.systemFamilyCode} · {entry.systemModel} ·{" "}
                        {entry.componentCode}
                      </p>
                    </div>
                    <span className="rounded-full border px-2 py-1 text-[10px] text-muted-foreground">
                      {statusLabels[entry.verificationStatus] ?? entry.verificationStatus}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {entry.sourceDocumentTitle} · Rev. {entry.sourceRevision ?? "—"} · pág.{" "}
                    {entry.sourcePage ?? "—"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    SHA-256 {entry.sourceSha256?.slice(0, 12) ?? "no disponible"}… · Derechos:{" "}
                    {entry.rightsScope}
                  </p>

                  {entry.verificationStatus === "documented_not_validated" ? (
                    <button
                      className="button-secondary"
                      type="button"
                      onClick={() => void startParameterEvidenceReview(entry)}
                      disabled={busy || !online}
                    >
                      <ClipboardCheck className="size-4" /> Iniciar revisión técnica
                    </button>
                  ) : null}

                  {entry.verificationStatus === "in_review" ? (
                    <form
                      className="grid gap-3 rounded-md border bg-muted/20 p-3"
                      onSubmit={(event) => void resolveParameterEvidenceReview(event, entry)}
                    >
                      <p className="text-sm font-semibold">Registrar resultado de la revisión</p>
                      <label className="field-label">
                        Revisor técnico
                        <input
                          className="input-field mt-1"
                          name="reviewer"
                          placeholder="Nombre del técnico que revisa"
                          autoComplete="name"
                          required
                        />
                      </label>
                      <label className="field-label">
                        Decisión
                        <select
                          className="input-field mt-1"
                          name="decision"
                          defaultValue=""
                          required
                        >
                          <option value="" disabled>
                            Selecciona resultado
                          </option>
                          <option value="verified">Verificado técnicamente</option>
                          <option value="contradictory">Contradictorio</option>
                          <option value="rejected">Rechazado</option>
                        </select>
                      </label>
                      <label className="field-label">
                        Criterio y comprobaciones realizadas
                        <textarea
                          className="input-field mt-1 min-h-20"
                          name="reviewNotes"
                          placeholder="Contraste de valor, unidad, modelo, revisión, página, condiciones y limitaciones…"
                          required
                        />
                      </label>
                      <button
                        className="button-primary justify-self-start"
                        type="submit"
                        disabled={busy || !online}
                      >
                        Guardar decisión de revisión
                      </button>
                    </form>
                  ) : null}

                  {entry.reviewedBy ? (
                    <div className="rounded-md border p-3 text-xs">
                      <p className="font-medium">
                        Revisión: {entry.reviewedBy} ·{" "}
                        {entry.reviewedAt
                          ? new Date(entry.reviewedAt).toLocaleString("es-ES")
                          : "fecha no disponible"}
                      </p>
                      {entry.reviewNotes ? (
                        <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                          {entry.reviewNotes}
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  {entry.verificationStatus === "verified" ? (
                    <p className="flex items-start gap-2 text-xs text-muted-foreground">
                      <ClipboardCheck className="mt-0.5 size-4 shrink-0" />
                      Validación técnica registrada. El uso comercial sigue bloqueado salvo que el
                      alcance de derechos lo autorice expresamente.
                    </p>
                  ) : null}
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
