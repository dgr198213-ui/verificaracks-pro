import { recordText, type CatalogRecord } from "./domain";

const SHA256_PATTERN = /^[0-9a-f]{64}$/;

/**
 * Normaliza un hash SHA-256 escrito a mano: admite mayúsculas, espacios y el prefijo «sha256:».
 * Devuelve null si el valor no es un SHA-256 válido (64 caracteres hexadecimales).
 */
export function normalizeSha256(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const compact = raw
    .trim()
    .toLowerCase()
    .replace(/^sha-?256[:=\s]*/, "")
    .replace(/\s+/g, "");
  return SHA256_PATTERN.test(compact) ? compact : null;
}

export interface DuplicateHashGroup {
  sha256: string;
  documents: CatalogRecord[];
}

/**
 * Agrupa los documentos vigentes que comparten hash. No elimina nada: GSA exige comparar y confirmar a mano.
 * Una revisión nueva que sustituye a otra (supersedes_id) no cuenta como duplicado de su antecesora.
 */
export function findDuplicateHashGroups(documents: readonly CatalogRecord[]): DuplicateHashGroup[] {
  const superseded = new Set(
    documents.map((document) => recordText(document, "supersedes_id")).filter(Boolean),
  );
  const groups = new Map<string, CatalogRecord[]>();
  for (const document of documents) {
    if (superseded.has(recordText(document, "id"))) continue;
    const hash = normalizeSha256(recordText(document, "sha256"));
    if (!hash) continue;
    groups.set(hash, [...(groups.get(hash) ?? []), document]);
  }
  return [...groups.entries()]
    .filter(([, items]) => items.length > 1)
    .map(([sha256, items]) => ({ sha256, documents: items }));
}
