import { z } from "zod";
import { databaseIdSchema } from "../../lib/domain";
import { EVIDENCE_VERIFICATION_STATUSES } from "./evidence";
import { positiveQuantitySchemaFor, quantitySchemaFor } from "./quantities";
import { convertUnit, type EngineeringQuantity } from "./units";

const positiveStress = positiveQuantitySchemaFor("stress");
const positiveLength = positiveQuantitySchemaFor("length");
const positiveDensity = positiveQuantitySchemaFor("density");

export const structuralMaterialSchema = z
  .object({
    id: databaseIdSchema,
    designation: z.string().trim().min(1),
    grade: z.string().trim().min(1).nullable(),
    materialType: z.enum(["structural_steel", "stainless_steel", "aluminium", "other"]),
    productStandard: z.string().trim().min(1).nullable(),
    productStandardEdition: z.string().trim().min(1).nullable(),
    elasticModulus: positiveStress.nullable(),
    shearModulus: positiveStress.nullable(),
    poissonRatio: z.number().finite().min(-1).max(0.5).nullable(),
    density: positiveDensity.nullable(),
    yieldStrength: positiveStress.nullable(),
    ultimateStrength: positiveStress.nullable(),
    thicknessRange: z.object({
      min: positiveLength,
      max: positiveLength,
    }),
    sourceEvidenceIds: z.array(databaseIdSchema).min(1),
    verificationStatus: z.enum(EVIDENCE_VERIFICATION_STATUSES),
    verifiedBy: z.string().trim().min(1).nullable(),
    verifiedAt: z.string().datetime({ offset: true }).nullable(),
    notes: z.string(),
  })
  .superRefine((material, context) => {
    const minMm = convertUnit(
      material.thicknessRange.min.value,
      material.thicknessRange.min.unit,
      "mm",
    );
    const maxMm = convertUnit(
      material.thicknessRange.max.value,
      material.thicknessRange.max.unit,
      "mm",
    );
    if (minMm >= maxMm) {
      context.addIssue({
        code: "custom",
        path: ["thicknessRange", "max"],
        message: "El espesor máximo debe ser mayor que el mínimo.",
      });
    }

    if (
      material.yieldStrength !== null &&
      material.ultimateStrength !== null &&
      convertUnit(material.ultimateStrength.value, material.ultimateStrength.unit, "MPa") <
        convertUnit(material.yieldStrength.value, material.yieldStrength.unit, "MPa")
    ) {
      context.addIssue({
        code: "custom",
        path: ["ultimateStrength"],
        message: "La resistencia última no puede ser inferior al límite elástico declarado.",
      });
    }
  });

export type StructuralMaterial = z.infer<typeof structuralMaterialSchema>;

export function canUseMaterialInCalculation(material: StructuralMaterial): boolean {
  return (
    material.verificationStatus === "verified" &&
    material.elasticModulus !== null &&
    material.shearModulus !== null &&
    material.yieldStrength !== null &&
    material.sourceEvidenceIds.length > 0 &&
    material.verifiedBy !== null &&
    material.verifiedAt !== null
  );
}

export function canUseMaterialAtThickness(
  material: StructuralMaterial,
  thickness: EngineeringQuantity,
): boolean {
  if (
    !canUseMaterialInCalculation(material) ||
    quantitySchemaFor("length").safeParse(thickness).success === false
  ) {
    return false;
  }

  const thicknessMm = convertUnit(thickness.value, thickness.unit, "mm");
  const minMm = convertUnit(
    material.thicknessRange.min.value,
    material.thicknessRange.min.unit,
    "mm",
  );
  const maxMm = convertUnit(
    material.thicknessRange.max.value,
    material.thicknessRange.max.unit,
    "mm",
  );
  return thicknessMm >= minMm && thicknessMm <= maxMm;
}
