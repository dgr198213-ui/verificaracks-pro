export const ENGINEERING_UNITS = {
  mm: { dimension: "length", toSi: 1e-3, symbol: "mm" },
  cm: { dimension: "length", toSi: 1e-2, symbol: "cm" },
  m: { dimension: "length", toSi: 1, symbol: "m" },

  mm2: { dimension: "area", toSi: 1e-6, symbol: "mm²" },
  cm2: { dimension: "area", toSi: 1e-4, symbol: "cm²" },
  m2: { dimension: "area", toSi: 1, symbol: "m²" },

  mm3: { dimension: "volume", toSi: 1e-9, symbol: "mm³" },
  cm3: { dimension: "volume", toSi: 1e-6, symbol: "cm³" },
  m3: { dimension: "volume", toSi: 1, symbol: "m³" },

  mm4: { dimension: "second_moment_of_area", toSi: 1e-12, symbol: "mm⁴" },
  cm4: { dimension: "second_moment_of_area", toSi: 1e-8, symbol: "cm⁴" },
  m4: { dimension: "second_moment_of_area", toSi: 1, symbol: "m⁴" },

  kg: { dimension: "mass", toSi: 1, symbol: "kg" },
  tonne: { dimension: "mass", toSi: 1000, symbol: "t" },

  N: { dimension: "force", toSi: 1, symbol: "N" },
  kN: { dimension: "force", toSi: 1000, symbol: "kN" },

  Nmm: { dimension: "moment", toSi: 1e-3, symbol: "N·mm" },
  Nm: { dimension: "moment", toSi: 1, symbol: "N·m" },
  kNm: { dimension: "moment", toSi: 1000, symbol: "kN·m" },

  Pa: { dimension: "stress", toSi: 1, symbol: "Pa" },
  kPa: { dimension: "stress", toSi: 1e3, symbol: "kPa" },
  MPa: { dimension: "stress", toSi: 1e6, symbol: "MPa" },
  GPa: { dimension: "stress", toSi: 1e9, symbol: "GPa" },

  N_per_m: { dimension: "line_load", toSi: 1, symbol: "N/m" },
  kN_per_m: { dimension: "line_load", toSi: 1e3, symbol: "kN/m" },
  N_per_mm: { dimension: "line_load", toSi: 1e3, symbol: "N/mm" },

  m_per_s2: { dimension: "acceleration", toSi: 1, symbol: "m/s²" },
  mm_per_s2: { dimension: "acceleration", toSi: 1e-3, symbol: "mm/s²" },

  kg_per_m3: { dimension: "density", toSi: 1, symbol: "kg/m³" },

  ratio: { dimension: "dimensionless", toSi: 1, symbol: "1" },
  percent: { dimension: "dimensionless", toSi: 1e-2, symbol: "%" },
} as const;

export type EngineeringUnitId = keyof typeof ENGINEERING_UNITS;
export type EngineeringDimension =
  (typeof ENGINEERING_UNITS)[EngineeringUnitId]["dimension"];

export const ENGINEERING_UNIT_IDS = Object.keys(ENGINEERING_UNITS) as [
  EngineeringUnitId,
  ...EngineeringUnitId[],
];

export interface EngineeringQuantity<U extends EngineeringUnitId = EngineeringUnitId> {
  value: number;
  unit: U;
}

export class UnitConversionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnitConversionError";
  }
}

export function unitDimension(unit: EngineeringUnitId): EngineeringDimension {
  return ENGINEERING_UNITS[unit].dimension;
}

export function toSi(value: number, unit: EngineeringUnitId): number {
  assertFinite(value);
  const converted = value * ENGINEERING_UNITS[unit].toSi;
  assertFinite(converted);
  return converted;
}

export function fromSi(valueInSi: number, unit: EngineeringUnitId): number {
  assertFinite(valueInSi);
  const converted = valueInSi / ENGINEERING_UNITS[unit].toSi;
  assertFinite(converted);
  return converted;
}

export function convertUnit(
  value: number,
  from: EngineeringUnitId,
  to: EngineeringUnitId,
): number {
  if (unitDimension(from) !== unitDimension(to)) {
    throw new UnitConversionError(
      `No se puede convertir ${from} (${unitDimension(from)}) a ${to} (${unitDimension(to)}).`,
    );
  }
  return fromSi(toSi(value, from), to);
}

export function createQuantity<U extends EngineeringUnitId>(
  value: number,
  unit: U,
): EngineeringQuantity<U> {
  assertFinite(value);
  return { value, unit };
}

export function convertQuantity<U extends EngineeringUnitId>(
  quantity: EngineeringQuantity,
  targetUnit: U,
): EngineeringQuantity<U> {
  return createQuantity(convertUnit(quantity.value, quantity.unit, targetUnit), targetUnit);
}

export function addQuantities(
  left: EngineeringQuantity,
  right: EngineeringQuantity,
): EngineeringQuantity {
  const rightInLeftUnit = convertUnit(right.value, right.unit, left.unit);
  return createQuantity(left.value + rightInLeftUnit, left.unit);
}

function assertFinite(value: number): void {
  if (!Number.isFinite(value)) {
    throw new UnitConversionError("La magnitud debe ser un número finito.");
  }
}
