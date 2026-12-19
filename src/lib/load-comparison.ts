import { canonicalJson } from "./export";
import { recordObject, recordText, type CatalogRecord } from "./domain";

export function isCurrentRevision(row: CatalogRecord, rows: CatalogRecord[]): boolean {
  return !rows.some((candidate) => recordText(candidate, "supersedes_id") === row.id);
}

export function haveSameLoadBasis(first: CatalogRecord, second: CatalogRecord): boolean {
  return (
    recordText(first, "capacity_unit") === recordText(second, "capacity_unit") &&
    recordText(first, "scope") === recordText(second, "scope") &&
    canonicalJson(recordObject(first, "configuration")) ===
      canonicalJson(recordObject(second, "configuration")) &&
    canonicalJson(recordObject(first, "conditions")) ===
      canonicalJson(recordObject(second, "conditions"))
  );
}

export function loadBasis(row: CatalogRecord) {
  return {
    unit: recordText(row, "capacity_unit"),
    scope: recordText(row, "scope"),
    configuration: canonicalJson(recordObject(row, "configuration")),
    conditions: canonicalJson(recordObject(row, "conditions")),
  };
}
