import { describe, expect, it } from "vitest";
import { calculateApr, type AprInputs } from "../lib/apr-engine";
import { NORM_REFERENCES } from "../lib/norm-references";
import { VERIFICATION_SCOPE } from "../lib/verification-scope";
import { isVerifiedStatus } from "../lib/domain";

const emptyInput: AprInputs = {
  configurationName: "Prueba de alcance",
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

describe("matriz de alcance normativo", () => {
  it("cada comprobación que emite el motor aparece exactamente una vez en la matriz", () => {
    const engineCodes = calculateApr(emptyInput).checks.map((check) => check.code);
    const mapped = VERIFICATION_SCOPE.flatMap((item) => (item.engineCode ? [item.engineCode] : []));

    expect([...mapped].sort()).toEqual([...engineCodes].sort());
  });

  it("los identificadores de la matriz son únicos y todas las entradas explican su limitación", () => {
    const ids = VERIFICATION_SCOPE.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const item of VERIFICATION_SCOPE) {
      expect(item.gap.length).toBeGreaterThan(10);
      expect(item.reference.length).toBeGreaterThan(5);
    }
  });

  it("deja explícito qué análisis globales no están implementados", () => {
    const notImplemented = VERIFICATION_SCOPE.filter((item) => item.engineCode === null).map(
      (item) => item.id,
    );
    expect(notImplemented).toEqual(
      expect.arrayContaining(["global-stability", "load-combinations", "bracing"]),
    );
  });

  it("ninguna referencia normativa aportada figura como verificada", () => {
    for (const norm of NORM_REFERENCES) {
      expect(isVerifiedStatus(norm.status)).toBe(false);
    }
  });
});
