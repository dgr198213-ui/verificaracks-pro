import { z } from "zod";
import type { EngineeringDimension, EngineeringQuantity } from "./units";
import { ENGINEERING_UNIT_IDS, unitDimension } from "./units";

export const engineeringQuantitySchema = z.object({
  value: z.number().finite(),
  unit: z.enum(ENGINEERING_UNIT_IDS),
});

export function quantitySchemaFor(dimension: EngineeringDimension) {
  return engineeringQuantitySchema.superRefine((quantity, context) => {
    if (unitDimension(quantity.unit) !== dimension) {
      context.addIssue({
        code: "custom",
        path: ["unit"],
        message: `La unidad debe corresponder a la dimensión ${dimension}.`,
      });
    }
  });
}

export function positiveQuantitySchemaFor(dimension: EngineeringDimension) {
  return quantitySchemaFor(dimension).refine((quantity) => quantity.value > 0, {
    message: "La magnitud debe ser positiva.",
    path: ["value"],
  });
}

export function nonNegativeQuantitySchemaFor(dimension: EngineeringDimension) {
  return quantitySchemaFor(dimension).refine((quantity) => quantity.value >= 0, {
    message: "La magnitud no puede ser negativa.",
    path: ["value"],
  });
}

export type QuantityOf<D extends EngineeringDimension> = EngineeringQuantity & {
  readonly __dimension?: D;
};
