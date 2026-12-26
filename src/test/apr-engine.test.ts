import { describe, expect, it } from "vitest";
import { aprInputSchema, calculateApr, type AprInputs } from "../lib/apr-engine";

const emptyInput: AprInputs = {
  configurationName: "Configuración de prueba",
  runBy: "Prueba unitaria",
  familyCode: "APR",
  manufacturerId: null,
  systemId: null,
  beamComponentId: null,
  beamSourceId: null,
  heightMm: null,
  levels: null,
  verticalPitchMm: null,
  spanMm: null,
  frameDepthMm: null,
  bays: null,
  palletsPerLevel: null,
  palletMassKg: null,
  distribution: "uniforme",
  centerOfGravityMm: null,
  beamProfile: "",
  beamSource: "",
  beamDataVerified: false,
  beamThicknessMm: null,
  iyCm4: null,
  welCm3: null,
  avCm2: null,
  fyMpa: null,
  eMpa: null,
  gammaM0: null,
  deflectionDivisor: null,
  uprightProfile: "",
  bracing: "",
  connector: "",
  connectionResistanceKn: null,
  connectionSourceId: null,
  connectionSource: "",
  connectionDataVerified: false,
  basePlate: "",
  anchors: "",
  slab: "",
  actions: "",
};

describe("motor APR preliminar", () => {
  it("acepta identificadores PostgreSQL existentes aunque no indiquen versión UUID", () => {
    const parsed = aprInputSchema.parse({
      ...emptyInput,
      manufacturerId: "10000000-0000-0000-0000-0000000000d1",
    });

    expect(parsed.manufacturerId).toBe("10000000-0000-0000-0000-0000000000d1");
  });

  it("no emite capacidad global ni ratios cuando faltan entradas esenciales", () => {
    const result = calculateApr(emptyInput);

    expect(result.overallStatus).toBe("INCOMPLETO / NO EVALUABLE");
    expect(result.globalCapacity).toBeNull();
    expect(result.summary.levelLoadKn).toBeNull();
    expect(result.checks.find((check) => check.code === "APR-BEAM-BEND")?.status).toBe(
      "no_evaluable",
    );
    expect(result.checks.find((check) => check.code === "APR-BEAM-BEND")?.ratio).toBeNull();
    expect(result.checks.find((check) => check.code === "APR-UPRIGHT")?.status).toBe(
      "no_evaluable",
    );
    expect(result.checks.find((check) => check.code === "APR-BASE")?.status).toBe("no_evaluable");
  });

  it("calcula por nivel con dos largueros, g=9,81 y las unidades declaradas", () => {
    const result = calculateApr({
      ...emptyInput,
      spanMm: 2700,
      palletsPerLevel: 2,
      palletMassKg: 500,
      iyCm4: 95,
      welCm3: 35,
      avCm2: 10,
      fyMpa: 235,
      eMpa: 210000,
      gammaM0: 1.05,
      deflectionDivisor: 200,
    });

    const expectedLevelLoad = (2 * 500 * 9.81) / 1000;
    const expectedLineLoad = expectedLevelLoad / (2 * 2.7);
    const expectedMoment = (expectedLineLoad * 2.7 ** 2) / 8;
    const expectedShear = (expectedLineLoad * 2.7) / 2;
    const expectedBendingResistance = (35 * 235) / (1000 * 1.05);
    const expectedDeflection = (5 * expectedLineLoad * 2700 ** 4) / (384 * 210000 * 95 * 10000);

    expect(result.summary.levelLoadKn).toBeCloseTo(expectedLevelLoad, 10);
    expect(result.summary.lineLoadKnPerM).toBeCloseTo(expectedLineLoad, 10);
    expect(result.summary.maxMomentKnm).toBeCloseTo(expectedMoment, 10);
    expect(result.summary.maxShearKn).toBeCloseTo(expectedShear, 10);
    expect(result.summary.deflectionMm).toBeCloseTo(expectedDeflection, 10);
    expect(result.summary.deflectionLimitMm).toBe(13.5);
    expect(result.checks.find((check) => check.code === "APR-BEAM-BEND")?.resistance).toBeCloseTo(
      expectedBendingResistance,
      10,
    );
    expect(result.checks.find((check) => check.code === "APR-BEAM-BEND")?.status).toBe(
      "cumple_preliminar",
    );
    expect(result.overallStatus).toBe("INCOMPLETO / NO EVALUABLE");
  });

  it("reproduce un benchmark analítico independiente de viga biapoyada con UDL", () => {
    // Referencia cerrada: w = 10 kN/m, L = 4 m.
    // Mmax = wL²/8 = 20 kN·m; Vmax = wL/2 = 20 kN.
    // Para la flecha: E = 200.000 MPa, I = 1.000 cm⁴ -> 16,667 mm.
    const result = calculateApr({
      ...emptyInput,
      spanMm: 4000,
      palletsPerLevel: 2,
      palletMassKg: 80_000 / (2 * 9.81),
      iyCm4: 1000,
      welCm3: 100,
      avCm2: 20,
      fyMpa: 250,
      eMpa: 200000,
      gammaM0: 1,
      deflectionDivisor: 200,
    });

    expect(result.summary.levelLoadKn).toBeCloseTo(80, 8);
    expect(result.summary.loadPerBeamKn).toBeCloseTo(40, 8);
    expect(result.summary.lineLoadKnPerM).toBeCloseTo(10, 8);
    expect(result.summary.maxMomentKnm).toBeCloseTo(20, 8);
    expect(result.summary.maxShearKn).toBeCloseTo(20, 8);
    expect(result.summary.deflectionMm).toBeCloseTo(16.6666667, 5);
    expect(result.summary.deflectionLimitMm).toBe(20);
    expect(result.checks.find((check) => check.code === "APR-BEAM-BEND")?.resistance).toBeCloseTo(
      25,
      8,
    );
    expect(result.checks.find((check) => check.code === "APR-BEAM-SHEAR")?.resistance).toBeCloseTo(
      (250 / Math.sqrt(3)) * 2,
      8,
    );
  });

  it("mantiene proporcionalidad lineal de esfuerzos y flecha al duplicar la carga", () => {
    const baseline = calculateApr({
      ...emptyInput,
      spanMm: 4000,
      palletsPerLevel: 2,
      palletMassKg: 1000,
      iyCm4: 1000,
      eMpa: 200000,
      deflectionDivisor: 200,
    });
    const doubled = calculateApr({
      ...emptyInput,
      spanMm: 4000,
      palletsPerLevel: 4,
      palletMassKg: 1000,
      iyCm4: 1000,
      eMpa: 200000,
      deflectionDivisor: 200,
    });

    expect(doubled.summary.levelLoadKn).toBeCloseTo(2 * (baseline.summary.levelLoadKn ?? 0), 10);
    expect(doubled.summary.maxMomentKnm).toBeCloseTo(2 * (baseline.summary.maxMomentKnm ?? 0), 10);
    expect(doubled.summary.maxShearKn).toBeCloseTo(2 * (baseline.summary.maxShearKn ?? 0), 10);
    expect(doubled.summary.deflectionMm).toBeCloseTo(2 * (baseline.summary.deflectionMm ?? 0), 10);
  });

  it("rechaza geometría y propiedades no positivas en el esquema de entrada", () => {
    expect(aprInputSchema.safeParse({ ...emptyInput, spanMm: 0 }).success).toBe(false);
    expect(aprInputSchema.safeParse({ ...emptyInput, spanMm: -100 }).success).toBe(false);
    expect(aprInputSchema.safeParse({ ...emptyInput, eMpa: 0 }).success).toBe(false);
    expect(aprInputSchema.safeParse({ ...emptyInput, fyMpa: -235 }).success).toBe(false);
  });

  it("solo evalúa la conexión cuando existe identificador, fuente y verificación", () => {
    const result = calculateApr({
      ...emptyInput,
      spanMm: 4000,
      palletsPerLevel: 2,
      palletMassKg: 80_000 / (2 * 9.81),
      connectionResistanceKn: 30,
      connectionSourceId: "10000000-0000-0000-0000-0000000000d1",
      connectionSource: "Ficha de ensayo · revisión A · página 12",
      connectionDataVerified: true,
    });

    const connection = result.checks.find((check) => check.code === "APR-CONNECTION");
    expect(connection?.status).toBe("cumple_preliminar");
    expect(connection?.demand).toBeCloseTo(20, 8);
    expect(connection?.ratio).toBeCloseTo(20 / 30, 8);
  });

  it("bloquea la conexión aunque tenga resistencia si falta verificación documental", () => {
    const result = calculateApr({
      ...emptyInput,
      spanMm: 2700,
      palletsPerLevel: 2,
      palletMassKg: 500,
      connectionResistanceKn: 20,
      connectionSource: "Documento de prueba · rev. A · p. 10",
      connectionDataVerified: false,
    });

    const connection = result.checks.find((check) => check.code === "APR-CONNECTION");
    expect(connection?.status).toBe("no_evaluable");
    expect(connection?.ratio).toBeNull();
    expect(connection?.missingData).toContain("Verificación documental de los datos de conexión");
  });
});
