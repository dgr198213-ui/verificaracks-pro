import {
  manufacturerParameterEvidenceSchema,
  type ManufacturerParameterEvidence,
} from "./evidence";

export type EvidenceReviewDecision = "verified" | "contradictory" | "rejected";

export function beginManufacturerEvidenceReview(
  evidence: ManufacturerParameterEvidence,
): ManufacturerParameterEvidence {
  if (evidence.verificationStatus !== "documented_not_validated") {
    throw new Error("Solo se puede iniciar la revisión de un parámetro documentado y no validado.");
  }

  return manufacturerParameterEvidenceSchema.parse({
    ...evidence,
    verificationStatus: "in_review",
    reviewedBy: null,
    reviewedAt: null,
    reviewNotes: null,
    verifiedBy: null,
    verifiedAt: null,
  });
}

export function resolveManufacturerEvidenceReview(
  evidence: ManufacturerParameterEvidence,
  decision: EvidenceReviewDecision,
  reviewer: string,
  reviewedAt: string,
  notes: string,
): ManufacturerParameterEvidence {
  if (evidence.verificationStatus !== "in_review") {
    throw new Error("El parámetro debe estar en revisión antes de emitir una decisión.");
  }

  const normalizedReviewer = reviewer.trim();
  const normalizedNotes = notes.trim();
  if (!normalizedReviewer) throw new Error("Identifica al revisor técnico.");
  if (!normalizedNotes) throw new Error("Documenta el criterio y las comprobaciones realizadas.");

  if (decision === "verified") {
    const missing: string[] = [];
    if (!evidence.sourceRevision) missing.push("revisión del documento");
    if (!evidence.sourcePage) missing.push("página o tabla");
    if (!evidence.sourceSha256) missing.push("hash SHA-256");
    if (typeof evidence.parameterValue === "number" && evidence.unit === null) {
      missing.push("unidad");
    }
    if (missing.length > 0) {
      throw new Error(`No se puede verificar: falta ${missing.join(", ")}.`);
    }
  }

  return manufacturerParameterEvidenceSchema.parse({
    ...evidence,
    verificationStatus: decision,
    reviewedBy: normalizedReviewer,
    reviewedAt,
    reviewNotes: normalizedNotes,
    verifiedBy: decision === "verified" ? normalizedReviewer : null,
    verifiedAt: decision === "verified" ? reviewedAt : null,
  });
}
