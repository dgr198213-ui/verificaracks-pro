import { describe, expect, it } from "vitest";
import { createJsonBackup, parseJsonBackup } from "./backup";
import type { LocalWorkspaceRecord } from "./indexed-db";

const userId = "11111111-1111-4111-8111-111111111111";
const otherUserId = "22222222-2222-4222-8222-222222222222";
const organizationId = "33333333-3333-4333-8333-333333333333";
const record: LocalWorkspaceRecord = {
  id: "44444444-4444-4444-8444-444444444444",
  userId,
  organizationId,
  recordType: "expediente",
  payload: { title: "Proyecto de prueba", values: [1, 2, 3] },
  createdAt: "2026-12-26T10:00:00.000Z",
  updatedAt: "2026-12-26T10:05:00.000Z",
  syncStatus: "pending",
};

describe("JSON backup", () => {
  it("exports and validates a versioned backup", async () => {
    const json = await createJsonBackup(userId, [record]);
    const backup = await parseJsonBackup(json, userId);
    expect(backup.schemaVersion).toBe(1);
    expect(backup.recordCount).toBe(1);
    expect(backup.records[0]?.payload).toEqual(record.payload);
  });
  it("rejects a backup belonging to another user", async () => {
    const json = await createJsonBackup(userId, [record]);
    await expect(parseJsonBackup(json, otherUserId)).rejects.toThrow("otro usuario");
  });
  it("rejects tampered JSON", async () => {
    const json = await createJsonBackup(userId, [record]);
    await expect(
      parseJsonBackup(json.replace("Proyecto de prueba", "Proyecto manipulado"), userId),
    ).rejects.toThrow("SHA-256");
  });
  it("encrypts and decrypts with a passphrase", async () => {
    const json = await createJsonBackup(userId, [record], "Una-clave-segura-2026");
    expect(json).toContain("verificaracks-pro-encrypted-backup");
    expect((await parseJsonBackup(json, userId, "Una-clave-segura-2026")).records).toHaveLength(1);
    await expect(parseJsonBackup(json, userId, "clave-incorrecta-2026")).rejects.toThrow(
      "descifrar",
    );
  });
  it("refuses to export another user's records", async () => {
    await expect(createJsonBackup(userId, [{ ...record, userId: otherUserId }])).rejects.toThrow(
      "otro usuario",
    );
  });
});
