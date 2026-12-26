const DB_PREFIX = "verificaracks-local-v1-";
const DB_VERSION = 2;
const RECORDS_STORE = "records";
const SYNC_STORE = "syncQueue";
const FILES_STORE = "files";

export type LocalSyncStatus = "pending" | "synced" | "conflict";
export interface LocalWorkspaceRecord {
  id: string;
  userId: string;
  organizationId: string;
  recordType: string;
  payload: unknown;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  syncStatus: LocalSyncStatus;
}
export interface LocalWorkspaceFile {
  id: string;
  userId: string;
  organizationId: string;
  fileName: string;
  mimeType: string;
  blob: Blob;
  updatedAt: string;
}
export interface LocalSyncOperation {
  id: string;
  userId: string;
  organizationId: string;
  recordId: string;
  operation: "upsert" | "delete";
  queuedAt: string;
  attempts: number;
}

function assertUserId(userId: string): void {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    throw new Error("Se requiere un UUID de usuario autenticado válido.");
  }
}

function openUserDatabase(userId: string): Promise<IDBDatabase> {
  assertUserId(userId);
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB no está disponible en este navegador."));
  }
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_PREFIX + userId, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(RECORDS_STORE)) {
        const records = database.createObjectStore(RECORDS_STORE, { keyPath: "id" });
        records.createIndex("organizationId", "organizationId");
        records.createIndex("updatedAt", "updatedAt");
        records.createIndex("syncStatus", "syncStatus");
      }
      if (!database.objectStoreNames.contains(SYNC_STORE)) {
        const queue = database.createObjectStore(SYNC_STORE, { keyPath: "id" });
        queue.createIndex("queuedAt", "queuedAt");
        queue.createIndex("recordId", "recordId");
      }
      if (!database.objectStoreNames.contains(FILES_STORE)) {
        const files = database.createObjectStore(FILES_STORE, { keyPath: "id" });
        files.createIndex("organizationId", "organizationId");
        files.createIndex("updatedAt", "updatedAt");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("No se pudo abrir IndexedDB."));
    request.onblocked = () =>
      reject(new Error("Cierra otras pestañas para actualizar la base local."));
  });
}

function runTransaction<T>(
  userId: string,
  stores: string[],
  mode: IDBTransactionMode,
  action: (transaction: IDBTransaction) => IDBRequest<T>,
): Promise<T> {
  return openUserDatabase(userId).then(
    (database) =>
      new Promise<T>((resolve, reject) => {
        const transaction = database.transaction(stores, mode);
        const request = action(transaction);
        let result: T | undefined;
        request.onsuccess = () => {
          result = request.result;
        };
        request.onerror = () => reject(request.error ?? new Error("Operación IndexedDB fallida."));
        transaction.oncomplete = () => {
          database.close();
          resolve(result as T);
        };
        transaction.onerror = () => {
          database.close();
          reject(transaction.error ?? new Error("Transacción IndexedDB fallida."));
        };
        transaction.onabort = () => {
          database.close();
          reject(transaction.error ?? new Error("Transacción IndexedDB cancelada."));
        };
      }),
  );
}

export async function listLocalRecords(
  userId: string,
  organizationId?: string,
): Promise<LocalWorkspaceRecord[]> {
  const records = await runTransaction(userId, [RECORDS_STORE], "readonly", (tx) =>
    tx.objectStore(RECORDS_STORE).getAll(),
  );
  return records.filter(
    (record) =>
      record.userId === userId && (!organizationId || record.organizationId === organizationId),
  );
}

export async function saveLocalRecord(record: LocalWorkspaceRecord): Promise<void> {
  assertUserId(record.userId);
  if (!record.organizationId || !record.recordType || !record.id) {
    throw new Error("El registro debe incluir id, organización y tipo.");
  }
  await runTransaction(record.userId, [RECORDS_STORE], "readwrite", (tx) =>
    tx.objectStore(RECORDS_STORE).put(record),
  );
}

export async function removeLocalRecord(userId: string, recordId: string): Promise<void> {
  await runTransaction(userId, [RECORDS_STORE], "readwrite", (tx) =>
    tx.objectStore(RECORDS_STORE).delete(recordId),
  );
}

export async function saveLocalFile(file: LocalWorkspaceFile): Promise<void> {
  assertUserId(file.userId);
  if (!file.id || !file.organizationId || !(file.blob instanceof Blob)) {
    throw new Error("El archivo local debe incluir id, organización y contenido Blob.");
  }
  await runTransaction(file.userId, [FILES_STORE], "readwrite", (tx) =>
    tx.objectStore(FILES_STORE).put(file),
  );
}

export async function getLocalFile(userId: string, fileId: string): Promise<Blob | null> {
  const file = await runTransaction<LocalWorkspaceFile | undefined>(
    userId,
    [FILES_STORE],
    "readonly",
    (tx) => tx.objectStore(FILES_STORE).get(fileId),
  );
  return file?.userId === userId ? file.blob : null;
}

export async function enqueueSyncOperation(operation: LocalSyncOperation): Promise<void> {
  assertUserId(operation.userId);
  await runTransaction(operation.userId, [SYNC_STORE], "readwrite", (tx) =>
    tx.objectStore(SYNC_STORE).put(operation),
  );
}

export async function listPendingSync(userId: string): Promise<LocalSyncOperation[]> {
  const operations = await runTransaction(userId, [SYNC_STORE], "readonly", (tx) =>
    tx.objectStore(SYNC_STORE).getAll(),
  );
  return operations
    .filter((item) => item.userId === userId)
    .sort((a, b) => a.queuedAt.localeCompare(b.queuedAt));
}

export async function removeSyncOperation(userId: string, operationId: string): Promise<void> {
  await runTransaction(userId, [SYNC_STORE], "readwrite", (tx) =>
    tx.objectStore(SYNC_STORE).delete(operationId),
  );
}

/** Elimina solo la base local del UUID indicado; no cierra sesión ni borra la nube. */
export async function deleteLocalUserDatabase(userId: string): Promise<void> {
  assertUserId(userId);
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DB_PREFIX + userId);
    request.onsuccess = () => resolve();
    request.onerror = () =>
      reject(request.error ?? new Error("No se pudo eliminar la base local."));
    request.onblocked = () =>
      reject(
        new Error("Cierra otras pestañas de VerificaRacks antes de borrar los datos locales."),
      );
  });
}
