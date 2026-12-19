import type { ZodError } from "zod";
import { aprInputSchema } from "./apr-engine";

export const APR_FORM_STEPS = [
  {
    title: "Identificación",
    description:
      "Vincula el cálculo a un fabricante y sistema solamente cuando la relación esté confirmada.",
    fields: ["configurationName", "runBy", "manufacturerId", "systemId"],
  },
  {
    title: "Geometría y cargas",
    description:
      "Indica la configuración y las acciones conocidas. Los campos vacíos permanecen como datos ausentes.",
    fields: [
      "heightMm",
      "levels",
      "verticalPitchMm",
      "spanMm",
      "frameDepthMm",
      "bays",
      "palletsPerLevel",
      "palletMassKg",
      "centerOfGravityMm",
    ],
  },
  {
    title: "Larguero y fuentes",
    description:
      "Selecciona un componente versionado o introduce sus propiedades con una evidencia identificada.",
    fields: [
      "beamComponentId",
      "beamSourceId",
      "beamProfile",
      "beamThicknessMm",
      "iyCm4",
      "welCm3",
      "avCm2",
      "fyMpa",
      "eMpa",
      "gammaM0",
      "deflectionDivisor",
    ],
  },
  {
    title: "Conexión documentada",
    description:
      "La conexión solo se contrasta con una evidencia verificada y coherente con el sistema.",
    fields: ["connector", "connectionResistanceKn", "connectionSourceId"],
  },
  {
    title: "Bastidor y revisión",
    description:
      "Registra el resto de condiciones y revisa el alcance antes de ejecutar. No activan un cálculo global simplificado.",
    fields: ["uprightProfile", "bracing", "basePlate", "anchors", "slab", "actions"],
  },
] as const;

export const APR_FIELD_LABELS: Record<string, string> = {
  configurationName: "Nombre de la configuración",
  runBy: "Responsable de la ejecución",
  manufacturerId: "Fabricante",
  systemId: "Sistema / modelo",
  heightMm: "Altura total",
  levels: "Niveles de carga",
  verticalPitchMm: "Distancia entre niveles",
  spanMm: "Luz entre apoyos",
  frameDepthMm: "Profundidad de bastidor",
  bays: "Número de vanos",
  palletsPerLevel: "Palés por nivel",
  palletMassKg: "Masa bruta por palé",
  centerOfGravityMm: "Centro de gravedad",
  beamComponentId: "Componente de larguero",
  beamSourceId: "Evidencia del larguero",
  beamProfile: "Perfil / referencia del larguero",
  beamThicknessMm: "Espesor",
  iyCm4: "Inercia Iy",
  welCm3: "Módulo resistente Wel",
  avCm2: "Área a cortante Av",
  fyMpa: "Límite elástico fy",
  eMpa: "Módulo elástico E",
  gammaM0: "Coeficiente parcial γM0",
  deflectionDivisor: "Flecha límite L/divisor",
  connector: "Conector / referencia",
  connectionResistanceKn: "Resistencia documentada",
  connectionSourceId: "Evidencia de la conexión",
  uprightProfile: "Montante / perfil",
  bracing: "Arriostramiento",
  basePlate: "Placa base",
  anchors: "Anclajes",
  slab: "Losa y condiciones de apoyo",
  actions: "Otras acciones de la instalación",
};

function nullableNumber(form: FormData, name: string): number | null {
  const raw = String(form.get(name) ?? "").trim();
  if (!raw) return null;
  return Number(raw.replace(",", "."));
}

function textValue(form: FormData, name: string): string {
  return String(form.get(name) ?? "").trim();
}

function nullableId(form: FormData, name: string): string | null {
  return textValue(form, name) || null;
}

export function readAprForm(form: FormData) {
  return {
    configurationName: textValue(form, "configurationName"),
    runBy: textValue(form, "runBy"),
    familyCode: "APR" as const,
    manufacturerId: nullableId(form, "manufacturerId"),
    systemId: nullableId(form, "systemId"),
    heightMm: nullableNumber(form, "heightMm"),
    levels: nullableNumber(form, "levels"),
    verticalPitchMm: nullableNumber(form, "verticalPitchMm"),
    spanMm: nullableNumber(form, "spanMm"),
    frameDepthMm: nullableNumber(form, "frameDepthMm"),
    bays: nullableNumber(form, "bays"),
    palletsPerLevel: nullableNumber(form, "palletsPerLevel"),
    palletMassKg: nullableNumber(form, "palletMassKg"),
    distribution: "uniforme",
    centerOfGravityMm: nullableNumber(form, "centerOfGravityMm"),
    beamComponentId: nullableId(form, "beamComponentId"),
    beamSourceId: nullableId(form, "beamSourceId"),
    beamProfile: textValue(form, "beamProfile"),
    beamThicknessMm: nullableNumber(form, "beamThicknessMm"),
    iyCm4: nullableNumber(form, "iyCm4"),
    welCm3: nullableNumber(form, "welCm3"),
    avCm2: nullableNumber(form, "avCm2"),
    fyMpa: nullableNumber(form, "fyMpa"),
    eMpa: nullableNumber(form, "eMpa"),
    gammaM0: nullableNumber(form, "gammaM0"),
    deflectionDivisor: nullableNumber(form, "deflectionDivisor"),
    uprightProfile: textValue(form, "uprightProfile"),
    bracing: textValue(form, "bracing"),
    connector: textValue(form, "connector"),
    connectionResistanceKn: nullableNumber(form, "connectionResistanceKn"),
    connectionSourceId: nullableId(form, "connectionSourceId"),
    connectionSource: "",
    connectionDataVerified: false,
    beamSource: "",
    beamDataVerified: false,
    basePlate: textValue(form, "basePlate"),
    anchors: textValue(form, "anchors"),
    slab: textValue(form, "slab"),
    actions: textValue(form, "actions"),
  };
}

function issueMessage(path: string, code: string): string {
  if (path === "configurationName") return "Escribe un nombre de al menos 3 caracteres.";
  if (path === "runBy") return "Indica la persona responsable de la ejecución.";
  if (path === "levels" || path === "bays" || path === "palletsPerLevel")
    return "Introduce un número entero mayor que cero.";
  if (path === "centerOfGravityMm") return "Introduce cero o un número positivo.";
  if (path.endsWith("Id")) return "Selecciona un registro válido.";
  if (code === "too_small" || code === "invalid_type" || code === "invalid_format")
    return "Introduce un número mayor que cero.";
  return "Revisa este campo.";
}

export function aprFieldErrors(
  error: ZodError,
  onlyFields?: readonly string[],
): Record<string, string> {
  const allowed = onlyFields ? new Set(onlyFields) : null;
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = String(issue.path[0] ?? "formulario");
    if (allowed && !allowed.has(path)) continue;
    if (!errors[path]) errors[path] = issueMessage(path, issue.code);
  }
  return errors;
}

export function firstAprStepWithErrors(errors: Record<string, string>): number {
  const index = APR_FORM_STEPS.findIndex((step) => step.fields.some((field) => errors[field]));
  return index < 0 ? 0 : index;
}

export function validateAprForm(form: FormData, onlyFields?: readonly string[]) {
  const parsed = aprInputSchema.safeParse(readAprForm(form));
  if (parsed.success) return { data: parsed.data, errors: {} as Record<string, string> };
  return { data: null, errors: aprFieldErrors(parsed.error, onlyFields) };
}
