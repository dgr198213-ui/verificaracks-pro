import { z } from "zod";
import { databaseIdSchema } from "../../lib/domain";
import { EVIDENCE_VERIFICATION_STATUSES } from "./evidence";
import { positiveQuantitySchemaFor } from "./quantities";

const positiveLength = positiveQuantitySchemaFor("length");
const positiveArea = positiveQuantitySchemaFor("area");
const positiveSectionModulus = positiveQuantitySchemaFor("volume");
const positiveSecondMoment = positiveQuantitySchemaFor("second_moment_of_area");

const effectiveSectionPropertiesSchema = z.object({
  method: z.string().trim().min(1),
  methodReference: z.string().trim().min(1).nullable(),
  effectiveArea: positiveArea,
  effectiveIy: positiveSecondMoment,
  effectiveIz: positiveSecondMoment,
  effectiveWelY: positiveSectionModulus,
  effectiveWelZ: positiveSectionModulus,
  sourceEvidenceIds: z.array(databaseIdSchema).min(1),
  verificationStatus: z.enum(EVIDENCE_VERIFICATION_STATUSES),
  verifiedBy: z.string().trim().min(1).nullable(),
  verifiedAt: z.string().datetime({ offset: true }).nullable(),
  limitations: z.array(z.string().trim().min(1)),
});

const perforationSchema = z.object({
  isPerforated: z.boolean(),
  patternCode: z.string().trim().min(1).nullable(),
  pitch: positiveLength.nullable(),
  holeWidth: positiveLength.nullable(),
  holeHeight: positiveLength.nullable(),
  sourceEvidenceIds: z.array(databaseIdSchema),
});

export const structuralSectionSchema = z
  .object({
    id: databaseIdSchema,
    sectionCode: z.string().trim().min(1),
    manufacturerId: databaseIdSchema.nullable(),
    materialId: databaseIdSchema,
    familyCode: z.string().trim().min(2),
    shapeFamily: z.enum([
      "cold_formed_open",
      "cold_formed_closed",
      "hot_rolled",
      "hollow",
      "built_up",
      "other",
    ]),
    dimensions: z.record(z.string(), positiveLength),
    grossArea: positiveArea.nullable(),
    iy: positiveSecondMoment.nullable(),
    iz: positiveSecondMoment.nullable(),
    welY: positiveSectionModulus.nullable(),
    welZ: positiveSectionModulus.nullable(),
    avY: positiveArea.nullable(),
    avZ: positiveArea.nullable(),
    torsionalConstant: positiveSecondMoment.nullable(),
    perforation: perforationSchema.nullable(),
    requiresEffectiveProperties: z.boolean(),
    effectiveProperties: effectiveSectionPropertiesSchema.nullable(),
    sourceEvidenceIds: z.array(databaseIdSchema).min(1),
    verificationStatus: z.enum(EVIDENCE_VERIFICATION_STATUSES),
    verifiedBy: z.string().trim().min(1).nullable(),
    verifiedAt: z.string().datetime({ offset: true }).nullable(),
    notes: z.string(),
  })
  .superRefine((section, context) => {
    if (section.perforation?.isPerforated) {
      const perforation = section.perforation;
      if (
        perforation.patternCode === null ||
        perforation.pitch === null ||
        perforation.holeWidth === null ||
        perforation.holeHeight === null ||
        perforation.sourceEvidenceIds.length === 0
      ) {
        context.addIssue({
          code: "custom",
          path: ["perforation"],
          message: "Un perfil perforado requiere patrón, paso, dimensiones de hueco y evidencia.",
        });
      }
    }

    if (section.requiresEffectiveProperties && section.effectiveProperties === null) {
      context.addIssue({
        code: "custom",
        path: ["effectiveProperties"],
        message: "La sección requiere propiedades eficaces trazables.",
      });
    }
  });

export type StructuralSection = z.infer<typeof structuralSectionSchema>;

export function canUseSectionInCalculation(section: StructuralSection): boolean {
  const hasGrossProperties =
    section.grossArea !== null &&
    section.iy !== null &&
    section.iz !== null &&
    section.welY !== null &&
    section.welZ !== null &&
    section.avY !== null &&
    section.avZ !== null;

  const effectiveProperties = section.effectiveProperties;
  const hasRequiredEffectiveProperties =
    !section.requiresEffectiveProperties ||
    (effectiveProperties !== null &&
      effectiveProperties.verificationStatus === "verified" &&
      effectiveProperties.sourceEvidenceIds.length > 0 &&
      effectiveProperties.verifiedBy !== null &&
      effectiveProperties.verifiedAt !== null);

  return (
    section.verificationStatus === "verified" &&
    hasGrossProperties &&
    hasRequiredEffectiveProperties &&
    section.sourceEvidenceIds.length > 0 &&
    section.verifiedBy !== null &&
    section.verifiedAt !== null
  );
}
