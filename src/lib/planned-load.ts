import { recordNumber, recordText, type CatalogRecord } from "./domain";
import { isCurrentRevision } from "./load-comparison";

/**
 * Balance de PESO PREVISTO por nivel y módulo.
 *
 * Esto NO es una capacidad admisible: sumar palés no dice cuánto soporta el sistema con seguridad.
 * La capacidad solo puede venir de una carga declarada y verificada, y aun así la comparación
 * exige que una persona confirme que la configuración instalada cumple las condiciones de esa fuente.
 */
export type Placement = "elevado" | "suelo";

export interface DraftRow {
  id: string;
  module: string;
  level: string;
  placement: Placement;
  pallets: string;
  grossKgPerPallet: string;
}

export interface RowIssue {
  rowId: string;
  message: string;
}

export interface LevelSummary {
  module: string;
  level: string;
  placement: Placement;
  pallets: number;
  plannedKg: number;
}

export interface ModuleSummary {
  module: string;
  levels: LevelSummary[];
  elevatedKg: number;
  floorKg: number;
  totalKg: number;
  elevatedPallets: number;
  floorPallets: number;
}

export interface LoadPlan {
  modules: ModuleSummary[];
  issues: RowIssue[];
  totalKg: number;
  totalPallets: number;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

function parsePositive(raw: string): number | null {
  const normalized = raw.trim().replace(",", ".");
  if (normalized === "") return null;
  const value = Number(normalized);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** Las filas con errores se excluyen de los totales y se listan: nunca se calcula con datos dudosos. */
export function summarizeLoads(rows: readonly DraftRow[]): LoadPlan {
  const issues: RowIssue[] = [];
  const levels = new Map<string, LevelSummary>();
  const moduleOrder: string[] = [];

  rows.forEach((row, index) => {
    const label = `Fila ${index + 1}`;
    const module = row.module.trim();
    const level = (
      row.placement === "suelo" ? row.level.trim() || "Suelo" : row.level.trim()
    ).trim();
    const pallets = parsePositive(row.pallets);
    const kg = parsePositive(row.grossKgPerPallet);

    if (!module) return void issues.push({ rowId: row.id, message: `${label}: falta el módulo.` });
    if (!level) return void issues.push({ rowId: row.id, message: `${label}: falta el nivel.` });
    if (pallets === null || !Number.isInteger(pallets)) {
      return void issues.push({
        rowId: row.id,
        message: `${label}: el número de palés debe ser un entero mayor que cero.`,
      });
    }
    if (kg === null) {
      return void issues.push({
        rowId: row.id,
        message: `${label}: el peso bruto por palé debe ser un número mayor que cero.`,
      });
    }

    if (!moduleOrder.includes(module)) moduleOrder.push(module);
    const key = `${module}\u0000${row.placement}\u0000${level}`;
    const current = levels.get(key);
    levels.set(key, {
      module,
      level,
      placement: row.placement,
      pallets: (current?.pallets ?? 0) + pallets,
      plannedKg: round2((current?.plannedKg ?? 0) + pallets * kg),
    });
  });

  const modules: ModuleSummary[] = moduleOrder.map((module) => {
    const moduleLevels = [...levels.values()].filter((item) => item.module === module);
    const elevated = moduleLevels.filter((item) => item.placement === "elevado");
    const floor = moduleLevels.filter((item) => item.placement === "suelo");
    const sum = (items: LevelSummary[]) =>
      round2(items.reduce((total, item) => total + item.plannedKg, 0));
    const count = (items: LevelSummary[]) => items.reduce((total, item) => total + item.pallets, 0);
    return {
      module,
      levels: moduleLevels,
      elevatedKg: sum(elevated),
      floorKg: sum(floor),
      totalKg: sum(moduleLevels),
      elevatedPallets: count(elevated),
      floorPallets: count(floor),
    };
  });

  return {
    modules,
    issues,
    totalKg: round2(modules.reduce((total, item) => total + item.totalKg, 0)),
    totalPallets: modules.reduce(
      (total, item) => total + item.elevatedPallets + item.floorPallets,
      0,
    ),
  };
}

export type DeclaredScope = "por nivel" | "por módulo";

export interface DeclaredLoad {
  id: string;
  valueKg: number;
  scope: DeclaredScope;
  conditions: CatalogRecord;
  configuration: CatalogRecord;
}

/**
 * Cargas que pueden servir de referencia: vigentes, verificadas, reales (no demostración), en kg y con alcance
 * exacto «por nivel» o «por módulo». Cualquier otro alcance o unidad no se compara ni se convierte.
 */
export function selectVerifiedKgLoads(rows: readonly CatalogRecord[]): DeclaredLoad[] {
  const result: DeclaredLoad[] = [];
  for (const row of rows) {
    const scope = recordText(row, "scope");
    const value = recordNumber(row, "declared_value");
    if (
      recordText(row, "verification_status") !== "verificado" ||
      row["is_demo"] === true ||
      recordText(row, "capacity_unit") !== "kg" ||
      (scope !== "por nivel" && scope !== "por módulo") ||
      value === null ||
      !isCurrentRevision(row, rows as CatalogRecord[])
    ) {
      continue;
    }
    result.push({
      id: row.id,
      valueKg: value,
      scope,
      conditions: (row["conditions"] ?? {}) as CatalogRecord,
      configuration: (row["configuration"] ?? {}) as CatalogRecord,
    });
  }
  return result;
}

export type Outcome =
  | { kind: "pendiente_condiciones" }
  | { kind: "no_supera"; percent: number }
  | { kind: "supera"; percent: number };

export interface Comparison {
  module: string;
  level: string | null;
  plannedKg: number;
  declaredKg: number;
  outcome: Outcome;
}

/**
 * Compara el peso previsto en niveles elevados con una carga declarada verificada. Las posiciones de suelo
 * no cargan los largueros y no entran. Sin confirmación humana de que la configuración instalada cumple
 * las condiciones de la fuente, no se emite ninguna conclusión.
 */
export function compareWithDeclared(
  plan: LoadPlan,
  declared: Pick<DeclaredLoad, "valueKg" | "scope">,
  conditionsConfirmed: boolean,
): Comparison[] {
  const outcome = (plannedKg: number): Outcome => {
    if (!conditionsConfirmed) return { kind: "pendiente_condiciones" };
    const percent = Math.round((plannedKg / declared.valueKg) * 1000) / 10;
    return plannedKg <= declared.valueKg
      ? { kind: "no_supera", percent }
      : { kind: "supera", percent };
  };

  if (declared.scope === "por módulo") {
    return plan.modules
      .filter((item) => item.elevatedPallets > 0)
      .map((item) => ({
        module: item.module,
        level: null,
        plannedKg: item.elevatedKg,
        declaredKg: declared.valueKg,
        outcome: outcome(item.elevatedKg),
      }));
  }
  return plan.modules.flatMap((item) =>
    item.levels
      .filter((level) => level.placement === "elevado")
      .map((level) => ({
        module: item.module,
        level: level.level,
        plannedKg: level.plannedKg,
        declaredKg: declared.valueKg,
        outcome: outcome(level.plannedKg),
      })),
  );
}
