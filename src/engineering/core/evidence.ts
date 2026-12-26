import { z } from "zod";
import { databaseIdSchema } from "../../lib/domain";
import { ENGINEERING_UNIT_IDS } from "./units";

export const EVIDENCE_VERIFICATION_STATUSES = [
  "pending",
  "documented_not_validated",
  "in_review",
  "verified",
  "contradictory",
  "estimated",
  "rejected",
] as const;

export const EVIDENCE_ORIGINS = [
  "manufacturer_declaration",
  "test",
  "certificate",
  "calculation",
  "catalogue",
  "internal_assumption",
] as const;

export const EVIDENCE_RIGHTS_SCOPES = [
  "personal_professional_use",
  "internal_development",
  "commercial_saas_use_authorized",
  "redistribution_permitted",
  "unknown",
] as const;

const evidenceConfigurationSchema = z.record(z.string(), z.json());

export const manufacturerParameterEvidenceSchema = z
  .object({
    id: databaseIdSchema,
    manufacturerId: databaseIdSchema,
    manufacturerName: z.string().trim().min(1),
    systemFamilyCode: z.string().trim().min(2).max(32),
    systemModel: z.string().trim().min(1),
    componentCode: z.string().trim().min(1),
    parameterKey: z.string().trim().min(2),
    parameterValue: z.union([z.number().finite(), z.string().trim().min(1)]),
    unit: z.enum(ENGINEERING_UNIT_IDS).nullable(),
    originalValue: z.string().trim().min(1),
    origin: z.enum(EVIDENCE_ORIGINS),
    verificationStatus: z.enum(EVIDENCE_VERIFICATION_STATUSES),
    sourceDocumentId: z.string().trim().min(1),
    sourceDocumentTitle: z.string().trim().min(1),
    sourceRevision: z.string().trim().min(1).nullable(),
    sourcePage: z.string().trim().min(1).nullable(),
    sourceSha256: z
      .string()
      .regex(/^[a-f0-9]{64}$/i)
      .nullable(),
    sourceUrl: z.string().url().nullable(),
    sourceDate: z.string().date().nullable(),
    retrievedAt: z.string().datetime({ offset: true }),
    applicationConditions: z.string().trim().min(1),
    configuration: evidenceConfigurationSchema,
    limitations: z.array(z.string().trim().min(1)),
    rightsScope: z.enum(EVIDENCE_RIGHTS_SCOPES),
    rightsNotes: z.string().trim().min(1),
    verifiedBy: z.string().trim().min(1).nullable(),
    verifiedAt: z.string().datetime({ offset: true }).nullable(),
    reviewedBy: z.string().trim().min(1).nullable().default(null),
    reviewedAt: z.string().datetime({ offset: true }).nullable().default(null),
    reviewNotes: z.string().trim().min(1).nullable().default(null),
  })
  .superRefine((evidence, context) => {
    if (typeof evidence.parameterValue === "number" && evidence.unit === null) {
      context.addIssue({
        code: "custom",
        path: ["unit"],
        message: "Un parámetro numérico requiere unidad explícita.",
      });
    }

    if (evidence.verificationStatus === "verified") {
      const requiredForVerification: Array<keyof typeof evidence> = [
        "sourceRevision",
        "sourcePage",
        "sourceSha256",
        "verifiedBy",
        "verifiedAt",
        "reviewedBy",
        "reviewedAt",
        "reviewNotes",
      ];

      for (const field of requiredForVerification) {
        if (evidence[field] === null) {
          context.addIssue({
            code: "custom",
            path: [field],
            message: "Este campo es obligatorio para marcar la evidencia como verificada.",
          });
        }
      }
    }
  });

export type ManufacturerParameterEvidence = z.infer<typeof manufacturerParameterEvidenceSchema>;

export function canUseAsVerifiedEvidence(evidence: ManufacturerParameterEvidence): boolean {
  return (
    evidence.verificationStatus === "verified" &&
    evidence.sourceRevision !== null &&
    evidence.sourcePage !== null &&
    evidence.sourceSha256 !== null &&
    evidence.verifiedBy !== null &&
    evidence.verifiedAt !== null &&
    typeof evidence.reviewedBy === "string" &&
    typeof evidence.reviewedAt === "string" &&
    typeof evidence.reviewNotes === "string"
  );
}

export function canUseInCommercialCalculation(evidence: ManufacturerParameterEvidence): boolean {
  return (
    canUseAsVerifiedEvidence(evidence) &&
    (evidence.rightsScope === "commercial_saas_use_authorized" ||
      evidence.rightsScope === "redistribution_permitted")
  );
}

export function canRedistributeSourceContent(evidence: ManufacturerParameterEvidence): boolean {
  return evidence.rightsScope === "redistribution_permitted";
}
