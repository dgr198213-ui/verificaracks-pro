import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { CatalogRecord, CatalogSnapshot } from "./domain";

type CatalogClient = SupabaseClient<Database>;
type CatalogTable =
  | "manufacturers"
  | "system_families"
  | "manufacturer_systems"
  | "technical_documents"
  | "evidence_sources"
  | "components"
  | "load_tables";

async function fetchTable(client: CatalogClient, table: CatalogTable): Promise<CatalogRecord[]> {
  const { data, error } = await client
    .from(table)
    .select("*")
    .order("created_at", { ascending: false })
    .limit(5000);
  if (error) throw new Error(`No se pudo consultar el catálogo ${table}: ${error.message}`);
  return ((data ?? []) as unknown as CatalogRecord[]).filter((row) => {
    if (row.is_demo === true) return false;
    if (table === "evidence_sources" && row.origin_type === "demostración") return false;
    return true;
  });
}

/** El catálogo común solo presenta filas publicadas; los datos privados se gestionan en workspace_records. */
export async function fetchCatalogSnapshot(client: CatalogClient): Promise<CatalogSnapshot> {
  const [
    manufacturers,
    system_families,
    manufacturer_systems,
    technical_documents,
    evidence_sources,
    components,
    load_tables,
  ] = await Promise.all([
    fetchTable(client, "manufacturers"),
    fetchTable(client, "system_families"),
    fetchTable(client, "manufacturer_systems"),
    fetchTable(client, "technical_documents"),
    fetchTable(client, "evidence_sources"),
    fetchTable(client, "components"),
    fetchTable(client, "load_tables"),
  ]);

  return {
    manufacturers,
    system_families,
    manufacturer_systems,
    technical_documents,
    evidence_sources,
    components,
    load_tables,
    data_conflicts: [],
    configurations: [],
    calculation_runs: [],
    calculation_checks: [],
    audit_log: [],
  };
}
