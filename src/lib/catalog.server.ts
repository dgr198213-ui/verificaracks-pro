import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import {
  ENTITY_CONFIG,
  VERSIONED_ENTITIES,
  isCatalogEntity,
  type CatalogEntity,
  type CatalogRecord,
  type CatalogSnapshot,
  type EntityField,
  type JsonRecord,
} from "./domain";
import { validateConflict } from "./conflict-rules";
import { normalizeSha256 } from "./document-integrity";

type CatalogClient = SupabaseClient<Database>;
type CatalogTable = Parameters<CatalogClient["from"]>[0];

async function fetchTable(client: CatalogClient, table: string): Promise<CatalogRecord[]> {
  const { data, error } = await client
    .from(table as CatalogTable)
    .select("*")
    .order("created_at", { ascending: false })
    .limit(5000);
  if (error) throw new Error(`No se pudo consultar ${table}: ${error.message}`);
  return (data ?? []) as unknown as CatalogRecord[];
}

export async function fetchCatalogSnapshot(client: CatalogClient): Promise<CatalogSnapshot> {
  const [
    manufacturers,
    system_families,
    manufacturer_systems,
    technical_documents,
    evidence_sources,
    components,
    load_tables,
    data_conflicts,
    configurations,
    calculation_runs,
    calculation_checks,
    audit_log,
  ] = await Promise.all([
    fetchTable(client, "manufacturers"),
    fetchTable(client, "system_families"),
    fetchTable(client, "manufacturer_systems"),
    fetchTable(client, "technical_documents"),
    fetchTable(client, "evidence_sources"),
    fetchTable(client, "components"),
    fetchTable(client, "load_tables"),
    Promise.resolve([]),
    Promise.resolve([]),
    Promise.resolve([]),
    Promise.resolve([]),
    Promise.resolve([]),
  ]);
  return {
    manufacturers,
    system_families,
    manufacturer_systems,
    components,
    technical_documents,
    evidence_sources,
    load_tables,
    data_conflicts,
    configurations,
    calculation_runs,
    calculation_checks,
    audit_log,
  };
}

function normalizeField(field: EntityField, raw: unknown): string | number | JsonRecord | null {
  if (raw === undefined || raw === null || raw === "") {
    if (field.required) throw new Error(`El campo «${field.label}» es obligatorio.`);
    return field.kind === "json" ? {} : null;
  }

  if (field.kind === "number") {
    const value = typeof raw === "number" ? raw : Number(String(raw).replace(",", "."));
    if (!Number.isFinite(value) || value <= 0)
      throw new Error(`«${field.label}» debe ser un número mayor que cero.`);
    return value;
  }

  if (field.kind === "json") {
    let value: unknown = raw;
    if (typeof raw === "string") {
      try {
        value = JSON.parse(raw);
      } catch {
        throw new Error(`«${field.label}» no contiene JSON válido.`);
      }
    }
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      throw new Error(`«${field.label}» debe ser un objeto JSON.`);
    }
    return value as JsonRecord;
  }

  const value = String(raw).trim();
  if (field.required && !value) throw new Error(`El campo «${field.label}» es obligatorio.`);
  if (field.options && value && !field.options.includes(value)) {
    throw new Error(`El valor de «${field.label}» no está permitido.`);
  }
  if (field.key === "url" || field.key === "website") {
    if (value && !/^https?:\/\//i.test(value))
      throw new Error(`«${field.label}» debe comenzar por http:// o https://.`);
  }
  if (field.key === "sha256" && value) {
    const normalized = normalizeSha256(value);
    if (!normalized) {
      throw new Error(`«${field.label}» debe ser un SHA-256 válido (64 caracteres hexadecimales).`);
    }
    return normalized;
  }
  return value || null;
}

