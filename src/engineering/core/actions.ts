import { z } from "zod";
import { databaseIdSchema } from "../../lib/domain";
import { EVIDENCE_VERIFICATION_STATUSES } from "./evidence";
import {
  positiveQuantitySchemaFor,
  quantitySchemaFor,
} from "./quantities";

const positiveForce = positiveQuantitySchemaFor("force");
const positiveLineLoad = positiveQuantitySchemaFor("line_load");
const positivePressure = positiveQuantitySchemaFor("stress");
const positiveMoment = positiveQuantitySchemaFor("moment");
const positiveLength = positiveQuantitySchemaFor("length");
const positiveAcceleration = positiveQuantitySchemaFor("acceleration");

const actionComponentBase = {
  id: databaseIdSchema,
  axis: z.enum(["x", "y", "z"]),
  sign: z.union([z.literal(-1), z.literal(1)]).default(1),
  applicationPoint: z
    .object({
      x: quantitySchemaFor("length"),
      y: quantitySchemaFor("length"),
      z: quantitySchemaFor("length"),
    })
    .nullable(),
  notes: z.string(),
};

export const actionComponentSchema = z.discriminatedUnion("effectType", [
  z.object({
    ...actionComponentBase,
    effectType: z.literal("point_force"),
    value: positiveForce,
  }),
  z.object({
    ...actionComponentBase,
    effectType: z.literal("line_load"),
    value: positiveLineLoad,
  }),
  z.object({
    ...actionComponentBase,
    effectType: z.literal("area_pressure"),
    value: positivePressure,
  }),
  z.object({
    ...actionComponentBase,
    effectType: z.literal("moment"),
    value: positiveMoment,
  }),
  z.object({
    ...actionComponentBase,
    effectType: z.literal("acceleration"),
    value: positiveAcceleration,
  }),
  z.object({
    ...actionComponentBase,
    effectType: z.literal("imposed_displacement"),
    value: positiveLength,
  }),
]);

export const actionCaseSchema = z.object({
  id: databaseIdSchema,
  name: z.string().trim().min(1),
  actionType: z.enum([
    "self_weight",
    "storage_live",
    "handling",
    "impact",
    "wind",
    "snow",
    "seismic",
    "installation",
    "accidental",
    "other",
  ]),
  components: z.array(actionComponentSchema).min(1),
  sourceEvidenceIds: z.array(databaseIdSchema).min(1),
  verificationStatus: z.enum(EVIDENCE_VERIFICATION_STATUSES),
  verifiedBy: z.string().trim().min(1).nullable(),
  verifiedAt: z.string().datetime({ offset: true }).nullable(),
  notes: z.string(),
});

export const loadCombinationSchema = z
  .object({
    id: databaseIdSchema,
    name: z.string().trim().min(1),
    combinationType: z.enum(["ULS", "SLS"]),
    designSituation: z.enum(["persistent_transient", "accidental", "seismic"]),
    factors: z
      .array(
        z.object({
          actionCaseId: databaseIdSchema,
          factor: z.number().finite().nonnegative(),
        }),
      )
      .min(1),
    basisReference: z.string().trim().min(1),
    nationalAnnex: z.string().trim().min(1).nullable(),
    projectCriteria: z.string().trim().min(1).nullable(),
    sourceEvidenceIds: z.array(databaseIdSchema).min(1),
    verificationStatus: z.enum(EVIDENCE_VERIFICATION_STATUSES),
    verifiedBy: z.string().trim().min(1).nullable(),
    verifiedAt: z.string().datetime({ offset: true }).nullable(),
    notes: z.string(),
  })
  .superRefine((combination, context) => {
    const actionIds = combination.factors.map((factor) => factor.actionCaseId);
    if (new Set(actionIds).size !== actionIds.length) {
      context.addIssue({
        code: "custom",
        path: ["factors"],
        message: "Una combinación no puede repetir el mismo caso de acción.",
      });
    }
  });

export type ActionCase = z.infer<typeof actionCaseSchema>;
export type LoadCombination = z.infer<typeof loadCombinationSchema>;

export function canUseActionCase(actionCase: ActionCase): boolean {
  return (
    actionCase.verificationStatus === "verified" &&
    actionCase.sourceEvidenceIds.length > 0 &&
    actionCase.verifiedBy !== null &&
    actionCase.verifiedAt !== null
  );
}

export function canUseLoadCombination(combination: LoadCombination): boolean {
  return (
    combination.verificationStatus === "verified" &&
    combination.factors.length > 0 &&
    combination.basisReference.trim().length > 0 &&
    combination.sourceEvidenceIds.length > 0 &&
    combination.verifiedBy !== null &&
    combination.verifiedAt !== null
  );
}
