import {
  canUseAsVerifiedEvidence,
  canUseInCommercialCalculation,
  type ManufacturerParameterEvidence,
} from "./evidence";
import { canUseMaterialInCalculation, type StructuralMaterial } from "./materials";
import { canUseSectionInCalculation, type StructuralSection } from "./sections";
import { convertUnit, unitDimension, type EngineeringUnitId } from "./units";

export type CatalogueUseScope = "professional" | "commercial";

export interface EvidenceReferenceIssue {
  evidenceId: string;
  code:
    | "missing"
    | "not_verified"
    | "rights_not_authorized"
    | "manufacturer_mismatch"
    | "parameter_mismatch"
    | "missing_parameter_evidence"
    | "value_mismatch"
    | "unit_mismatch"
    | "invalid_parameter_value";
  message: string;
}

function rightsAllowProfessionalUse(evidence: ManufacturerParameterEvidence): boolean {
  return (
    evidence.rightsScope === "personal_professional_use" ||
    evidence.rightsScope === "commercial_saas_use_authorized" ||
    evidence.rightsScope === "redistribution_permitted"
  );
}

type MaterialParameterDefinition = {
  key: string;
  value: number;
  unit: EngineeringUnitId;
};

function getMaterialParameterDefinitions(
  material: StructuralMaterial,
): MaterialParameterDefinition[] {
  const definitions: MaterialParameterDefinition[] = [
    {
      key: "material.thickness_min",
      value: material.thicknessRange.min.value,
      unit: material.thicknessRange.min.unit,
    },
    {
      key: "material.thickness_max",
      value: material.thicknessRange.max.value,
      unit: material.thicknessRange.max.unit,
    },
  ];
  if (material.elasticModulus !== null)
    definitions.push({
      key: "material.elastic_modulus",
      value: material.elasticModulus.value,
      unit: material.elasticModulus.unit,
    });
  if (material.shearModulus !== null)
    definitions.push({
      key: "material.shear_modulus",
      value: material.shearModulus.value,
      unit: material.shearModulus.unit,
    });
  if (material.yieldStrength !== null)
    definitions.push({
      key: "material.yield_strength",
      value: material.yieldStrength.value,
      unit: material.yieldStrength.unit,
    });
  if (material.poissonRatio !== null)
    definitions.push({
      key: "material.poisson_ratio",
      value: material.poissonRatio,
      unit: "ratio",
    });
  if (material.density !== null)
    definitions.push({
      key: "material.density",
      value: material.density.value,
      unit: material.density.unit,
    });
  if (material.ultimateStrength !== null)
    definitions.push({
      key: "material.ultimate_strength",
      value: material.ultimateStrength.value,
      unit: material.ultimateStrength.unit,
    });
  return definitions;
}

function inspectMaterialParameterEvidence(
  material: StructuralMaterial,
  evidenceById: ReadonlyMap<string, ManufacturerParameterEvidence>,
): EvidenceReferenceIssue[] {
  const definitions = getMaterialParameterDefinitions(material);
  const definitionsByKey = new Map(definitions.map((definition) => [definition.key, definition]));
  const coveredKeys = new Set<string>();
  const issues: EvidenceReferenceIssue[] = [];

  for (const evidenceId of new Set(material.sourceEvidenceIds)) {
    const evidence = evidenceById.get(evidenceId);
    if (!evidence) continue;
    const definition = definitionsByKey.get(evidence.parameterKey);
    if (!definition) {
      issues.push({
        evidenceId,
        code: "parameter_mismatch",
        message: `La evidencia del parámetro "${evidence.parameterKey}" no respalda ninguna propiedad declarada de este material.`,
      });
      continue;
    }
    if (typeof evidence.parameterValue !== "number" || evidence.unit === null) {
      issues.push({
        evidenceId,
        code: "invalid_parameter_value",
        message: `La evidencia de "${evidence.parameterKey}" no contiene un valor numérico y una unidad verificables.`,
      });
      continue;
    }
    if (unitDimension(evidence.unit) !== unitDimension(definition.unit)) {
      issues.push({
        evidenceId,
        code: "unit_mismatch",
        message: `La unidad "${evidence.unit}" no es compatible con "${definition.unit}" para "${definition.key}".`,
      });
      continue;
    }
    let documentedValue: number;
    try {
      documentedValue = convertUnit(evidence.parameterValue, evidence.unit, definition.unit);
    } catch {
      issues.push({
        evidenceId,
        code: "unit_mismatch",
        message: `No se puede convertir la unidad de la evidencia para "${definition.key}".`,
      });
      continue;
    }
    const tolerance = Math.max(1e-12, Math.abs(definition.value) * 1e-9);
    if (Math.abs(documentedValue - definition.value) > tolerance) {
      issues.push({
        evidenceId,
        code: "value_mismatch",
        message: `El valor documentado (${documentedValue} ${definition.unit}) no coincide con el declarado (${definition.value} ${definition.unit}) para "${definition.key}".`,
      });
      continue;
    }
    coveredKeys.add(definition.key);
  }

  for (const definition of definitions) {
    if (!coveredKeys.has(definition.key)) {
      issues.push({
        evidenceId: definition.key,
        code: "missing_parameter_evidence",
        message: `Falta evidencia verificada, compatible en valor y unidad, para "${definition.key}".`,
      });
    }
  }
  return issues;
}