async function validateVerification(
  client: CatalogClient,
  entity: CatalogEntity,
  payload: JsonRecord,
) {
  if (payload["verification_status"] !== "verificado") return;
  if (payload["is_demo"] === true || payload["data_kind"] === "demostración") {
    throw new Error("Un dato ficticio de demostración no puede marcarse como verificado.");
  }

  if (entity === "evidence_sources") {
    const required = [
      "document_id",
      "page",
      "revision",
      "verifier",
      "verified_at",
      "application_conditions",
    ];
    if (required.some((key) => !payload[key])) {
      throw new Error(
        "Una evidencia verificada necesita documento, página, revisión, condiciones, verificador y fecha.",
      );
    }
    return;
  }

  if (entity === "technical_documents") {
    if (
      !payload["document_date"] ||
      !payload["rights_usage"] ||
      !payload["sha256"] ||
      (!payload["url"] && !payload["file_reference"])
    ) {
      throw new Error(
        "Un documento verificado necesita fecha, derechos de uso, una URL o referencia de archivo y su hash SHA-256.",
      );
    }
    return;
  }

  if (entity === "components" || entity === "load_tables") {
    if (!payload["source_id"] || !payload["revision"]) {
      throw new Error("Un dato técnico verificado necesita evidencia y revisión.");
    }
    if (
      entity === "load_tables" &&
      (!payload["document_id"] || !payload["page"] || !payload["source_date"])
    ) {
      throw new Error("Una carga verificada necesita documento, página y fecha de fuente.");
    }
    const { data, error } = await client
      .from("evidence_sources")
      .select("*")
      .eq("id", String(payload["source_id"]))
      .maybeSingle();
    if (error || !data) throw new Error("La evidencia indicada no existe.");
    if (
      data.verification_status !== "verificado" ||
      !data.verifier ||
      !data.page ||
      !data.revision
    ) {
      throw new Error(
        "La evidencia debe estar verificada e incluir verificador, página y revisión.",
      );
    }
  }
}

export async function saveRecord(entityName: string, id: string | undefined, values: JsonRecord) {
  if (!isCatalogEntity(entityName)) throw new Error("Entidad de catálogo no válida.");
  const entity = entityName;
  throw new Error("El catálogo compartido está en modo lectura. La publicación y edición requieren permisos de administración.");
  const payload: JsonRecord = {};
  for (const field of ENTITY_CONFIG[entity].fields) {
    const normalized = normalizeField(field, values[field.key]);
    if (normalized !== null || !field.required) payload[field.key] = normalized;
  }
  if (entity === "data_conflicts") {
    const problem = validateConflict(payload);
    if (problem) throw new Error(problem);
  }
  await validateVerification(client, entity, payload);

  const versioned = VERSIONED_ENTITIES.includes(entity);
  if (id && versioned) {
    payload["supersedes_id"] = id;
  }
  if (entity !== "evidence_sources") payload["updated_at"] = new Date().toISOString();

  const query =
    id && !versioned
      ? client
          .from(entity)
          .update(payload as never)
          .eq("id", id)
      : client.from(entity).insert(payload as never);
  const { data, error } = await query.select("*").single();
  if (error) throw new Error(`No se pudo guardar el registro: ${error.message}`);
  return { record: data as CatalogRecord, versionedCopy: Boolean(id && versioned) };
}

export async function deleteRecord(entityName: string, id: string) {
  if (!isCatalogEntity(entityName)) throw new Error("Entidad de catálogo no válida.");
  const client = supabaseAdmin;
  const { error } = await client.from(entityName).delete().eq("id", id);
  if (error)
    throw new Error(`No se pudo eliminar. Puede tener registros relacionados: ${error.message}`);
  return { deleted: true };
}

export async function importRecords(entityName: string, rows: JsonRecord[]) {
  if (!isCatalogEntity(entityName)) throw new Error("Entidad de catálogo no válida.");
  throw new Error("La importación del catálogo está reservada a administración.");
  const errors: { row: number; message: string }[] = [];
  let imported = 0;
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    if (!row) continue;
    try {
      await saveRecord(entityName, undefined, row);
      imported += 1;
    } catch (error) {
      errors.push({
        row: index + 1,
        message: error instanceof Error ? error.message : "Registro no válido.",
      });
    }
  }
  return { imported, errors };
}
