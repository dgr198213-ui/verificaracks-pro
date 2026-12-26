import { supabase } from "@/integrations/supabase/client";
import { deleteRecord, fetchCatalogSnapshot, importRecords, saveRecord } from "./catalog.server";
import type { JsonRecord } from "./domain";
import type { CatalogRecord } from "./domain";

export const getCatalogSnapshot = () => fetchCatalogSnapshot(supabase);

export const saveCatalogRecord = (input: {
  entity: string;
  id?: string;
  values: JsonRecord;
}) => saveRecord(input.entity, input.id, input.values);

export const deleteCatalogRecord = (input: { entity: string; id: string }) =>
  deleteRecord(input.entity, input.id);

export const importCatalogRecords = (input: { entity: string; rows: CatalogRecord[] }) =>
  importRecords(input.entity, input.rows);
