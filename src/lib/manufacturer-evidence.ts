import {
  manufacturerParameterEvidenceSchema,
  type ManufacturerParameterEvidence,
} from "../engineering/core/evidence";
import {
  ENGINEERING_UNITS,
  type EngineeringUnitId,
} from "../engineering/core/units";
import type {
  EVIDENCE_ORIGINS,
  EVIDENCE_RIGHTS_SCOPES,
} from "../engineering/core/evidence";

export interface ManufacturerDocumentSource {
  id: string;
  manufacturerId: string;
  manufacturerName: string;
  title: string;
  revision: string;
  documentDate: string;
  sha256: string;
}

export interface ManufacturerParameterDraft {
  systemFamilyCode: string;
  systemModel: string;
  componentCode: string;
  parameterKey: string;
  parameterValue: string;
  unit: EngineeringUnitId | null;
  origin: (typeof EVIDENCE_ORIGINS)[number];
  sourcePage: string;
  applicationConditions: string;
  configurationJson: string;
  limitationsText: string;
  rightsScope: (typeof EVIDENCE_RIGHTS_SCOPES)[number];
  rightsNotes: string;
}

export function buildManufacturerParameterEvidence(
  source: ManufacturerDocumentSource,
  draft: ManufacturerParameterDraft,
  id: string,
  retrievedAt: string,
): ManufacturerParameterEvidence {
  const rawValue = draft.parameterValue.trim();
  if (!rawValue) throw new Error("Introduce un valor o texto de parámetro.");

  const numericValue = Number(rawValue);
  const isNumeric = Number.isFinite(numericValue);
  const parameterValue: number | string = isNumeric ? numericValue : rawValue;

  let configuration: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(draft.configurationJson.trim() || "{}");
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error("La configuración debe ser un objeto JSON.");
    }
    configuration = parsed as Record<string, unknown>;
  } catch (cause) {
    throw new Error(
      cause instanceof Error ? cause.message : "La configuración JSON no es válida.",
    );
  }

  const originalValue = draft.unit
    ? `${rawValue} ${ENGINEERING_UNITS[draft.unit].symbol}`
    : rawValue;

  return manufacturerParameterEvidenceSchema.parse({
    id,
    manufacturerId: source.manufacturerId,
    manufacturerName: source.manufacturerName,
    systemFamilyCode: draft.systemFamilyCode,
    systemModel: draft.systemModel,
    componentCode: draft.componentCode,
    parameterKey: draft.parameterKey,
    parameterValue,
    unit: draft.unit,
    originalValue,
    origin: draft.origin,
    verificationStatus: "documented_not_validated",
    sourceDocumentId: source.id,
    sourceDocumentTitle: source.title,
    sourceRevision: source.revision || null,
    sourcePage: draft.sourcePage || null,
    sourceSha256: source.sha256 || null,
    sourceUrl: null,
    sourceDate: source.documentDate || null,
    retrievedAt,
    applicationConditions: draft.applicationConditions,
    configuration,
    limitations: draft.limitationsText
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean),
    rightsScope: draft.rightsScope,
    rightsNotes: draft.rightsNotes,
    verifiedBy: null,
    verifiedAt: null,
  });
}