function inspectEvidenceReferences(
  evidenceIds: string[],
  evidenceById: ReadonlyMap<string, ManufacturerParameterEvidence>,
  scope: CatalogueUseScope,
  expectedManufacturerId?: string | null,
): EvidenceReferenceIssue[] {
  const issues: EvidenceReferenceIssue[] = [];

  for (const evidenceId of new Set(evidenceIds)) {
    const evidence = evidenceById.get(evidenceId);
    if (!evidence) {
      issues.push({
        evidenceId,
        code: "missing",
        message: "La evidencia referenciada no existe en el conjunto documental cargado.",
      });
      continue;
    }

    if (!canUseAsVerifiedEvidence(evidence)) {
      issues.push({
        evidenceId,
        code: "not_verified",
        message: "La evidencia no tiene revisión técnica completa y estado verificado.",
      });
    }

    if (expectedManufacturerId && evidence.manufacturerId !== expectedManufacturerId) {
      issues.push({
        evidenceId,
        code: "manufacturer_mismatch",
        message: "La evidencia pertenece a otro fabricante; no se puede mezclar entre marcas.",
      });
    }

    const rightsAllowed =
      scope === "commercial"
        ? canUseInCommercialCalculation(evidence)
        : rightsAllowProfessionalUse(evidence);

    if (!rightsAllowed) {
      issues.push({
        evidenceId,
        code: "rights_not_authorized",
        message:
          scope === "commercial"
            ? "No consta autorización explícita para uso en cálculo SaaS comercial."
            : "No consta un alcance explícito que permita el uso profesional del dato.",
      });
    }
  }

  return issues;
}

export function inspectMaterialEvidence(
  material: StructuralMaterial,
  evidenceById: ReadonlyMap<string, ManufacturerParameterEvidence>,
  scope: CatalogueUseScope = "professional",
): EvidenceReferenceIssue[] {
  return [
    ...inspectEvidenceReferences(material.sourceEvidenceIds, evidenceById, scope),
    ...inspectMaterialParameterEvidence(material, evidenceById),
  ];
}

export function inspectSectionEvidence(
  section: StructuralSection,
  evidenceById: ReadonlyMap<string, ManufacturerParameterEvidence>,
  scope: CatalogueUseScope = "professional",
): EvidenceReferenceIssue[] {
  const evidenceIds = [
    ...section.sourceEvidenceIds,
    ...(section.effectiveProperties?.sourceEvidenceIds ?? []),
    ...(section.perforation?.sourceEvidenceIds ?? []),
  ];

  return inspectEvidenceReferences(evidenceIds, evidenceById, scope, section.manufacturerId);
}

export function canUseMaterialWithEvidence(
  material: StructuralMaterial,
  evidenceById: ReadonlyMap<string, ManufacturerParameterEvidence>,
  scope: CatalogueUseScope = "professional",
): boolean {
  return (
    canUseMaterialInCalculation(material) &&
    inspectMaterialEvidence(material, evidenceById, scope).length === 0
  );
}

export function canUseSectionWithEvidence(
  section: StructuralSection,
  evidenceById: ReadonlyMap<string, ManufacturerParameterEvidence>,
  scope: CatalogueUseScope = "professional",
): boolean {
  return (
    canUseSectionInCalculation(section) &&
    inspectSectionEvidence(section, evidenceById, scope).length === 0
  );
}

export function canUseSectionAndMaterialWithEvidence(
  section: StructuralSection,
  material: StructuralMaterial,
  evidenceById: ReadonlyMap<string, ManufacturerParameterEvidence>,
  scope: CatalogueUseScope = "professional",
): boolean {
  return (
    section.materialId === material.id &&
    canUseMaterialWithEvidence(material, evidenceById, scope) &&
    canUseSectionWithEvidence(section, evidenceById, scope)
  );
}
