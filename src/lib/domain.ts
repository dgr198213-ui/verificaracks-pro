import { z } from "zod";

// PostgreSQL accepts UUIDs without a version nibble; seeded demo IDs use that valid form.
export const databaseIdSchema = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "Identificador no válido",
  );

export type JsonRecord = Record<string, unknown>;
export type SerializableValue =
  string | number | boolean | null | SerializableValue[] | { [key: string]: SerializableValue };
export type CatalogRecord = Record<string, SerializableValue> & { id: string };

export type CatalogEntity =
  | "manufacturers"
  | "system_families"
  | "manufacturer_systems"
  | "components"
  | "technical_documents"
  | "evidence_sources"
  | "load_tables"
  | "data_conflicts";

export type FieldKind = "text" | "textarea" | "number" | "date" | "json" | "select" | "relation";

export interface EntityField {
  key: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  relation?: CatalogEntity;
  options?: string[];
  placeholder?: string;
  help?: string;
}

export interface EntityConfig {
  title: string;
  singular: string;
  description: string;
  fields: EntityField[];
  columns: { key: string; label: string }[];
}

const manufacturerFields: EntityField[] = [
  {
    key: "brand_name",
    label: "Marca",
    kind: "text",
    required: true,
    placeholder: "Nombre comercial",
  },
  { key: "legal_name", label: "Razón social", kind: "text" },
  { key: "country", label: "País", kind: "text" },
  { key: "website", label: "Sitio web", kind: "text", placeholder: "https://…" },
  { key: "contact", label: "Contacto", kind: "text" },
  {
    key: "verification_status",
    label: "Estado de verificación",
    kind: "select",
    options: ["pendiente", "en_revision", "verificado"],
    required: true,
  },
  { key: "notes", label: "Notas", kind: "textarea" },
];

/**
 * Vocabulario único de estados de fiabilidad (alineado con GSA Knowledge v1.0, documento 05).
 * Solo "verificado" cuenta como dato verificado: el resto nunca puede presentarse como capacidad autorizada.
 */
export const VERIFICATION_STATUSES = [
  { value: "pendiente", label: "Pendiente", description: "Faltan datos, contraste o revisión." },
  {
    value: "en_revision",
    label: "En revisión",
    description: "Una persona competente lo está comprobando.",
  },
  {
    value: "documentado_no_validado",
    label: "Documentado, no validado",
    description: "Aparece en una fuente identificada, pero no se ha evaluado su aplicabilidad.",
  },
  {
    value: "verificado",
    label: "Verificado",
    description:
      "Comprobado por persona competente frente a fuente primaria y dentro de un alcance definido.",
  },
  {
    value: "contradictorio",
    label: "Contradictorio",
    description: "Existen fuentes incompatibles o discrepancias sin resolver.",
  },
  {
    value: "estimado",
    label: "Estimado",
    description:
      "Aproximado o calculado con hipótesis expresas; no equivale a capacidad autorizada.",
  },
  {
    value: "rechazado",
    label: "Rechazado",
    description: "Se ha determinado que el dato es erróneo o no aplicable.",
  },
] as const;

export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number]["value"];

export const VERIFICATION_STATUS_VALUES: readonly string[] = VERIFICATION_STATUSES.map(
  (status) => status.value,
);

export function isVerifiedStatus(value: unknown): boolean {
  return value === "verificado";
}

export function verificationStatusLabel(value: string): string {
  return (
    VERIFICATION_STATUSES.find((status) => status.value === value)?.label ??
    value.replaceAll("_", " ")
  );
}

/** Estados documentales (GSA Knowledge v1.0, documento 04). Independientes del estado de fiabilidad. */
export const DOCUMENT_STATUSES = [
  { value: "pendiente_revision", label: "Pendiente de revisión" },
  { value: "original_conservado", label: "Original conservado" },
  { value: "copia_de_trabajo", label: "Copia de trabajo" },
  { value: "derivado", label: "Derivado" },
  { value: "sustituido", label: "Sustituido" },
  { value: "duplicado_confirmado", label: "Duplicado confirmado" },
] as const;

