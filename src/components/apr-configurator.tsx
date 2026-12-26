import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Printer,
  Save,
  ShieldAlert,
} from "lucide-react";
import {
  APR_ENGINE_VERSION,
  aprInputSchema,
  type AprInputs,
  type AprResult,
} from "../lib/apr-engine";
import { executeAprCalculation } from "../lib/calculations.functions";
import { calculationQueryOptions, catalogQueryOptions } from "../lib/queries";
import {
  recordBoolean,
  recordObject,
  recordText,
  relationLabel,
  type CatalogRecord,
} from "../lib/domain";
import {
  APR_FIELD_LABELS,
  APR_FORM_STEPS,
  aprFieldErrors,
  firstAprStepWithErrors,
  readAprForm,
  validateAprForm,
} from "../lib/apr-form";
import { downloadJson, formatDate, formatNumber } from "../lib/export";
import { supabase } from "../integrations/supabase/client";
import { saveLocalRecord } from "../lib/local-first/indexed-db";
import { DemoBadge, EmptyState, Notice, PageHeader, StatusBadge } from "./ui-kit";

interface TextFieldProps {
  name: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  defaultValue?: string;
  error?: string | undefined;
  onChange?: (value: string) => void;
}

function TextField({
  name,
  label,
  placeholder,
  required = false,
  defaultValue = "",
  error,
  onChange,
}: TextFieldProps) {
  const errorId = `apr-${name}-error`;
  return (
    <div>
      <label className="field-label" htmlFor={`apr-${name}`}>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </label>
      <input
        id={`apr-${name}`}
        name={name}
        className="input-field"
        placeholder={placeholder}
        defaultValue={defaultValue}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
      />
      {error ? (
        <p id={errorId} className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface NumberFieldProps {
  name: string;
  label: string;
  unit: string;
  integer?: boolean;
  nonNegative?: boolean;
  defaultValue?: string;
  error?: string | undefined;
  onChange?: (value: string) => void;
}

function NumberField({
  name,
  label,
  unit,
  integer = false,
  nonNegative = false,
  defaultValue = "",
  error,
  onChange,
}: NumberFieldProps) {
  const errorId = `apr-${name}-error`;
  return (
    <div>
      <label className="field-label" htmlFor={`apr-${name}`}>
        {label} <span className="font-normal text-muted-foreground">({unit})</span>
      </label>
      <input
        id={`apr-${name}`}
        name={name}
        type="number"
        min={nonNegative ? "0" : "0.000001"}
        step={integer ? "1" : "any"}
        defaultValue={defaultValue}
        className="input-field font-mono"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
      />
      {error ? (
        <p id={errorId} className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function FormSection({
  title,
  description,
  children,
  hidden,
}: {
  title: string;
  description: string;
  children: ReactNode;
  hidden?: boolean;
}) {
  return (
    <section className="panel p-5" hidden={hidden}>
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-1 mb-5 text-xs leading-5 text-muted-foreground">{description}</p>
      {children}
    </section>
  );
}

function AprDiagram({ height, levels, span }: { height: string; levels: string; span: string }) {
  const parsedLevels = Number(levels);
  const beamCount =
    Number.isFinite(parsedLevels) && parsedLevels > 0 ? Math.min(8, Math.floor(parsedLevels)) : 4;
  const beams = Array.from(
    { length: beamCount },
    (_, index) => 55 + index * (210 / Math.max(1, beamCount - 1)),
  );
  return (
    <div className="panel overflow-hidden">
      <div className="border-b px-4 py-3">
        <h2 className="text-xs font-semibold">Esquema de la configuración</h2>
        <p className="mt-1 text-[10px] text-muted-foreground">
          Representación orientativa, no a escala.
        </p>
      </div>
      <svg
        viewBox="0 0 640 340"
        className="h-auto w-full bg-surface-subtle/45 text-primary"
        role="img"
        aria-label={`Esquema APR con ${levels || "niveles sin indicar"} niveles, luz ${span || "sin indicar"} milímetros y altura ${height || "sin indicar"} milímetros`}
      >
        <line x1="110" y1="35" x2="110" y2="280" stroke="currentColor" strokeWidth="12" />
        <line x1="530" y1="35" x2="530" y2="280" stroke="currentColor" strokeWidth="12" />
        {beams.map((y) => (
          <g key={y}>
            <line x1="110" y1={y} x2={530} y2={y} stroke="var(--color-accent)" strokeWidth="7" />
            <rect
              x="205"
              y={y - 19}
              width="90"
              height="15"
              rx="2"
              fill="var(--color-secondary)"
              stroke="currentColor"
            />
            <rect
              x="345"
              y={y - 19}
              width="90"
              height="15"
              rx="2"
              fill="var(--color-secondary)"
              stroke="currentColor"
            />
          </g>
        ))}
        <line x1="110" y1="305" x2="530" y2="305" stroke="var(--color-muted-foreground)" />
        <line x1="110" y1="298" x2="110" y2="312" stroke="var(--color-muted-foreground)" />
        <line x1="530" y1="298" x2="530" y2="312" stroke="var(--color-muted-foreground)" />
        <text
          x="320"
          y="326"
          textAnchor="middle"
          fill="var(--color-foreground)"
          fontSize="13"
          fontFamily="monospace"
        >
          L = {span || "—"} mm
        </text>
        <text
          x="320"
          y="20"
          textAnchor="middle"
          fill="var(--color-foreground)"
          fontSize="13"
          fontFamily="monospace"
        >
          H = {height || "—"} mm · {levels || "—"} niveles
        </text>
        <line x1="72" y1="35" x2="72" y2="280" stroke="var(--color-muted-foreground)" />
        <line x1="65" y1="35" x2="79" y2="35" stroke="var(--color-muted-foreground)" />
        <line x1="65" y1="280" x2="79" y2="280" stroke="var(--color-muted-foreground)" />
      </svg>
    </div>
  );
}

function propertyValue(
  record: CatalogRecord | undefined,
  group: "mechanical_properties" | "geometry",
  key: string,
): string {
  const value = recordObject(record, group)[key];
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return value;
  return "";
}

export function AprConfigurator({ onCalculated }: { onCalculated: (id: string) => void }) {
  const { data: snapshot } = useSuspenseQuery(catalogQueryOptions());
  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(0);
  const [furthestStep, setFurthestStep] = useState(0);
  const [manufacturerId, setManufacturerId] = useState("");
  const [systemId, setSystemId] = useState("");
  const [beamComponentId, setBeamComponentId] = useState("");
  const [beamSourceId, setBeamSourceId] = useState("");
  const [connectionSourceId, setConnectionSourceId] = useState("");
  const [height, setHeight] = useState("");
  const [levels, setLevels] = useState("");
  const [span, setSpan] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const execute = useServerFn(executeAprCalculation);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (input: AprInputs) => execute({ data: input }),
    onSuccess: async ({ id, organizationId, createdAt, payload }) => {
      queryClient.invalidateQueries({ queryKey: ["catalog"] });
      queryClient.invalidateQueries({ queryKey: ["calculation", id] });
      try {
        const { data } = await supabase.auth.getSession();
        const userId = data.session?.user.id;
        if (!userId) {
          throw new Error("No se pudo identificar la cuenta para guardar la copia local.");
        }
        await saveLocalRecord({
          id,
          userId,
          organizationId,
          recordType: "apr_calculation",
          payload,
          createdAt,
          updatedAt: createdAt,
          syncStatus: "synced",
        });
      } catch (cause) {
        setError(
          cause instanceof Error
            ? `El cálculo se guardó en la nube, pero falló la copia local: ${cause.message}`
            : "El cálculo se guardó en la nube, pero falló la copia local.",
        );
      }
      onCalculated(id);
    },
    onError: (cause) =>
      setError(cause instanceof Error ? cause.message : "No se pudo guardar el cálculo."),
  });

  const aprFamily = snapshot.system_families.find((family) => recordText(family, "code") === "APR");
  const systems = snapshot.manufacturer_systems.filter(
    (system) =>
      recordText(system, "family_id") === aprFamily?.id &&
      (!manufacturerId || recordText(system, "manufacturer_id") === manufacturerId),
  );
  const beams = snapshot.components.filter((component) => {
    if (recordText(component, "component_type") !== "larguero") return false;
    if (manufacturerId && recordText(component, "manufacturer_id") !== manufacturerId) return false;
    if (systemId && recordText(component, "system_id") !== systemId) return false;
    return true;
  });
  const selectedBeam = snapshot.components.find((component) => component.id === beamComponentId);
  const documentById = new Map(
    snapshot.technical_documents.map((document) => [document.id, document]),
  );
  const evidenceOptions = snapshot.evidence_sources.filter((evidence) => {
    if (!manufacturerId && !systemId) return true;
    const document = documentById.get(recordText(evidence, "document_id"));
    if (!document) return false;
    if (manufacturerId && recordText(document, "manufacturer_id") !== manufacturerId) return false;
    if (systemId && recordText(document, "system_id") !== systemId) return false;
    return true;
  });

  function evidenceLabel(evidence: CatalogRecord): string {
    const document = documentById.get(recordText(evidence, "document_id"));
    const demo =
      recordText(evidence, "origin_type") === "demostración" || recordBoolean(document, "is_demo");
    return `${recordText(evidence, "reference")} · rev. ${recordText(evidence, "revision") || "—"} · p. ${recordText(evidence, "page") || "—"} · ${recordText(evidence, "verification_status")}${demo ? " · ficticio demo" : ""}`;
  }

  function changeManufacturer(value: string) {
    setManufacturerId(value);
    setSystemId("");
    setBeamComponentId("");
    setBeamSourceId("");
    setConnectionSourceId("");
  }

  function changeSystem(value: string) {
    const system = snapshot.manufacturer_systems.find((item) => item.id === value);
    setSystemId(value);
    if (system) setManufacturerId(recordText(system, "manufacturer_id"));
    setBeamComponentId("");
    setBeamSourceId("");
    setConnectionSourceId("");
  }

  function changeBeam(value: string) {
    const component = snapshot.components.find((item) => item.id === value);
    setBeamComponentId(value);
    setBeamSourceId(recordText(component, "source_id"));
  }

  function continueToNextStep() {
    if (!formRef.current) return;
    const currentStep = APR_FORM_STEPS[step];
    if (!currentStep) return;
    const validation = validateAprForm(new FormData(formRef.current), currentStep.fields);
    if (Object.keys(validation.errors).length > 0) {
      setFieldErrors(validation.errors);
      setError("Revisa los campos señalados antes de continuar.");
      return;
    }
    setFieldErrors({});
    setError("");
    const nextStep = Math.min(APR_FORM_STEPS.length - 1, step + 1);
    setStep(nextStep);
    setFurthestStep((current) => Math.max(current, nextStep));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (step < APR_FORM_STEPS.length - 1) {
      continueToNextStep();
      return;
    }
    const form = new FormData(event.currentTarget);
    const parsed = aprInputSchema.safeParse(readAprForm(form));
    if (!parsed.success) {
      const errors = aprFieldErrors(parsed.error);
      setFieldErrors(errors);
      setStep(firstAprStepWithErrors(errors));
      setError(
        "Hay campos que necesitan revisión. Los datos ausentes seguirán bloqueando las comprobaciones que los requieran.",
      );
      return;
    }
    const selectedSystem = snapshot.manufacturer_systems.find(
      (system) => system.id === parsed.data.systemId,
    );
    if (selectedSystem && recordText(selectedSystem, "family_id") !== aprFamily?.id) {
      setFieldErrors({ systemId: "El sistema seleccionado no pertenece a la familia APR." });
      setStep(0);
      setError("La relación entre familia y sistema no es válida.");
      return;
    }
    if (
      selectedSystem &&
      parsed.data.manufacturerId &&
      recordText(selectedSystem, "manufacturer_id") !== parsed.data.manufacturerId
    ) {
      setFieldErrors({
        manufacturerId: "El fabricante no coincide con el sistema seleccionado.",
        systemId: "Selecciona un sistema de este fabricante.",
      });
      setStep(0);
      setError("La relación entre fabricante y sistema no es válida.");
      return;
    }
    mutation.mutate(parsed.data);
  }

  const currentStep = APR_FORM_STEPS[step] ?? APR_FORM_STEPS[0];
  const selectedBeamSource = snapshot.evidence_sources.find(
    (evidence) => evidence.id === beamSourceId,
  );
  const selectedConnectionSource = snapshot.evidence_sources.find(
    (evidence) => evidence.id === connectionSourceId,
  );

  return (
    <div>
      <PageHeader
        eyebrow={`APR / motor preliminar v${APR_ENGINE_VERSION}`}
        title="Configurador y cálculo APR"
        description="Un recorrido por pasos para introducir datos trazables, revisar los ausentes y ejecutar únicamente las comprobaciones disponibles."
      />
      <Notice title="El bastidor completo queda siempre no evaluable en esta versión">
        Este módulo no calcula estabilidad global, placas base, anclajes ni losa. Por tanto, nunca
        emite una capacidad admisible global ni una validación profesional.
      </Notice>

      <ol
        className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-5"
        aria-label="Pasos del cálculo APR"
      >
        {APR_FORM_STEPS.map((item, index) => (
          <li key={item.title}>
            <button
              type="button"
              className={`flex min-h-16 w-full items-center gap-3 rounded-md border px-3 py-2 text-left ${index === step ? "border-primary bg-primary/5" : index < furthestStep && index !== step ? "bg-surface-subtle" : "bg-card text-muted-foreground"}`}
              onClick={() => {
                if (index <= furthestStep) {
                  setStep(index);
                  setError("");
                  setFieldErrors({});
                }
              }}
              disabled={index > furthestStep}
              aria-current={index === step ? "step" : undefined}
            >
              <span
                className={`flex size-7 shrink-0 items-center justify-center rounded-full font-mono text-xs ${index < furthestStep && index !== step ? "bg-success text-success-foreground" : "bg-secondary text-secondary-foreground"}`}
              >
                {index < furthestStep && index !== step ? <Check className="size-4" /> : index + 1}
              </span>
              <span className="min-w-0 text-xs font-semibold">{item.title}</span>
            </button>
          </li>
        ))}
      </ol>

      <form
        ref={formRef}
        onSubmit={submit}
        noValidate
        className="mt-5 grid items-start gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(310px,0.55fr)]"
      >
        <div className="space-y-5">
          <div aria-live="polite" className="sr-only">
            Paso {step + 1} de {APR_FORM_STEPS.length}: {currentStep.title}
          </div>
          <FormSection
            title="1. Identificación y procedencia"
            description={APR_FORM_STEPS[0].description}
            hidden={step !== 0}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <TextField
                name="configurationName"
                label="Nombre de la configuración"
                placeholder="Ej.: Nivel APR · revisión documental"
                required
                error={fieldErrors["configurationName"]}
              />
              <TextField
                name="runBy"
                label="Responsable de la ejecución"
                placeholder="Nombre y apellidos"
                required
                error={fieldErrors["runBy"]}
              />
              <div>
                <label className="field-label" htmlFor="apr-manufacturerId">
                  Fabricante
                </label>
                <select
                  id="apr-manufacturerId"
                  name="manufacturerId"
                  className="input-field"
                  value={manufacturerId}
                  aria-invalid={Boolean(fieldErrors["manufacturerId"])}
                  onChange={(event) => changeManufacturer(event.target.value)}
                >
                  <option value="">Sin vincular</option>
                  {snapshot.manufacturers.map((manufacturer) => (
                    <option key={manufacturer.id} value={manufacturer.id}>
                      {recordText(manufacturer, "brand_name")}
                      {recordBoolean(manufacturer, "is_demo") ? " · ficticio demo" : ""}
                    </option>
                  ))}
                </select>
                {fieldErrors["manufacturerId"] ? (
                  <p className="mt-1.5 text-xs text-destructive">{fieldErrors["manufacturerId"]}</p>
                ) : null}
              </div>
              <div>
                <label className="field-label" htmlFor="apr-systemId">
                  Sistema / modelo APR
                </label>
                <select
                  id="apr-systemId"
                  name="systemId"
                  className="input-field"
                  value={systemId}
                  aria-invalid={Boolean(fieldErrors["systemId"])}
                  onChange={(event) => changeSystem(event.target.value)}
                >
                  <option value="">Sin vincular</option>
                  {systems.map((system) => (
                    <option key={system.id} value={system.id}>
                      {recordText(system, "commercial_name")}
                      {recordBoolean(system, "is_demo") ? " · ficticio demo" : ""}
                    </option>
                  ))}
                </select>
                {fieldErrors["systemId"] ? (
                  <p className="mt-1.5 text-xs text-destructive">{fieldErrors["systemId"]}</p>
                ) : (
                  <p className="field-help">
                    La selección de un sistema fija también su fabricante.
                  </p>
                )}
              </div>
            </div>
          </FormSection>

          <FormSection
            title="2. Geometría y acciones"
            description={APR_FORM_STEPS[1].description}
            hidden={step !== 1}
          >
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              <NumberField
                name="heightMm"
                label="Altura total"
                unit="mm"
                onChange={setHeight}
                error={fieldErrors["heightMm"]}
              />
              <NumberField
                name="levels"
                label="Niveles de carga"
                unit="n.º"
                integer
                onChange={setLevels}
                error={fieldErrors["levels"]}
              />
              <NumberField
                name="verticalPitchMm"
                label="Distancia entre niveles"
                unit="mm"
                error={fieldErrors["verticalPitchMm"]}
              />
              <NumberField
                name="spanMm"
                label="Luz entre apoyos"
                unit="mm"
                onChange={setSpan}
                error={fieldErrors["spanMm"]}
              />
              <NumberField
                name="frameDepthMm"
                label="Profundidad de bastidor"
                unit="mm"
                error={fieldErrors["frameDepthMm"]}
              />
              <NumberField
                name="bays"
                label="Número de vanos"
                unit="n.º"
                integer
                error={fieldErrors["bays"]}
              />
              <NumberField
                name="palletsPerLevel"
                label="Palés por nivel"
                unit="n.º"
                integer
                error={fieldErrors["palletsPerLevel"]}
              />
              <NumberField
                name="palletMassKg"
                label="Masa bruta por palé"
                unit="kg"
                error={fieldErrors["palletMassKg"]}
              />
              <NumberField
                name="centerOfGravityMm"
                label="Centro de gravedad"
                unit="mm"
                nonNegative
                error={fieldErrors["centerOfGravityMm"]}
              />
            </div>
            <p className="mt-4 rounded-md bg-secondary/50 px-3 py-2 text-xs leading-5 text-muted-foreground">
              <strong className="text-foreground">Modelo de carga:</strong> uniformemente
              distribuida equivalente. Otras distribuciones requieren un modelo distinto y no se
              evalúan aquí.
            </p>
          </FormSection>

          <FormSection
            title="3. Larguero, material y evidencia"
            description={APR_FORM_STEPS[2].description}
            hidden={step !== 2}
          >
            <div className="mb-5 grid gap-4 md:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="apr-beamComponentId">
                  Componente versionado
                </label>
                <select
                  id="apr-beamComponentId"
                  name="beamComponentId"
                  className="input-field"
                  value={beamComponentId}
                  onChange={(event) => changeBeam(event.target.value)}
                >
                  <option value="">Introducción manual</option>
                  {beams.map((component) => (
                    <option key={component.id} value={component.id}>
                      {recordText(component, "reference")} · rev.{" "}
                      {recordText(component, "revision")}
                      {recordBoolean(component, "is_demo") ? " · ficticio demo" : ""}
                    </option>
                  ))}
                </select>
                <p className="field-help">
                  Al elegirlo, se cargan sus valores y el servidor vuelve a contrastarlos con la
                  revisión guardada.
                </p>
              </div>
              <div>
                <label className="field-label" htmlFor="apr-beamSourceId">
                  Evidencia de las propiedades
                </label>
                <select
                  id="apr-beamSourceId"
                  name="beamSourceId"
                  className="input-field"
                  value={beamSourceId}
                  onChange={(event) => setBeamSourceId(event.target.value)}
                >
                  <option value="">Sin evidencia vinculada</option>
                  {evidenceOptions.map((evidence) => (
                    <option key={evidence.id} value={evidence.id}>
                      {evidenceLabel(evidence)}
                    </option>
                  ))}
                </select>
                <p className="field-help">
                  Una evidencia pendiente no se presenta como verificación documental.
                </p>
              </div>
            </div>
            <div
              key={beamComponentId || "manual"}
              className="grid gap-4 sm:grid-cols-2 md:grid-cols-3"
            >
              <div className="md:col-span-2">
                <TextField
                  name="beamProfile"
                  label="Perfil / referencia del larguero"
                  placeholder="Referencia exacta del fabricante"
                  defaultValue={recordText(selectedBeam, "reference")}
                  error={fieldErrors["beamProfile"]}
                />
              </div>
              <NumberField
                name="beamThicknessMm"
                label="Espesor"
                unit="mm"
                defaultValue={propertyValue(selectedBeam, "geometry", "thickness_mm")}
                error={fieldErrors["beamThicknessMm"]}
              />
              <NumberField
                name="iyCm4"
                label="Inercia Iy"
                unit="cm⁴"
                defaultValue={propertyValue(selectedBeam, "mechanical_properties", "iy_cm4")}
                error={fieldErrors["iyCm4"]}
              />
              <NumberField
                name="welCm3"
                label="Módulo resistente Wel"
                unit="cm³"
                defaultValue={propertyValue(selectedBeam, "mechanical_properties", "wel_cm3")}
                error={fieldErrors["welCm3"]}
              />
              <NumberField
                name="avCm2"
                label="Área a cortante Av"
                unit="cm²"
                defaultValue={propertyValue(selectedBeam, "mechanical_properties", "av_cm2")}
                error={fieldErrors["avCm2"]}
              />
              <NumberField
                name="fyMpa"
                label="Límite elástico fy"
                unit="MPa"
                defaultValue={propertyValue(selectedBeam, "mechanical_properties", "fy_mpa")}
                error={fieldErrors["fyMpa"]}
              />
              <NumberField
                name="eMpa"
                label="Módulo elástico E"
                unit="MPa"
                defaultValue={propertyValue(selectedBeam, "mechanical_properties", "e_mpa")}
                error={fieldErrors["eMpa"]}
              />
              <NumberField
                name="gammaM0"
                label="Coeficiente parcial γM0"
                unit="configurado"
                defaultValue={propertyValue(selectedBeam, "mechanical_properties", "gamma_m0")}
                error={fieldErrors["gammaM0"]}
              />
              <NumberField
                name="deflectionDivisor"
                label="Flecha límite L/divisor"
                unit="divisor"
                defaultValue={propertyValue(
                  selectedBeam,
                  "mechanical_properties",
                  "deflection_divisor",
                )}
                error={fieldErrors["deflectionDivisor"]}
              />
            </div>
          </FormSection>

          <FormSection
            title="4. Conexión larguero-montante"
            description={APR_FORM_STEPS[3].description}
            hidden={step !== 3}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <TextField
                name="connector"
                label="Conector / referencia"
                error={fieldErrors["connector"]}
              />
              <NumberField
                name="connectionResistanceKn"
                label="Resistencia documentada"
                unit="kN"
                error={fieldErrors["connectionResistanceKn"]}
              />
              <div className="md:col-span-2">
                <label className="field-label" htmlFor="apr-connectionSourceId">
                  Evidencia verificada de la conexión
                </label>
                <select
                  id="apr-connectionSourceId"
                  name="connectionSourceId"
                  className="input-field"
                  value={connectionSourceId}
                  onChange={(event) => setConnectionSourceId(event.target.value)}
                >
                  <option value="">Sin evidencia vinculada · conexión no evaluable</option>
                  {evidenceOptions.map((evidence) => (
                    <option key={evidence.id} value={evidence.id}>
                      {evidenceLabel(evidence)}
                    </option>
                  ))}
                </select>
                <p className="field-help">
                  El servidor comprueba estado, documento, revisión, página, condiciones y
                  coherencia. Ya no basta una confirmación manual.
                </p>
              </div>
            </div>
          </FormSection>

          <FormSection
            title="5. Bastidor, instalación y revisión"
            description={APR_FORM_STEPS[4].description}
            hidden={step !== 4}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <TextField
                name="uprightProfile"
                label="Montante / perfil"
                error={fieldErrors["uprightProfile"]}
              />
              <TextField name="bracing" label="Arriostramiento" error={fieldErrors["bracing"]} />
              <TextField name="basePlate" label="Placa base" error={fieldErrors["basePlate"]} />
              <TextField name="anchors" label="Anclajes" error={fieldErrors["anchors"]} />
              <TextField
                name="slab"
                label="Losa y condiciones de apoyo"
                error={fieldErrors["slab"]}
              />
              <TextField
                name="actions"
                label="Otras acciones de la instalación"
                error={fieldErrors["actions"]}
              />
            </div>
            <div className="mt-5 rounded-md border bg-surface-subtle/60 p-4 text-xs leading-5">
              <p className="font-semibold">Antes de ejecutar</p>
              <p className="mt-1 text-muted-foreground">
                Se guardarán las entradas exactas, las fuentes seleccionadas y la versión del motor.
                Los datos vacíos no se completan automáticamente.
              </p>
            </div>
          </FormSection>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              className="button-secondary"
              disabled={step === 0}
              onClick={() => {
                setStep((current) => Math.max(0, current - 1));
                setError("");
                setFieldErrors({});
              }}
            >
              <ArrowLeft className="size-4" />
              Anterior
            </button>
            {step < APR_FORM_STEPS.length - 1 ? (
              <button type="button" className="button-primary" onClick={continueToNextStep}>
                Continuar
                <ArrowRight className="size-4" />
              </button>
            ) : (
              <span className="text-xs text-muted-foreground">
                Paso final: revisa y ejecuta desde el panel lateral.
              </span>
            )}
          </div>
        </div>

        <aside className="space-y-5 xl:sticky xl:top-24">
          <AprDiagram height={height} levels={levels} span={span} />
          <section className="panel p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">Alcance de la ejecución</h2>
              <span className="font-mono text-[10px] text-muted-foreground">
                {step + 1}/{APR_FORM_STEPS.length}
              </span>
            </div>
            <ul className="mt-4 space-y-3 text-xs leading-5">
              <li className="flex gap-2">
                <Calculator className="mt-0.5 size-4 shrink-0 text-primary" />
                Flexión, cortante y flecha del larguero con datos completos.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                Conexión únicamente con evidencia verificada en servidor.
              </li>
              <li className="flex gap-2">
                <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning-foreground" />
                Bastidor, placa base, anclajes y losa: no evaluables.
              </li>
            </ul>
            <div className="mt-4 border-t pt-4 text-xs leading-5">
              <p>
                <span className="text-muted-foreground">Larguero:</span>{" "}
                {selectedBeam
                  ? `${recordText(selectedBeam, "reference")} · rev. ${recordText(selectedBeam, "revision")}`
                  : "introducción manual"}
              </p>
              <p className="mt-2">
                <span className="text-muted-foreground">Fuente de larguero:</span>{" "}
                {selectedBeamSource ? (
                  <StatusBadge status={recordText(selectedBeamSource, "verification_status")} />
                ) : (
                  "sin vincular"
                )}
              </p>
              <p className="mt-2">
                <span className="text-muted-foreground">Fuente de conexión:</span>{" "}
                {selectedConnectionSource ? (
                  <StatusBadge
                    status={recordText(selectedConnectionSource, "verification_status")}
                  />
                ) : (
                  "sin vincular"
                )}
              </p>
            </div>
          </section>
          {error ? (
            <div aria-live="assertive">
              <Notice title="No se pudo continuar" tone="danger">
                {error}
              </Notice>
            </div>
          ) : null}
          {step === APR_FORM_STEPS.length - 1 ? (
            <button type="submit" className="button-primary w-full" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Save className="size-4 animate-pulse" />
              ) : (
                <Calculator className="size-4" />
              )}
              {mutation.isPending ? "Guardando y calculando…" : "Guardar y calcular APR"}
            </button>
          ) : null}
          <p className="text-center text-[10px] leading-4 text-muted-foreground">
            Al ejecutar se crea una configuración y una ejecución persistente. No se sobrescriben
            cálculos anteriores.
          </p>
        </aside>
      </form>
    </div>
  );
}

export function SavedCalculation({ id }: { id: string }) {
  const { data } = useSuspenseQuery(calculationQueryOptions(id));
  const { data: snapshot } = useSuspenseQuery(catalogQueryOptions());
  if (!data) {
    return (
      <EmptyState
        title="Cálculo no encontrado"
        description="La ejecución indicada no existe o ya no está disponible."
        action={
          <Link to="/configurador" search={{ run: "" }} className="button-primary">
            <ArrowLeft className="size-4" />
            Volver al configurador
          </Link>
        }
      />
    );
  }
  // Las filas de Supabase llegan con columnas jsonb tipadas como Json; aquí se leen como registros del catálogo.
  const run = data.run as unknown as CatalogRecord;
  const configuration = (data.configuration ?? undefined) as unknown as CatalogRecord | undefined;
  const result = run["results"] as unknown as AprResult;
  const inputs = run["inputs"] as unknown as AprInputs;
  const sources = Array.isArray(run["sources"])
    ? (run["sources"] as unknown as CatalogRecord[])
    : [];
  const manufacturerId = recordText(configuration, "manufacturer_id");
  const systemId = recordText(configuration, "system_id");
  const manufacturer = relationLabel(snapshot.manufacturers, manufacturerId);
  const declaredLoads = snapshot.load_tables.filter(
    (load) => systemId && recordText(load, "system_id") === systemId,
  );

  return (
    <div>
      <PageHeader
        eyebrow={`Ejecución guardada / ${run.id}`}
        title={recordText(configuration, "name") || "Informe de cálculo APR"}
        description={`${recordText(run, "engine")} · versión ${recordText(run, "engine_version")} · ${formatDate(recordText(run, "created_at"), true)} · responsable: ${recordText(run, "run_by")}`}
        actions={
          <div className="no-print flex flex-wrap gap-2">
            <Link to="/configurador" search={{ run: "" }} className="button-secondary">
              <ArrowLeft className="size-4" />
              Nuevo cálculo
            </Link>
            <button
              className="button-secondary"
              onClick={() => downloadJson(data, `verificaracks-calculo-${run.id}.json`)}
            >
              <Download className="size-4" />
              Exportar JSON
            </button>
            <button className="button-primary" onClick={() => window.print()}>
              <Printer className="size-4" />
              Imprimir / guardar PDF
            </button>
          </div>
        }
      />
      <Notice title="INCOMPLETO / NO EVALUABLE como capacidad global" tone="warning">
        Las comprobaciones de elementos aislados no constituyen una capacidad admisible del sistema.
        El bastidor, la estabilidad, los anclajes y la losa requieren evaluación específica.
      </Notice>

      <section className="panel mt-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Resumen de demandas</p>
            <h2 className="mt-1 text-base font-semibold">
              Larguero bajo carga uniforme equivalente
            </h2>
          </div>
          {recordBoolean(configuration, "is_demo") ? <DemoBadge /> : null}
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Carga por nivel", result.summary.levelLoadKn, "kN"],
            ["Carga por larguero", result.summary.loadPerBeamKn, "kN"],
            ["Carga lineal", result.summary.lineLoadKnPerM, "kN/m"],
            ["Momento máximo MEd", result.summary.maxMomentKnm, "kN·m"],
            ["Cortante máximo VEd", result.summary.maxShearKn, "kN"],
            [
              "Flecha / límite",
              result.summary.deflectionMm,
              "mm",
              result.summary.deflectionLimitMm,
            ],
          ].map(([label, value, unit, limit]) => (
            <div key={String(label)} className="rounded-md border bg-surface-subtle/45 p-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mono-value mt-2 text-lg font-semibold">
                {formatNumber(value as number | null)}{" "}
                <span className="text-xs font-normal">{unit}</span>
              </p>
              {typeof limit === "number" ? (
                <p className="mt-1 text-[10px] text-muted-foreground">
                  Límite configurado: {formatNumber(limit, "mm")}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      <section className="panel mt-5 overflow-hidden">
        <header className="border-b px-5 py-4">
          <h2 className="text-base font-semibold">Comprobaciones independientes</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Demanda, resistencia, ratio y justificación se muestran por separado.
          </p>
        </header>
        <div className="divide-y">
          {result.checks.map((check) => (
            <article key={check.code} className="avoid-break p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] text-muted-foreground">{check.code}</p>
                  <h3 className="mt-1 text-sm font-semibold">{check.name}</h3>
                </div>
                <StatusBadge status={check.status} />
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-md bg-surface-subtle/60 p-3">
                  <p className="text-[10px] text-muted-foreground uppercase">Demanda</p>
                  <p className="mono-value mt-1">
                    {formatNumber(check.demand)} {check.unit ?? ""}
                  </p>
                </div>
                <div className="rounded-md bg-surface-subtle/60 p-3">
                  <p className="text-[10px] text-muted-foreground uppercase">
                    Resistencia / límite
                  </p>
                  <p className="mono-value mt-1">
                    {formatNumber(check.resistance)} {check.unit ?? ""}
                  </p>
                </div>
                <div className="rounded-md bg-surface-subtle/60 p-3">
                  <p className="text-[10px] text-muted-foreground uppercase">Ratio</p>
                  <p className="mono-value mt-1">{formatNumber(check.ratio)}</p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-5">
                <strong>Criterio:</strong> {check.criterion}
              </p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{check.justification}</p>
              {check.missingData.length > 0 ? (
                <div className="mt-3 rounded-md bg-warning/45 p-3">
                  <p className="text-xs font-semibold">Datos o modelo necesario:</p>
                  <ul className="mt-1 list-disc pl-5 text-xs leading-5 text-muted-foreground">
                    {check.missingData.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="panel p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <FileText className="size-4 text-primary" />
            Hipótesis de cálculo
          </h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-xs leading-5 text-muted-foreground">
            {result.assumptions.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        <section className="panel p-5">
          <h2 className="text-sm font-semibold">Ecuaciones y unidades</h2>
          <ol className="mt-4 space-y-2 font-mono text-[11px] leading-5 text-muted-foreground">
            {result.equations.map((item, index) => (
              <li key={item}>
                <span className="text-primary">{index + 1}.</span> {item}
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="panel mt-5 p-5">
        <h2 className="text-sm font-semibold">Trazabilidad de los datos utilizados</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-md border p-4">
            <p className="eyebrow">Larguero</p>
            <p className="mt-2 text-sm font-medium">
              {inputs.beamProfile || "Referencia no indicada"}
            </p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {inputs.beamSource ||
                "Sin evidencia documental vinculada; las propiedades no se presentan como verificadas."}
            </p>
          </div>
          <div className="rounded-md border p-4">
            <p className="eyebrow">Conexión</p>
            <p className="mt-2 text-sm font-medium">
              {inputs.connector || "Referencia no indicada"}
            </p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {inputs.connectionSource || "Sin evidencia verificada; comprobación no evaluable."}
            </p>
          </div>
        </div>
      </section>

      <section className="panel mt-5 p-5">
        <h2 className="text-sm font-semibold">Fuentes y revisiones vinculadas</h2>
        {sources.length === 0 ? (
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            No hay fuentes vinculadas. La ausencia de fuentes no se sustituye por supuestos.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Uso</th>
                  <th>Fuente</th>
                  <th>Revisión</th>
                  <th>Página</th>
                  <th>Condiciones</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {sources.map((source) => (
                  <tr key={`${recordText(source, "source_role")}-${source.id}`}>
                    <td>{recordText(source, "source_role") || "Sistema"}</td>
                    <td>
                      {recordText(source, "title") || recordText(source, "reference")}
                      {recordBoolean(source, "is_demo") ||
                      recordText(source, "origin_type") === "demostración" ? (
                        <span className="ml-2">
                          <DemoBadge />
                        </span>
                      ) : null}
                    </td>
                    <td className="mono-value">{recordText(source, "revision") || "—"}</td>
                    <td>{recordText(source, "page") || "—"}</td>
                    <td>
                      <span className="line-clamp-3 min-w-48 text-xs leading-5">
                        {recordText(source, "application_conditions") ||
                          recordText(source, "rights_usage") ||
                          "—"}
                      </span>
                    </td>
                    <td>
                      <StatusBadge status={recordText(source, "verification_status")} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {manufacturerId ? (
          <p className="mt-4 text-xs text-muted-foreground">
            Fabricante vinculado:{" "}
            <span className="font-medium text-foreground">{manufacturer}</span>
          </p>
        ) : (
          <p className="mt-4 text-xs text-muted-foreground">
            Configuración sin fabricante vinculado.
          </p>
        )}
      </section>

      <section className="panel mt-5 p-5">
        <h2 className="text-sm font-semibold">Capacidades documentales del sistema</h2>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          Son valores declarados por fabricante, independientes del cálculo preliminar anterior. No
          se combinan ni se sustituyen entre sí.
        </p>
        {declaredLoads.length === 0 ? (
          <p className="mt-4 text-xs text-muted-foreground">
            No hay capacidades documentales vinculadas a este sistema.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Valor declarado</th>
                  <th>Alcance</th>
                  <th>Revisión / página</th>
                  <th>Naturaleza</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {declaredLoads.map((load) => (
                  <tr key={load.id}>
                    <td className="mono-value font-semibold">
                      {formatNumber(Number(load["declared_value"]))}{" "}
                      {recordText(load, "capacity_unit")}
                    </td>
                    <td>{recordText(load, "scope")}</td>
                    <td>
                      {recordText(load, "revision")} · p. {recordText(load, "page") || "—"}
                    </td>
                    <td>{recordText(load, "data_kind")}</td>
                    <td>
                      <StatusBadge status={recordText(load, "verification_status")} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel mt-5 border-warning/60 bg-warning/25 p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <AlertTriangle className="size-4 text-warning-foreground" />
          Advertencias obligatorias
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-5 text-muted-foreground">
          {result.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
        <p className="mt-4 text-xs leading-5">
          Para guardar como PDF, usa «Imprimir / guardar PDF» y elige esa opción en el diálogo del
          navegador.
        </p>
      </section>
    </div>
  );
}
