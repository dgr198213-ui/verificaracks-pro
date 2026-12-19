import { z } from "zod";
import { databaseIdSchema } from "./domain";

export const APR_ENGINE = "APR_PRELIMINAR";
export const APR_ENGINE_VERSION = "0.2.0";

const positiveOrMissing = z.number().finite().positive().nullable();

export const aprInputSchema = z.object({
  configurationName: z.string().trim().min(3),
  runBy: z.string().trim().min(2).default("Usuario colaborativo"),
  familyCode: z.literal("APR").default("APR"),
  manufacturerId: databaseIdSchema.nullable(),
  systemId: databaseIdSchema.nullable(),
  beamComponentId: databaseIdSchema.nullable().default(null),
  beamSourceId: databaseIdSchema.nullable().default(null),
  heightMm: positiveOrMissing,
  levels: z.number().int().positive().nullable(),
  verticalPitchMm: positiveOrMissing,
  spanMm: positiveOrMissing,
  frameDepthMm: positiveOrMissing,
  bays: z.number().int().positive().nullable(),
  palletsPerLevel: z.number().int().positive().nullable(),
  palletMassKg: positiveOrMissing,
  distribution: z.string().default("uniforme"),
  centerOfGravityMm: z.number().finite().nonnegative().nullable(),
  beamProfile: z.string().default(""),
  beamSource: z.string().default(""),
  beamDataVerified: z.boolean().default(false),
  beamThicknessMm: positiveOrMissing,
  iyCm4: positiveOrMissing,
  welCm3: positiveOrMissing,
  avCm2: positiveOrMissing,
  fyMpa: positiveOrMissing,
  eMpa: positiveOrMissing,
  gammaM0: positiveOrMissing,
  deflectionDivisor: positiveOrMissing,
  uprightProfile: z.string().default(""),
  bracing: z.string().default(""),
  connector: z.string().default(""),
  connectionResistanceKn: positiveOrMissing,
  connectionSourceId: databaseIdSchema.nullable().default(null),
  connectionSource: z.string().default(""),
  connectionDataVerified: z.boolean().default(false),
  basePlate: z.string().default(""),
  anchors: z.string().default(""),
  slab: z.string().default(""),
  actions: z.string().default(""),
});

export type AprInputs = z.infer<typeof aprInputSchema>;
export type CheckStatus = "cumple_preliminar" | "no_cumple_preliminar" | "no_evaluable";

export interface AprCheck {
  code: string;
  name: string;
  demand: number | null;
  resistance: number | null;
  ratio: number | null;
  unit: string | null;
  criterion: string;
  status: CheckStatus;
  justification: string;
  missingData: string[];
}

export interface AprResult {
  engine: typeof APR_ENGINE;
  version: typeof APR_ENGINE_VERSION;
  tier: "calculo_preliminar";
  overallStatus: "INCOMPLETO / NO EVALUABLE";
  globalCapacity: null;
  summary: {
    levelLoadKn: number | null;
    loadPerBeamKn: number | null;
    lineLoadKnPerM: number | null;
    maxMomentKnm: number | null;
    maxShearKn: number | null;
    deflectionMm: number | null;
    deflectionLimitMm: number | null;
  };
  checks: AprCheck[];
  missingData: string[];
  assumptions: string[];
  equations: string[];
  warnings: string[];
  units: Record<string, string>;
}

const GRAVITY = 9.81;

function missingValue(value: number | null, label: string, target: string[]) {
  if (value === null) target.push(label);
}

function unavailable(
  code: string,
  name: string,
  missingData: string[],
  justification: string,
): AprCheck {
  return {
    code,
    name,
    demand: null,
    resistance: null,
    ratio: null,
    unit: null,
    criterion: "No se emite ratio ni capacidad sin las entradas críticas.",
    status: "no_evaluable",
    justification,
    missingData,
  };
}

function ratioStatus(ratio: number): CheckStatus {
  return ratio <= 1 ? "cumple_preliminar" : "no_cumple_preliminar";
}

