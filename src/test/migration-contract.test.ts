import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CONFLICT_STATUS_VALUES,
  DOCUMENT_STATUS_VALUES,
  VERIFICATION_STATUS_VALUES,
} from "../lib/domain";

const dir = resolve(__dirname, "../../drizzle/migrations");
const migration = readFileSync(resolve(dir, "0002_document_provenance_and_conflicts.sql"), "utf8");

function listFrom(constraint: string): string[] {
  const match = new RegExp(`${constraint}[\\s\\S]*?IN \\(([^)]*)\\)`).exec(migration);
  if (!match?.[1]) throw new Error(`No se encontró la restricción ${constraint}`);
  return [...match[1].matchAll(/'([^']+)'/g)].map((item) => item[1] as string);
}

describe("contrato entre la aplicación y la migración 0002", () => {
  it("el vocabulario de estados de fiabilidad de la base coincide con el de la aplicación", () => {
    for (const table of ["technical_documents", "evidence_sources", "components", "load_tables"]) {
      expect(listFrom(`${table}_verification_status_check`)).toEqual([
        ...VERIFICATION_STATUS_VALUES,
      ]);
    }
  });

  it("los estados documentales y de contradicción coinciden con la aplicación", () => {
    expect(listFrom("technical_documents_document_status_check")).toEqual([
      ...DOCUMENT_STATUS_VALUES,
    ]);
    expect(listFrom("data_conflicts_status_check")).toEqual([...CONFLICT_STATUS_VALUES]);
  });

  it("un documento verificado exige hash en la base de datos", () => {
    expect(migration).toMatch(/verification_status <> 'verificado' OR sha256 IS NOT NULL/);
  });

  it("la tabla de contradicciones no se abre a anon ni a authenticated", () => {
    expect(migration).toMatch(/ALTER TABLE public\.data_conflicts ENABLE ROW LEVEL SECURITY/);
    expect(migration).toMatch(
      /REVOKE ALL PRIVILEGES ON TABLE public\.data_conflicts FROM PUBLIC, anon, authenticated/,
    );
    expect(migration).not.toMatch(/CREATE POLICY/);
    expect(migration).not.toMatch(/GRANT[^;]*TO[^;]*\banon\b/);
  });

  it("las tablas de cálculo y la auditoría quedan de solo adición", () => {
    for (const table of ["calculation_runs", "calculation_checks", "audit_log"]) {
      expect(migration).toMatch(new RegExp(`BEFORE UPDATE OR DELETE ON public\\.${table}`));
    }
  });

  it("el journal de migraciones registra las tres migraciones en orden", () => {
    const journal = JSON.parse(readFileSync(resolve(dir, "meta/_journal.json"), "utf8")) as {
      entries: { idx: number; tag: string; when: number }[];
    };
    expect(journal.entries.map((entry) => entry.idx)).toEqual([0, 1, 2]);
    expect(journal.entries[2]?.tag).toBe("0002_document_provenance_and_conflicts");
    const times = journal.entries.map((entry) => entry.when);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
  });
});
