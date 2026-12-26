import {
  APR_ENGINE,
  APR_ENGINE_VERSION,
  aprInputSchema,
  calculateApr,
  type AprInputs,
} from "./apr-engine";
import { databaseIdSchema } from "./domain";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type CalculationClient = SupabaseClient<Database>;
type EvidenceRecord = {
  id: string;
  document_id: string | null;
  origin_type: string;
  reference: string;
  page: string | null;
  revision: string | null;
  application_conditions: string;
  verifier: string | null;
  verified_at: string | null;
  verification_status: string;
};
type DocumentRecord = {
  id: string;
  title: string;
  manufacturer_id: string | null;
  system_id: string | null;
  revision: string;
  document_date: string | null;
  url: string | null;
  verification_status: string;
  is_demo: boolean;
};

function numericProperty(value: unknown): number | null {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim()
        ? Number(value)
        : null;
  return parsed !== null && Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function evidenceDescription(evidence: EvidenceRecord, document: DocumentRecord | null): string {
  return `${document?.title ?? evidence.reference} · revisión ${evidence.revision ?? "no indicada"} · página ${evidence.page ?? "no indicada"} · condiciones: ${evidence.application_conditions}`;
}

function evidenceIsVerified(evidence: EvidenceRecord, document: DocumentRecord | null): boolean {
  if (!document || document.is_demo || evidence.origin_type === "demostración") return false;
  if (
    evidence.verification_status !== "verificado" ||
    document.verification_status !== "verificado"
  )
    return false;
  if (
    !evidence.page ||
    !evidence.revision ||
    !evidence.verifier ||
    !evidence.verified_at ||
    !evidence.application_conditions.trim()
  )
    return false;
  return evidence.revision === document.revision;
}

async function getEvidence(client: CalculationClient, id: string) {
  const { data: evidence, error } = await client
    .from("evidence_sources")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("No se pudo consultar la evidencia seleccionada.");
  if (!evidence) throw new Error("La evidencia seleccionada no existe.");
  let document: DocumentRecord | null = null;
  if (evidence.document_id) {
    const { data: documentRow, error: documentError } = await client
      .from("technical_documents")
      .select("*")
      .eq("id", evidence.document_id)
      .maybeSingle();
    if (documentError) throw new Error("No se pudo consultar el documento de la evidencia.");
    document = documentRow;
  }
  return { evidence, document };
}

function assertEvidenceRelation(
  document: DocumentRecord | null,
  manufacturerId: string | null,
  systemId: string | null,
) {
  if (!document) return;
  if (manufacturerId && document.manufacturer_id && document.manufacturer_id !== manufacturerId) {
    throw new Error("La evidencia pertenece a otro fabricante.");
  }
  if (systemId && document.system_id && document.system_id !== systemId) {
    throw new Error("La evidencia pertenece a otro sistema o modelo.");
  }
}

async function prepareAprCalculation(client: CalculationClient, data: AprInputs) {
  const { data: family, error: familyError } = await client
    .from("system_families")
    .select("id")
    .eq("code", "APR")
    .single();
  if (familyError || !family) throw new Error("No se encontró la familia APR.");

  let manufacturerId = data.manufacturerId;
  let systemDemo = false;
  if (data.systemId) {
    const { data: system, error: systemError } = await client
      .from("manufacturer_systems")
      .select("id,manufacturer_id,family_id,is_demo")
      .eq("id", data.systemId)
      .maybeSingle();
    if (systemError || !system) throw new Error("El sistema seleccionado no existe.");
    if (system.family_id !== family.id)
      throw new Error("El sistema seleccionado no pertenece a la familia APR.");
    if (manufacturerId && system.manufacturer_id !== manufacturerId)
      throw new Error("El fabricante no coincide con el sistema seleccionado.");
    manufacturerId = system.manufacturer_id;
    systemDemo = system.is_demo;
  }

  let manufacturerDemo = false;
  if (manufacturerId) {
    const { data: manufacturer, error: manufacturerError } = await client
      .from("manufacturers")
      .select("id,is_demo")
      .eq("id", manufacturerId)
      .maybeSingle();
    if (manufacturerError || !manufacturer)
      throw new Error("El fabricante seleccionado no existe.");
    manufacturerDemo = manufacturer.is_demo;
  }

  const prepared: AprInputs = { ...data, manufacturerId };
  const sources: Record<string, unknown>[] = [];
  let isDemo = manufacturerDemo || systemDemo;

  if (data.beamComponentId) {
    const { data: component, error: componentError } = await client
      .from("components")
      .select("*")
      .eq("id", data.beamComponentId)
      .maybeSingle();
    if (componentError || !component)
      throw new Error("El componente de larguero seleccionado no existe.");
    if (component.component_type !== "larguero")
      throw new Error("El componente seleccionado no es un larguero.");
    if (manufacturerId && component.manufacturer_id !== manufacturerId)
      throw new Error("El larguero pertenece a otro fabricante.");
    if (data.systemId && component.system_id !== data.systemId)
      throw new Error("El larguero no pertenece al sistema seleccionado.");
    if (data.beamSourceId && component.source_id !== data.beamSourceId)
      throw new Error("La evidencia no coincide con la revisión del larguero.");
    prepared.beamSourceId = component.source_id;
    prepared.beamProfile = component.reference;
    const geometry = component.geometry as Record<string, unknown>;
    const properties = component.mechanical_properties as Record<string, unknown>;
    prepared.beamThicknessMm = numericProperty(geometry["thickness_mm"]);
    prepared.iyCm4 = numericProperty(properties["iy_cm4"]);
    prepared.welCm3 = numericProperty(properties["wel_cm3"]);
    prepared.avCm2 = numericProperty(properties["av_cm2"]);
    prepared.fyMpa = numericProperty(properties["fy_mpa"]);
    prepared.eMpa = numericProperty(properties["e_mpa"]);
    prepared.gammaM0 = numericProperty(properties["gamma_m0"]);
    prepared.deflectionDivisor = numericProperty(properties["deflection_divisor"]);
    isDemo ||= component.is_demo;
    sources.push({ ...component, source_role: "Componente de larguero" });
  }

  if (prepared.beamSourceId) {
    const { evidence, document } = await getEvidence(client, prepared.beamSourceId);
    assertEvidenceRelation(document, manufacturerId, data.systemId);
    prepared.beamSource = evidenceDescription(evidence, document);
    prepared.beamDataVerified = evidenceIsVerified(evidence, document);
    isDemo ||= evidence.origin_type === "demostración" || document?.is_demo === true;
    sources.push({ ...evidence, source_role: "Propiedades del larguero" });
    if (document) sources.push({ ...document, source_role: "Documento del larguero" });
  }

  if (data.connectionSourceId) {
    const { evidence, document } = await getEvidence(client, data.connectionSourceId);
    assertEvidenceRelation(document, manufacturerId, data.systemId);
    prepared.connectionSource = evidenceDescription(evidence, document);
    prepared.connectionDataVerified = evidenceIsVerified(evidence, document);
    isDemo ||= evidence.origin_type === "demostración" || document?.is_demo === true;
    sources.push({ ...evidence, source_role: "Conexión larguero-montante" });
    if (document) sources.push({ ...document, source_role: "Documento de la conexión" });
  }

  if (data.systemId) {
    const { data: documents, error: documentsError } = await client
      .from("technical_documents")
      .select("id,title,revision,document_date,url,verification_status,is_demo,rights_usage")
      .eq("system_id", data.systemId);
    if (documentsError) throw new Error("No se pudieron consultar los documentos del sistema.");
    for (const document of documents ?? [])
      sources.push({ ...document, source_role: "Documento del sistema" });
  }

  const uniqueSources = sources.filter(
    (source, index) =>
      sources.findIndex(
        (candidate) =>
          candidate["id"] === source["id"] && candidate["source_role"] === source["source_role"],
      ) === index,
  );
  return { prepared, sources: uniqueSources, isDemo, familyId: family.id as string };
}

export async function executeAprCalculation(input: AprInputs) {
    const data = aprInputSchema.parse(input);
    const client: CalculationClient = supabase;
    const { data: authData, error: authError } = await client.auth.getUser();
    const user = authData.user;
    if (authError || !user) throw new Error("Inicia sesión para realizar un cálculo.");
    const { data: memberships, error: membershipError } = await client
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", user.id)
      .eq("status", "active");
    if (membershipError) throw new Error("No se pudieron comprobar tus organizaciones.");
    if (!memberships?.length) {
      throw new Error("Antes de calcular, crea tu organización desde Cuenta y espacio de trabajo.");
    }
    if (memberships.length > 1) {
      throw new Error(
        "Tienes varias organizaciones. Selecciona una desde Cuenta antes de calcular.",
      );
    }
    const organizationId = memberships[0]!.organization_id;

    const trustedInputs: AprInputs = {
      ...data,
      runBy: user.email ?? user.id,
    };
    const { prepared, sources, isDemo, familyId } = await prepareAprCalculation(
      client,
      trustedInputs,
    );
    const result = calculateApr(prepared);
    const runId = crypto.randomUUID();
    const configurationId = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    const configuration = {
      id: configurationId,
      family_id: familyId,
      manufacturer_id: prepared.manufacturerId,
      system_id: prepared.systemId,
      name: prepared.configurationName,
      inputs: prepared,
      installation_conditions: {
        distribution: prepared.distribution,
        actions: prepared.actions,
        base_plate: prepared.basePlate,
        anchors: prepared.anchors,
        slab: prepared.slab,
      },
      is_demo: isDemo,
      created_by: trustedInputs.runBy,
      created_at: createdAt,
    };

    const serializableSources = JSON.parse(JSON.stringify(sources)) as NonNullable<Json>;
    const run = {
      id: runId,
      configuration_id: configurationId,
      engine: APR_ENGINE,
      engine_version: APR_ENGINE_VERSION,
      inputs: prepared,
      results: result,
      units: result.units,
      warnings: result.warnings,
      sources: serializableSources,
      overall_status: result.overallStatus,
      run_by: trustedInputs.runBy,
      created_at: createdAt,
    };

    const checks = result.checks.map((check) => ({
      id: crypto.randomUUID(),
      run_id: runId,
      check_code: check.code,
      check_name: check.name,
      demand: check.demand,
      resistance: check.resistance,
      ratio: check.ratio,
      unit: check.unit,
      criterion: check.criterion,
      status: check.status,
      justification: check.justification,
      missing_data: check.missingData,
    }));

    const payload = JSON.parse(
      JSON.stringify({
        schemaVersion: 1,
        kind: "apr_calculation",
        configuration,
        run,
        checks,
      }),
    ) as NonNullable<Json>;

    const { error: saveError } = await client.from("workspace_records").insert({
      id: runId,
      organization_id: organizationId,
      owner_id: user.id,
      record_type: "apr_calculation",
      payload,
      local_updated_at: createdAt,
    });
    if (saveError) {
      throw new Error(`No se pudo guardar el cálculo en tu espacio privado: ${saveError.message}`);
    }

    return { id: runId, organizationId, createdAt, payload };
}

export async function getCalculationRun(id: string) {
    const recordId = databaseIdSchema.parse(id);
    const client: CalculationClient = supabase;
    const { data: authData, error: authError } = await client.auth.getUser();
    const user = authData.user;
    if (authError || !user) throw new Error("Inicia sesión para consultar este cálculo.");
    const { data: record, error } = await client
      .from("workspace_records")
      .select("payload")
      .eq("id", recordId)
      .eq("owner_id", user.id)
      .eq("record_type", "apr_calculation")
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw new Error(`No se pudo consultar el cálculo: ${error.message}`);
    if (!record) return null;

    const payload = record.payload as {
      schemaVersion?: number;
      kind?: string;
      configuration?: Json;
      run?: Json;
      checks?: Json[];
    };
    if (payload.schemaVersion !== 1 || payload.kind !== "apr_calculation" || !payload.run) {
      throw new Error("El registro de cálculo tiene un formato o versión no compatible.");
    }
    return {
      run: payload.run,
      configuration: payload.configuration ?? null,
      checks: payload.checks ?? [],
    };
}