export function calculateApr(input: AprInputs): AprResult {
  const commonMissing: string[] = [];
  missingValue(input.spanMm, "Luz del larguero (mm)", commonMissing);
  missingValue(input.palletsPerLevel, "Palés por nivel", commonMissing);
  missingValue(input.palletMassKg, "Masa bruta por palé (kg)", commonMissing);

  const levelLoadKn =
    commonMissing.length === 0
      ? ((input.palletsPerLevel ?? 0) * (input.palletMassKg ?? 0) * GRAVITY) / 1000
      : null;
  const loadPerBeamKn = levelLoadKn === null ? null : levelLoadKn / 2;
  const lineLoadKnPerM =
    loadPerBeamKn === null ? null : loadPerBeamKn / ((input.spanMm ?? 1) / 1000);
  const maxMomentKnm =
    lineLoadKnPerM === null ? null : (lineLoadKnPerM * ((input.spanMm ?? 0) / 1000) ** 2) / 8;
  const maxShearKn =
    lineLoadKnPerM === null ? null : (lineLoadKnPerM * ((input.spanMm ?? 0) / 1000)) / 2;

  const bendingMissing = [...commonMissing];
  missingValue(input.welCm3, "Módulo resistente elástico Wel (cm³)", bendingMissing);
  missingValue(input.fyMpa, "Límite elástico fy (MPa)", bendingMissing);
  missingValue(input.gammaM0, "Coeficiente parcial γM0 configurado", bendingMissing);

  const bendingResistance =
    input.welCm3 !== null && input.fyMpa !== null && input.gammaM0 !== null
      ? (input.welCm3 * input.fyMpa) / (1000 * input.gammaM0)
      : null;
  const bendingRatio =
    maxMomentKnm !== null && bendingResistance !== null ? maxMomentKnm / bendingResistance : null;

  const shearMissing = [...commonMissing];
  missingValue(input.avCm2, "Área a cortante Av (cm²)", shearMissing);
  missingValue(input.fyMpa, "Límite elástico fy (MPa)", shearMissing);
  missingValue(input.gammaM0, "Coeficiente parcial γM0 configurado", shearMissing);
  const shearResistance =
    input.avCm2 !== null && input.fyMpa !== null && input.gammaM0 !== null
      ? (input.avCm2 * input.fyMpa) / (Math.sqrt(3) * input.gammaM0 * 10)
      : null;
  const shearRatio =
    maxShearKn !== null && shearResistance !== null ? maxShearKn / shearResistance : null;

  const deflectionMissing = [...commonMissing];
  missingValue(input.iyCm4, "Inercia Iy (cm⁴)", deflectionMissing);
  missingValue(input.eMpa, "Módulo elástico E (MPa)", deflectionMissing);
  missingValue(
    input.deflectionDivisor,
    "Límite de flecha configurado (L/divisor)",
    deflectionMissing,
  );
  const deflectionMm =
    lineLoadKnPerM !== null && input.spanMm !== null && input.iyCm4 !== null && input.eMpa !== null
      ? (5 * lineLoadKnPerM * input.spanMm ** 4) / (384 * input.eMpa * input.iyCm4 * 10000)
      : null;
  const deflectionLimitMm =
    input.spanMm !== null && input.deflectionDivisor !== null
      ? input.spanMm / input.deflectionDivisor
      : null;
  const deflectionRatio =
    deflectionMm !== null && deflectionLimitMm !== null ? deflectionMm / deflectionLimitMm : null;

  const checks: AprCheck[] = [
    bendingMissing.length > 0 || bendingRatio === null
      ? unavailable(
          "APR-BEAM-BEND",
          "Larguero · flexión",
          bendingMissing,
          "No es posible calcular la resistencia a flexión del larguero.",
        )
      : {
          code: "APR-BEAM-BEND",
          name: "Larguero · flexión",
          demand: maxMomentKnm,
          resistance: bendingResistance,
          ratio: bendingRatio,
          unit: "kN·m",
          criterion: "MEd / MRd ≤ 1, con el γM0 introducido y sin implicar conformidad normativa.",
          status: ratioStatus(bendingRatio),
          justification:
            "Viga biapoyada aislada con reparto igual entre dos largueros y carga uniformemente distribuida equivalente.",
          missingData: [],
        },
    shearMissing.length > 0 || shearRatio === null
      ? unavailable(
          "APR-BEAM-SHEAR",
          "Larguero · cortante",
          shearMissing,
          "No es posible calcular la resistencia a cortante del larguero.",
        )
      : {
          code: "APR-BEAM-SHEAR",
          name: "Larguero · cortante",
          demand: maxShearKn,
          resistance: shearResistance,
          ratio: shearRatio,
          unit: "kN",
          criterion: "VEd / VRd ≤ 1; resistencia plástica a cortante con el γM0 introducido.",
          status: ratioStatus(shearRatio),
          justification:
            "Cortante máximo en el apoyo de una viga biapoyada bajo carga uniforme equivalente.",
          missingData: [],
        },
    deflectionMissing.length > 0 || deflectionRatio === null
      ? unavailable(
          "APR-BEAM-DEFL",
          "Larguero · flecha",
          deflectionMissing,
          "No es posible calcular o contrastar la flecha del larguero.",
        )
      : {
          code: "APR-BEAM-DEFL",
          name: "Larguero · flecha",
          demand: deflectionMm,
          resistance: deflectionLimitMm,
          ratio: deflectionRatio,
          unit: "mm",
          criterion:
            "δ / δlím ≤ 1. El divisor L/divisor es una entrada del usuario, no un umbral normativo presumido.",
          status: ratioStatus(deflectionRatio),
          justification:
            "Flecha elástica de viga biapoyada con carga uniforme; no incluye holguras, plastificación ni deformación de conectores.",
          missingData: [],
        },
  ];

  const connectionMissing: string[] = [];
  if (input.connectionResistanceKn === null)
    connectionMissing.push("Resistencia de la conexión larguero-montante (kN)");
  if (!input.connectionSourceId) connectionMissing.push("Evidencia estructurada de la conexión");
  if (!input.connectionSource.trim())
    connectionMissing.push("Fuente primaria, revisión y página de la conexión");
  if (!input.connectionDataVerified)
    connectionMissing.push("Verificación documental de los datos de conexión");
  if (maxShearKn === null) connectionMissing.push(...commonMissing);
  checks.push(
    connectionMissing.length > 0 || maxShearKn === null
      ? unavailable(
          "APR-CONNECTION",
          "Conexión larguero-montante",
          [...new Set(connectionMissing)],
          "No se calcula la conexión sin resistencia trazable y verificada.",
        )
      : {
          code: "APR-CONNECTION",
          name: "Conexión larguero-montante",
          demand: maxShearKn,
          resistance: input.connectionResistanceKn,
          ratio: maxShearKn / (input.connectionResistanceKn ?? 1),
          unit: "kN",
          criterion:
            "Demanda de reacción / resistencia documentada ≤ 1; solo con evidencia verificada en servidor.",
          status: ratioStatus(maxShearKn / (input.connectionResistanceKn ?? 1)),
          justification: `Fuente declarada: ${input.connectionSource}. No incluye comprobación de soldaduras, tornillos ni montante salvo que la fuente los cubra.`,
          missingData: [],
        },
  );

  checks.push(
    unavailable(
      "APR-UPRIGHT",
      "Montantes y bastidor · estabilidad",
      [
        "Geometría efectiva y propiedades del perfil de montante",
        "Longitudes y coeficientes de pandeo justificados",
        "Condiciones de apoyo y arriostramiento",
        "Acciones horizontales, imperfecciones y esbeltez",
        "Modelo resistente global del bastidor",
      ],
      "El módulo preliminar no declara capacidad global de bastidor ni aplica una fórmula simplificada de estabilidad.",
    ),
    unavailable(
      "APR-BASE",
      "Placa base, anclajes y losa",
      [
        "Geometría y material de placa base",
        "Tipo, geometría y resistencia trazable de anclajes",
        "Resistencia, espesor y armado de la losa",
        "Distancias a bordes y acciones de instalación",
      ],
      "No se evalúan placas, anclajes o losa sin sus datos específicos y condiciones de instalación.",
    ),
  );

  const allMissing = [...new Set(checks.flatMap((check) => check.missingData))];

  return {
    engine: APR_ENGINE,
    version: APR_ENGINE_VERSION,
    tier: "calculo_preliminar",
    overallStatus: "INCOMPLETO / NO EVALUABLE",
    globalCapacity: null,
    summary: {
      levelLoadKn,
      loadPerBeamKn,
      lineLoadKnPerM,
      maxMomentKnm,
      maxShearKn,
      deflectionMm,
      deflectionLimitMm,
    },
    checks,
    missingData: allMissing,
    assumptions: [
      "Gravedad g = 9,81 m/s² para convertir masa en acción gravitatoria.",
      "Dos largueros por nivel y reparto de carga a partes iguales entre ambos.",
      "Esquema aislado de viga biapoyada y carga uniformemente distribuida equivalente; no reproduce cargas puntuales reales salvo justificación adicional.",
      "Propiedades elásticas del perfil sin reducciones por perforaciones, corrosión, daño, pandeo local ni interacción con el montante.",
      "Los coeficientes y el límite de flecha son entradas configuradas; la aplicación no presume su valor ni declara cumplimiento normativo.",
    ],
    equations: [
      "P_nivel = n_palés · m_palé · g / 1000  [kN]",
      "w = P_nivel / (2 · L)  [kN/m]",
      "MEd = w · L² / 8  [kN·m]",
      "VEd = w · L / 2  [kN]",
      "MRd = Wel · fy / (1000 · γM0)  [kN·m; Wel en cm³ y fy en MPa]",
      "VRd = Av · fy / (√3 · γM0 · 10)  [kN; Av en cm² y fy en MPa]",
      "δ = 5 · w · L⁴ / (384 · E · I)  [mm; w en N/mm, L en mm, E en MPa e I en mm⁴]",
    ],
    warnings: [
      "Resultado preliminar de elementos aislados: no es una capacidad admisible global ni una validación profesional.",
      "No se afirma certificación ni cumplimiento normativo. Contrastar hipótesis y ecuaciones con la documentación aplicable.",
      "Las capacidades declaradas por fabricante se muestran en un plano independiente y no se mezclan con estos resultados.",
      ...(!input.beamDataVerified
        ? [
            "Las propiedades del larguero no tienen una evidencia verificada vinculada; cualquier contraste sigue siendo preliminar y no acredita el dato de entrada.",
          ]
        : []),
      "Herramienta de apoyo: no sustituye proyecto, documentación del fabricante ni revisión de un técnico competente.",
    ],
    units: {
      length: "mm",
      mass: "kg",
      force: "kN",
      moment: "kN·m",
      stress: "MPa",
      inertia: "cm⁴",
      sectionModulus: "cm³",
      shearArea: "cm²",
      deflection: "mm",
    },
  };
}
