import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { deleteRecord, fetchCatalogSnapshot, importRecords, saveRecord } from "./catalog.server";
import { databaseIdSchema } from "./domain";
import { requireUnlocked } from "./gate.server";

export const getCatalogSnapshot = createServerFn({ method: "GET" }).handler(async () => {
  await requireUnlocked();
  return fetchCatalogSnapshot();
});

const saveInput = z.object({
  entity: z.string(),
  id: databaseIdSchema.optional(),
  values: z.record(z.string(), z.unknown()),
});

export const saveCatalogRecord = createServerFn({ method: "POST" })
  .inputValidator(saveInput)
  .handler(async ({ data }) => {
    await requireUnlocked();
    return saveRecord(data.entity, data.id, data.values);
  });

export const deleteCatalogRecord = createServerFn({ method: "POST" })
  .inputValidator(z.object({ entity: z.string(), id: databaseIdSchema }))
  .handler(async ({ data }) => {
    await requireUnlocked();
    return deleteRecord(data.entity, data.id);
  });

export const importCatalogRecords = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({ entity: z.string(), rows: z.array(z.record(z.string(), z.unknown())).max(500) }),
  )
  .handler(async ({ data }) => {
    await requireUnlocked();
    return importRecords(data.entity, data.rows);
  });
