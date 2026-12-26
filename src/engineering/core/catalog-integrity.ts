import {
  canUseAsVerifiedEvidence,
  canUseInCommercialCalculation,
  type ManufacturerParameterEvidence,
} from "./evidence";
import { canUseMaterialInCalculation, type StructuralMaterial } from "./materials";
import { canUseSectionInCalculation, type StructuralSection } from "./sections";

export type CatalogueUseScope = "professional" | "commercial";

export interface EvidenceReferenceIssue {
  evidenceId: string;
  code: "missing" | "not_verified" | "rights_not_authorized" | "manufacturer_mismatch";
  message: string;
}

function rightsAllowProfessionalUse(evidence: ManufacturerParameterEvidence): boolean {
  return (
    evidence.rightsScope === "personal_professional_use" ||
    evidence.rightsScope === "commercial_saas_use_authorized" ||
    evidence.rightsScope === "redistribution_permitted"
  );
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
  return inspectEvidenceReferences(material.sourceEvidenceIds, evidenceById, scope);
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
