import { describe, expect, it } from "vitest";
import {
  addQuantities,
  convertQuantity,
  convertUnit,
  createQuantity,
  fromSi,
  toSi,
  UnitConversionError,
} from "../engineering/core/units";

describe("núcleo de unidades de ingeniería", () => {
  it("convierte longitudes entre mm, cm y m", () => {
    expect(convertUnit(2500, "mm", "m")).toBe(2.5);
    expect(convertUnit(250, "cm", "m")).toBe(2.5);
    expect(convertUnit(2.5, "m", "mm")).toBe(2500);
  });

  it("convierte inercias geométricas de cuarto orden sin confundirlas con áreas", () => {
    expect(convertUnit(100, "cm4", "mm4")).toBe(1_000_000);
    expect(convertUnit(1, "m4", "cm4")).toBe(100_000_000);
    expect(() => convertUnit(100, "cm2", "mm4")).toThrow(UnitConversionError);
  });

  it("mantiene equivalencia entre N/mm y kN/m", () => {
    expect(convertUnit(12.5, "N_per_mm", "kN_per_m")).toBeCloseTo(12.5, 12);
    expect(convertUnit(8, "kN_per_m", "N_per_m")).toBe(8000);
  });

  it("convierte fuerzas, momentos y tensiones", () => {
    expect(convertUnit(2.5, "kN", "N")).toBe(2500);
    expect(convertUnit(3, "kNm", "Nm")).toBe(3000);
    expect(convertUnit(1, "kNm", "Nmm")).toBe(1_000_000);
    expect(convertUnit(210, "GPa", "MPa")).toBe(210_000);
  });

  it("convierte porcentajes a magnitud adimensional", () => {
    expect(toSi(2.5, "percent")).toBe(0.025);
    expect(fromSi(0.025, "ratio")).toBe(0.025);
    expect(convertUnit(0.025, "ratio", "percent")).toBe(2.5);
  });

  it("suma magnitudes compatibles y devuelve la unidad del primer término", () => {
    const total = addQuantities(
      createQuantity(1.5, "kN"),
      createQuantity(500, "N"),
    );
    expect(total).toEqual({ value: 2, unit: "kN" });
  });

  it("convierte objetos cantidad preservando la unidad de destino", () => {
    expect(convertQuantity(createQuantity(250, "cm"), "mm")).toEqual({
      value: 2500,
      unit: "mm",
    });
  });

  it("rechaza valores no finitos", () => {
    expect(() => createQuantity(Number.NaN, "mm")).toThrow(UnitConversionError);
    expect(() => toSi(Number.POSITIVE_INFINITY, "kN")).toThrow(UnitConversionError);
  });

  it("rechaza conversiones entre dimensiones incompatibles", () => {
    expect(() => convertUnit(1, "kg", "kN")).toThrow(UnitConversionError);
    expect(() => convertUnit(1, "mm4", "cm3")).toThrow(UnitConversionError);
  });
});
