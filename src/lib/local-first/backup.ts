import { z } from "zod";
import type { LocalWorkspaceRecord } from "./indexed-db";

const BACKUP_FORMAT = "verificaracks-pro-backup";
const BACKUP_VERSION = 1;
const PBKDF2_ITERATIONS = 310_000;

const recordSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  organizationId: z.string().uuid(),
  recordType: z.string().min(1),
  payload: z.unknown(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  deletedAt: z.string().datetime().nullable().optional(),
  syncStatus: z.enum(["pending", "synced", "conflict"]),
});
const backupPayloadSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  schemaVersion: z.literal(BACKUP_VERSION),
  exportedAt: z.string().datetime(),
  userId: z.string().uuid(),
  recordCount: z.number().int().nonnegative(),
  records: z.array(recordSchema),
  checksum: z.string().regex(/^[0-9a-f]{64}$/),
});
const encryptedEnvelopeSchema = z.object({
  format: z.literal("verificaracks-pro-encrypted-backup"),
  envelopeVersion: z.literal(1),
  algorithm: z.literal("AES-GCM"),
  keyDerivation: z.literal("PBKDF2-SHA-256"),
  iterations: z.number().int().min(100_000).max(1_000_000),
  salt: z.string(),
  iv: z.string(),
  ciphertext: z.string(),
});
type BackupPayload = z.infer<typeof backupPayloadSchema>;

function canonicalize(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonicalize).join(",") + "]";
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => JSON.stringify(key) + ":" + canonicalize(item));
    return "{" + entries.join(",") + "}";
  }
  const encoded = JSON.stringify(value);
  if (encoded === undefined)
    throw new Error("La copia contiene un valor que no se puede serializar como JSON.");
  return encoded;
}
async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
function fromBase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}
function asArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer as ArrayBuffer;
}
async function deriveEncryptionKey(passphrase: string, salt: Uint8Array, iterations: number) {
  if (passphrase.length < 12)
    throw new Error("La contraseña de cifrado debe tener al menos 12 caracteres.");
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: asArrayBuffer(salt), iterations, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
async function buildPayload(
  userId: string,
  records: LocalWorkspaceRecord[],
): Promise<BackupPayload> {
  if (records.some((record) => record.userId !== userId)) {
    throw new Error("La copia contiene registros pertenecientes a otro usuario.");
  }
  const base = {
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    userId,
    recordCount: records.length,
    records,
  };
  return backupPayloadSchema.parse({ ...base, checksum: await sha256(canonicalize(base)) });
}

/** JSON descargable; si se proporciona contraseña, cifra el contenido con AES-256-GCM. */
export async function createJsonBackup(
  userId: string,
  records: LocalWorkspaceRecord[],
  passphrase?: string,
): Promise<string> {
  const payload = await buildPayload(userId, records);
  const plaintext = new TextEncoder().encode(canonicalize(payload));
  if (!passphrase) return JSON.stringify(payload, null, 2);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveEncryptionKey(passphrase, salt, PBKDF2_ITERATIONS);
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: asArrayBuffer(iv) },
    key,
    plaintext,
  );
  return JSON.stringify(
    {
      format: "verificaracks-pro-encrypted-backup",
      envelopeVersion: 1,
      algorithm: "AES-GCM",
      keyDerivation: "PBKDF2-SHA-256",
      iterations: PBKDF2_ITERATIONS,
      salt: toBase64(salt),
      iv: toBase64(iv),
      ciphertext: toBase64(new Uint8Array(encrypted)),
    },
    null,
    2,
  );
}

/** Comprueba versión, integridad y propietario antes de devolver cualquier registro. */
export async function parseJsonBackup(
  json: string,
  expectedUserId: string,
  passphrase?: string,
): Promise<BackupPayload> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json) as unknown;
  } catch {
    throw new Error("El archivo no contiene JSON válido.");
  }

  if (
    typeof parsed === "object" &&
    parsed !== null &&
    "format" in parsed &&
    parsed.format === "verificaracks-pro-encrypted-backup"
  ) {
    const envelope = encryptedEnvelopeSchema.parse(parsed);
    if (!passphrase) throw new Error("Esta copia está cifrada; introduce su contraseña.");
    try {
      const key = await deriveEncryptionKey(
        passphrase,
        fromBase64(envelope.salt),
        envelope.iterations,
      );
      const decrypted = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: asArrayBuffer(fromBase64(envelope.iv)) },
        key,
        asArrayBuffer(fromBase64(envelope.ciphertext)),
      );
      parsed = JSON.parse(new TextDecoder().decode(decrypted)) as unknown;
    } catch {
      throw new Error("No se pudo descifrar la copia: contraseña incorrecta o archivo alterado.");
    }
  }

  const payload = backupPayloadSchema.parse(parsed);
  if (payload.userId !== expectedUserId)
    throw new Error("La copia pertenece a otro usuario. No se importarán sus datos.");
  if (payload.recordCount !== payload.records.length)
    throw new Error("El número de registros no coincide con el contenido de la copia.");
  const { checksum, ...base } = payload;
  if ((await sha256(canonicalize(base))) !== checksum)
    throw new Error("La suma SHA-256 no coincide. La copia puede estar dañada.");
  if (payload.records.some((record) => record.userId !== expectedUserId)) {
    throw new Error("La copia contiene registros de otro usuario.");
  }
  return payload;
}
