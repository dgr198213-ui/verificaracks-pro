import { describe, expect, it } from "vitest";
import { findDuplicateHashGroups, normalizeSha256 } from "../lib/document-integrity";
import type { CatalogRecord } from "../lib/domain";

const HASH_A = "a".repeat(64);
const HASH_B = "b".repeat(64);

function document(
  id: string,
  sha256: string | null,
  extra: Record<string, unknown> = {},
): CatalogRecord {
  return { id, title: `Documento ${id}`, revision: "1", sha256, ...extra } as CatalogRecord;
}

describe("normalizeSha256", () => {
  it("acepta mayúsculas, espacios y el prefijo sha256:", () => {
    expect(normalizeSha256(HASH_A.toUpperCase())).toBe(HASH_A);
    expect(normalizeSha256(`  sha256:${HASH_A}  `)).toBe(HASH_A);
    expect(normalizeSha256(`SHA-256 ${HASH_A.slice(0, 32)} ${HASH_A.slice(32)}`)).toBe(HASH_A);
  });

  it("rechaza longitudes incorrectas, caracteres no hexadecimales y valores vacíos", () => {
    expect(normalizeSha256("abc")).toBeNull();
    expect(normalizeSha256("g".repeat(64))).toBeNull();
    expect(normalizeSha256("a".repeat(63))).toBeNull();
    expect(normalizeSha256("a".repeat(65))).toBeNull();
    expect(normalizeSha256("")).toBeNull();
    expect(normalizeSha256(undefined)).toBeNull();
    expect(normalizeSha256(42)).toBeNull();
  });
});

describe("findDuplicateHashGroups", () => {
  it("agrupa los documentos con el mismo hash sin importar el formato en que se escribió", () => {
    const groups = findDuplicateHashGroups([
      document("1", HASH_A),
      document("2", HASH_A.toUpperCase()),
      document("3", HASH_B),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.sha256).toBe(HASH_A);
    expect(groups[0]?.documents.map((item) => item["id"])).toEqual(["1", "2"]);
  });

  it("no considera duplicado a una revisión que sustituye a otra", () => {
    const groups = findDuplicateHashGroups([
      document("1", HASH_A),
      document("2", HASH_A, { supersedes_id: "1" }),
    ]);
    expect(groups).toEqual([]);
  });

  it("ignora los documentos sin hash o con hash inválido", () => {
    expect(
      findDuplicateHashGroups([
        document("1", null),
        document("2", null),
        document("3", "xyz"),
        document("4", "xyz"),
      ]),
    ).toEqual([]);
  });
});