export const DOCUMENT_STATUS_VALUES: readonly string[] = DOCUMENT_STATUSES.map(
  (status) => status.value,
);

/** Estados de una contradicción entre fuentes. Una contradicción abierta mantiene visibles ambos valores. */
export const CONFLICT_STATUSES = [
  { value: "abierta", label: "Abierta" },
  { value: "en_analisis", label: "En análisis" },
  { value: "resuelta", label: "Resuelta" },
] as const;

export const CONFLICT_STATUS_VALUES: readonly string[] = CONFLICT_STATUSES.map(
  (status) => status.value,
);

const statusField: EntityField = {
  key: "verification_status",
  label: "Estado de fiabilidad",
  kind: "select",
  options: [...VERIFICATION_STATUS_VALUES],
  help: "Solo «verificado» se considera dato verificado. «Contradictorio» y «estimado» nunca se presentan como capacidad autorizada.",
  required: true,
};

export const ENTITY_CONFIG: Record<CatalogEntity, EntityConfig> = {
  manufacturers: {
    title: "Fabricantes y proveedores",
    singular: "fabricante",
    description:
      "Registros de empresas que operan en España, con su estado de verificación y procedencia.",
    fields: manufacturerFields,
    columns: [
      { key: "brand_name", label: "Marca" },
      { key: "country", label: "País" },
      { key: "verification_status", label: "Estado" },
      { key: "notes", label: "Alcance del registro" },
    ],
  },
  system_families: {
    title: "Familias de sistemas",
    singular: "familia",
    description: "Clasificación extensible y método de carga o adaptador de cálculo asociado.",
    fields: [
      { key: "code", label: "Código", kind: "text", required: true, placeholder: "APR" },
      { key: "name", label: "Nombre", kind: "text", required: true },
      { key: "description", label: "Descripción", kind: "textarea", required: true },
      { key: "load_method", label: "Método de carga / cálculo", kind: "textarea", required: true },
      {
        key: "calculation_adapter",
        label: "Adaptador de cálculo",
        kind: "text",
        help: "Vacío = modo documental. apr-prelim = módulo APR preliminar.",
      },
    ],
    columns: [
      { key: "code", label: "Código" },
      { key: "name", label: "Familia" },
      { key: "load_method", label: "Método" },
      { key: "calculation_adapter", label: "Motor" },
    ],
  },
  manufacturer_systems: {
    title: "Modelos y series",
    singular: "sistema / modelo",
    description:
      "Denominaciones comerciales vinculadas a un fabricante y una familia, sin trasladar datos entre marcas.",
    fields: [
      {
        key: "manufacturer_id",
        label: "Fabricante",
        kind: "relation",
        relation: "manufacturers",
        required: true,
      },
      {
        key: "family_id",
        label: "Familia",
        kind: "relation",
        relation: "system_families",
        required: true,
      },
      { key: "commercial_name", label: "Denominación comercial", kind: "text", required: true },
      { key: "model_series", label: "Modelo / serie", kind: "text" },
      {
        key: "status",
        label: "Estado",
        kind: "select",
        options: ["pendiente", "en_revision", "verificado", "descatalogado"],
        required: true,
      },
      { key: "notes", label: "Notas y alcance", kind: "textarea" },
    ],
    columns: [
      { key: "commercial_name", label: "Sistema" },
      { key: "manufacturer_id", label: "Fabricante" },
      { key: "family_id", label: "Familia" },
      { key: "model_series", label: "Modelo / serie" },
      { key: "status", label: "Estado" },
    ],
  },
  components: {
    title: "Componentes",
    singular: "componente",
    description:
      "Referencias, geometría y propiedades mecánicas con revisión y evidencia asociada.",
    fields: [
      {
        key: "manufacturer_id",
        label: "Fabricante",
        kind: "relation",
        relation: "manufacturers",
        required: true,
      },
      {
        key: "system_id",
        label: "Sistema / modelo",
        kind: "relation",
        relation: "manufacturer_systems",
      },
      {
        key: "component_type",
        label: "Tipo",
        kind: "select",
        options: [
          "larguero",
          "montante",
          "conector",
          "placa_base",
          "anclaje",
          "arriostramiento",
          "otro",
        ],
        required: true,
      },
      { key: "reference", label: "Referencia", kind: "text", required: true },
      { key: "revision", label: "Revisión", kind: "text", required: true },
      {
        key: "geometry",
        label: "Geometría (JSON)",
        kind: "json",
        required: true,
        placeholder: '{"length_mm": 2700}',
      },
      { key: "material", label: "Material", kind: "text" },
      {
        key: "mechanical_properties",
        label: "Propiedades mecánicas (JSON)",
        kind: "json",
        required: true,
        placeholder: '{"iy_cm4": 95, "wel_cm3": 35}',
      },
      {
        key: "source_id",
        label: "Fuente / evidencia",
        kind: "relation",
        relation: "evidence_sources",
      },
      statusField,
    ],
    columns: [
      { key: "reference", label: "Referencia" },
      { key: "component_type", label: "Tipo" },
      { key: "manufacturer_id", label: "Fabricante" },
      { key: "revision", label: "Rev." },
      { key: "source_id", label: "Evidencia" },
      { key: "verification_status", label: "Estado" },
    ],
  },
  technical_documents: {
    title: "Documentos técnicos",
    singular: "documento",
    description:
      "Fuentes documentales, revisiones, páginas y condiciones de uso. Se puede registrar una URL o referencia de archivo.",
    fields: [
      { key: "title", label: "Título", kind: "text", required: true },
      {
        key: "document_type",
        label: "Tipo",
        kind: "select",
        options: [
          "catálogo",
          "tabla de cargas",
          "manual",
          "ensayo",
          "certificado",
          "plano CAD",
          "documento de demostración",
          "otro",
        ],
        required: true,
      },
      { key: "manufacturer_id", label: "Fabricante", kind: "relation", relation: "manufacturers" },
      {
        key: "system_id",
        label: "Sistema / modelo",
        kind: "relation",
        relation: "manufacturer_systems",
      },
      { key: "issuer", label: "Emisor", kind: "text", required: true },
      { key: "revision", label: "Revisión", kind: "text", required: true },
      { key: "document_date", label: "Fecha", kind: "date" },
      { key: "page_count", label: "N.º de páginas", kind: "number" },
      { key: "url", label: "URL", kind: "text", placeholder: "https://…" },
      {
        key: "file_reference",
        label: "Referencia de archivo",
        kind: "text",
        help: "Ruta o identificador del archivo custodiado; no se sube el archivo en esta versión.",
      },
      {
        key: "master_location",
        label: "Ubicación maestra",
        kind: "text",
        help: "Carpeta o sistema donde se conserva el original. El original no se mueve, renombra ni convierte.",
      },
      {
        key: "sha256",
        label: "Hash SHA-256",
        kind: "text",
        placeholder: "64 caracteres hexadecimales",
        help: "Se obtiene con «sha256sum archivo.pdf». Identifica el contenido exacto del documento y es obligatorio para marcarlo como verificado.",
      },
      {
        key: "document_status",
        label: "Estado documental",
        kind: "select",
        options: [...DOCUMENT_STATUS_VALUES],
        help: "Situación del archivo (original, copia, sustituido…). No equivale al estado de fiabilidad.",
      },
      { key: "rights_usage", label: "Derechos y condiciones de uso", kind: "textarea" },
      statusField,
    ],
    columns: [
      { key: "title", label: "Documento" },
      { key: "document_type", label: "Tipo" },
      { key: "manufacturer_id", label: "Fabricante" },
      { key: "revision", label: "Revisión" },
      { key: "document_date", label: "Fecha" },
      { key: "document_status", label: "Estado documental" },
      { key: "verification_status", label: "Estado" },
    ],
  },
  evidence_sources: {
    title: "Fuentes y evidencias",
    singular: "evidencia",
    description:
      "Trazabilidad primaria: referencia, página, revisión, condiciones de aplicación y verificador.",
    fields: [
      { key: "reference", label: "Referencia documental", kind: "text", required: true },
      {
        key: "origin_type",
        label: "Origen",
        kind: "select",
        options: ["fabricante", "ensayo", "norma", "documento comercial", "demostración", "otro"],
        required: true,
      },
      { key: "document_id", label: "Documento", kind: "relation", relation: "technical_documents" },
      { key: "page", label: "Página / rango", kind: "text" },
      { key: "revision", label: "Revisión", kind: "text" },
      {
        key: "application_conditions",
        label: "Condiciones de aplicación",
        kind: "textarea",
        required: true,
      },
      { key: "verifier", label: "Verificador", kind: "text" },
      { key: "verified_at", label: "Fecha de verificación", kind: "date" },
      statusField,
    ],
    columns: [
      { key: "reference", label: "Referencia" },
      { key: "origin_type", label: "Origen" },
      { key: "document_id", label: "Documento" },
      { key: "page", label: "Página" },
      { key: "verifier", label: "Verificador" },
      { key: "verification_status", label: "Estado" },
    ],
  },
  load_tables: {
    title: "Tablas de cargas declaradas",
    singular: "registro de carga",
    description:
      "Valores declarados con unidad y alcance inequívocos. Nunca se presentan como cálculo independiente.",
    fields: [
      {
        key: "manufacturer_id",
        label: "Fabricante",
        kind: "relation",
        relation: "manufacturers",
        required: true,
      },
      {
        key: "system_id",
        label: "Sistema / modelo",
        kind: "relation",
        relation: "manufacturer_systems",
      },
      { key: "declared_value", label: "Valor declarado", kind: "number", required: true },
      {
        key: "capacity_unit",
        label: "Unidad",
        kind: "select",
        options: [
          "kg",
          "kg/nivel",
          "kg/vano",
          "kg/larguero",
          "kg/bastidor",
          "kg/canal",
          "kg/brazo",
          "kg/módulo",
          "kN",
          "kN/nivel",
          "kN/vano",
        ],
        required: true,
      },
      {
        key: "scope",
        label: "Alcance",
        kind: "select",
        options: [
          "por palé",
          "por nivel",
          "por vano",
          "por larguero",
          "por bastidor",
          "por canal",
          "por brazo",
          "por módulo",
          "por instalación",
        ],
        required: true,
      },
      {
        key: "configuration",
        label: "Configuración (JSON)",
        kind: "json",
        required: true,
        placeholder: '{"span_mm": 2700, "height_mm": 6000}',
      },
      {
        key: "conditions",
        label: "Condiciones de aplicación (JSON)",
        kind: "json",
        required: true,
        placeholder: '{"distribution": "uniforme"}',
      },
      {
        key: "document_id",
        label: "Documento fuente",
        kind: "relation",
        relation: "technical_documents",
      },
      { key: "source_id", label: "Evidencia", kind: "relation", relation: "evidence_sources" },
      { key: "revision", label: "Revisión", kind: "text", required: true },
      { key: "page", label: "Página", kind: "text" },
      { key: "source_date", label: "Fecha de fuente", kind: "date" },
      {
        key: "data_kind",
        label: "Naturaleza del dato",
        kind: "select",
        options: ["comercial", "ensayo", "demostración"],
        required: true,
      },
      statusField,
    ],
    columns: [
      { key: "manufacturer_id", label: "Fabricante" },
      { key: "declared_value", label: "Capacidad declarada" },
      { key: "scope", label: "Alcance" },
      { key: "configuration", label: "Configuración" },
      { key: "revision", label: "Rev. / página" },
      { key: "verification_status", label: "Estado" },
    ],
  },
  data_conflicts: {
    title: "Contradicciones entre fuentes",
    singular: "contradicción",
    description:
      "Datos con valores incompatibles según dos fuentes. Se conservan ambos valores visibles hasta que una persona competente la resuelva; nunca se elige uno por defecto.",
    fields: [
      {
        key: "subject",
        label: "Dato en conflicto",
        kind: "text",
        required: true,
        placeholder: "Ej.: tolerancia de verticalidad, clase 300A",
      },
      {
        key: "source_a_id",
        label: "Fuente A",
        kind: "relation",
        relation: "evidence_sources",
        required: true,
      },
      { key: "value_a", label: "Valor según la fuente A", kind: "text", required: true },
      {
        key: "source_b_id",
        label: "Fuente B",
        kind: "relation",
        relation: "evidence_sources",
        required: true,
      },
      { key: "value_b", label: "Valor según la fuente B", kind: "text", required: true },
      {
        key: "conflict_status",
        label: "Estado de la contradicción",
        kind: "select",
        options: [...CONFLICT_STATUS_VALUES],
        required: true,
      },
      {
        key: "resolution",
        label: "Resolución",
        kind: "textarea",
        help: "Obligatoria al marcarla como resuelta: qué valor prevalece y por qué.",
      },
      { key: "resolved_by", label: "Resuelta por", kind: "text" },
      { key: "resolved_at", label: "Fecha de resolución", kind: "date" },
    ],
    columns: [
      { key: "subject", label: "Dato" },
      { key: "value_a", label: "Valor A" },
      { key: "value_b", label: "Valor B" },
      { key: "conflict_status", label: "Estado" },
    ],
  },
};

