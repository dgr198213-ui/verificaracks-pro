import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { deleteRecord, fetchCatalogSnapshot, importRecords, saveRecord } from "./catalog.server";
import { databaseIdSchema } from "./domain";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getCatalogSnapshot = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => fetchCatalogSnapshot(context.supabase));

const saveInput = z.object({
  entity: z.string(),
  id: databaseIdSchema.optional(),
  values: z.record(z.string(), z.unknown()),
});

export const saveCatalogRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(saveInput)
  .handler(async ({ data }) => saveRecord(data.entity, data.id, data.values));

export const deleteCatalogRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ entity: z.string(), id: databaseIdSchema }))
  .handler(async ({ data }) => deleteRecord(data.entity, data.id));

export const importCatalogRecords = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({ entity: z.string(), rows: z.array(z.record(z.string(), z.unknown())).max(500) }),
  )
  .handler(async ({ data }) => importRecords(data.entity, data.rows));
