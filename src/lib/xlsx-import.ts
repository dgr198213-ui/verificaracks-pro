export type XlsxCell = string | number | boolean | null;
export type XlsxSheet = { name: string; rows: XlsxCell[][] };
export type XlsxWorkbook = { fileName: string; sheets: XlsxSheet[] };

type ZipEntry = {
  name: string;
  method: number;
  compressedSize: number;
  localOffset: number;
};

const decoder = new TextDecoder();

function findEndOfCentralDirectory(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const min = Math.max(0, bytes.length - 22 - 0xffff);
  for (let offset = bytes.length - 22; offset >= min; offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) return offset;
  }
  throw new Error("El archivo no contiene una estructura ZIP válida.");
}

function readZipEntries(bytes: Uint8Array): Map<string, ZipEntry> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = findEndOfCentralDirectory(bytes);
  const count = view.getUint16(end + 10, true);
  let cursor = view.getUint32(end + 16, true);
  const entries = new Map<string, ZipEntry>();
  for (let index = 0; index < count; index += 1) {
    if (view.getUint32(cursor, true) !== 0x02014b50)
      throw new Error("Índice ZIP dañado.");
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(
      bytes.subarray(cursor + 46, cursor + 46 + nameLength),
    );
    entries.set(name, { name, method, compressedSize, localOffset });
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

async function readZipEntry(
  bytes: Uint8Array,
  entry: ZipEntry,
): Promise<Uint8Array> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const offset = entry.localOffset;
  if (view.getUint32(offset, true) !== 0x04034b50)
    throw new Error(`Entrada ZIP inválida: ${entry.name}`);
  const nameLength = view.getUint16(offset + 26, true);
  const extraLength = view.getUint16(offset + 28, true);
  const start = offset + 30 + nameLength + extraLength;
  const compressed = bytes.slice(start, start + entry.compressedSize);
  if (entry.method === 0) return compressed;
  if (entry.method !== 8)
    throw new Error(`Método de compresión no admitido en ${entry.name}.`);
  if (typeof DecompressionStream === "undefined") {
    throw new Error(
      "Este navegador no permite descomprimir XLSX. " +
        "Actualiza el navegador o utiliza la importación CSV.",
    );
  }
  const stream = new Blob([compressed])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw" as CompressionFormat));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function parseXml(bytes: Uint8Array, path: string): Document {
  const xml = new DOMParser().parseFromString(
    decoder.decode(bytes),
    "application/xml",
  );
  if (xml.querySelector("parsererror"))
    throw new Error(`No se pudo interpretar ${path} del libro Excel.`);
  return xml;
}

function columnIndex(reference: string): number {
  const letters = reference.match(/^[A-Z]+/i)?.[0]?.toUpperCase() ?? "A";
  let result = 0;
  for (const char of letters)
    result = result * 26 + char.charCodeAt(0) - 64;
  return result - 1;
}

function cellValue(cell: Element, shared: string[]): XlsxCell {
  const type = cell.getAttribute("t");
  if (type === "inlineStr")
    return cell.querySelector("is")?.textContent ?? "";
  const value = cell.querySelector("v")?.textContent ?? "";
  if (type === "s") return shared[Number(value)] ?? "";
  if (type === "b") return value === "1";
  if (type === "str" || type === "e") return value;
  if (value === "") return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : value;
}

function sharedStrings(xml: Document | undefined): string[] {
  if (!xml) return [];
  return [...xml.querySelectorAll("si")].map((item) =>
    [...item.querySelectorAll("t")]
      .map((node) => node.textContent ?? "")
      .join(""),
  );
}

function normalizeTarget(target: string): string {
  const clean = target.replace(/^\//, "");
  return clean.startsWith("xl/")
    ? clean
    : `xl/${clean.replace(/^\.\//, "")}`;
}

export async function readXlsxFile(file: File): Promise<XlsxWorkbook> {
  if (!file.name.toLowerCase().endsWith(".xlsx"))
    throw new Error("Selecciona un archivo .xlsx.");
  if (file.size > 50 * 1024 * 1024)
    throw new Error("El archivo supera el límite de 50 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const entries = readZipEntries(bytes);
  const getXml = async (path: string) => {
    const entry = entries.get(path);
    if (!entry) throw new Error(`Falta el elemento ${path} en el archivo Excel.`);
    return parseXml(await readZipEntry(bytes, entry), path);
  };
  const workbook = await getXml("xl/workbook.xml");
  const relationships = await getXml("xl/_rels/workbook.xml.rels");
  const targets = new Map(
    [...relationships.querySelectorAll("Relationship")].map((rel) => [
      rel.getAttribute("Id") ?? "",
      normalizeTarget(rel.getAttribute("Target") ?? ""),
    ]),
  );
  const sharedEntry = entries.get("xl/sharedStrings.xml");
  const shared = sharedEntry
    ? sharedStrings(await getXml("xl/sharedStrings.xml"))
    : [];
  const sheets: XlsxSheet[] = [];
  for (const sheet of [...workbook.querySelectorAll("sheets > sheet")]) {
    const name = sheet.getAttribute("name") ?? "Hoja";
    const relationId = sheet.getAttribute("r:id") ?? "";
    const path = targets.get(relationId);
    if (!path) throw new Error(`No se encuentra la relación de la hoja ${name}.`);
    const xml = await getXml(path);
    const rows: XlsxCell[][] = [];
    for (const row of [...xml.querySelectorAll("sheetData > row")]) {
      const values: XlsxCell[] = [];
      for (const cell of [...row.querySelectorAll(":scope > c")]) {
        const reference = cell.getAttribute("r") ?? "A1";
        values[columnIndex(reference)] = cellValue(cell, shared);
      }
      rows.push(values.map((value) => value ?? null));
    }
    sheets.push({ name, rows });
  }
  if (sheets.length === 0)
    throw new Error("El libro no contiene hojas legibles.");
  return { fileName: file.name, sheets };
}

export function previewSheet(sheet: XlsxSheet, sampleSize = 8) {
  const nonEmptyRows = sheet.rows.filter((row) =>
    row.some((cell) => cell !== null && cell !== ""),
  );
  const headerIndex = nonEmptyRows.findIndex(
    (row) => row.filter((cell) => cell !== null && cell !== "").length >= 2,
  );
  const headers =
    headerIndex >= 0
      ? nonEmptyRows[headerIndex].map(
          (cell, index) =>
            String(cell ?? "").trim() || `Columna ${index + 1}`,
        )
      : [];
  const dataRows = headerIndex >= 0 ? nonEmptyRows.slice(headerIndex + 1) : [];
  return {
    headers,
    rows: dataRows.slice(0, sampleSize).map((row) =>
      headers.map((_, index) => row[index] ?? null),
    ),
    totalRows: dataRows.length,
    headerRow: headerIndex + 1,
  };
}