export const VERSIONED_ENTITIES: CatalogEntity[] = [
  "components",
  "technical_documents",
  "load_tables",
];

export interface CatalogSnapshot {
  manufacturers: CatalogRecord[];
  system_families: CatalogRecord[];
  manufacturer_systems: CatalogRecord[];
  components: CatalogRecord[];
  technical_documents: CatalogRecord[];
  evidence_sources: CatalogRecord[];
  load_tables: CatalogRecord[];
  data_conflicts: CatalogRecord[];
  configurations: CatalogRecord[];
  calculation_runs: CatalogRecord[];
  calculation_checks: CatalogRecord[];
  audit_log: CatalogRecord[];
}

export function isCatalogEntity(value: string): value is CatalogEntity {
  return Object.prototype.hasOwnProperty.call(ENTITY_CONFIG, value);
}

export function recordText(record: CatalogRecord | undefined, key: string): string {
  const value = record?.[key];
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

export function recordNumber(record: CatalogRecord | undefined, key: string): number | null {
  const value = record?.[key];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function recordBoolean(record: CatalogRecord | undefined, key: string): boolean {
  return record?.[key] === true;
}

export function recordObject(record: CatalogRecord | undefined, key: string): JsonRecord {
  const value = record?.[key];
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as JsonRecord)
    : {};
}

export function relationLabel(records: CatalogRecord[] | undefined, id: string): string {
  if (!id) return "—";
  const record = records?.find((item) => item.id === id);
  if (!record) return "Registro no disponible";
  return (
    recordText(record, "brand_name") ||
    recordText(record, "commercial_name") ||
    recordText(record, "name") ||
    recordText(record, "title") ||
    recordText(record, "reference") ||
    record.id.slice(0, 8)
  );
}

export const catalogSearchSchema = z.object({
  q: z.string().default("").catch(""),
  status: z.string().default("").catch(""),
  manufacturer: z.string().default("").catch(""),
  family: z.string().default("").catch(""),
});

export type CatalogSearch = z.infer<typeof catalogSearchSchema>;

export function appMeta(title: string, description: string) {
  return [
    { title: `${title} · VerificaRacks` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · VerificaRacks` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ];
}
