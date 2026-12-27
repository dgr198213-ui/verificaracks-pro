import { useState } from "react";
import {
  AlertTriangle,
  FileSpreadsheet,
  LoaderCircle,
  RotateCcw,
} from "lucide-react";
import {
  previewSheet,
  readXlsxFile,
  type XlsxWorkbook,
} from "../lib/xlsx-import";

export function XlsxImportPreview() {
  const [workbook, setWorkbook] = useState<XlsxWorkbook | null>(null);
  const [activeSheet, setActiveSheet] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function inspect(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    setWorkbook(null);
    try {
      const result = await readXlsxFile(file);
      setWorkbook(result);
      setActiveSheet(0);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo leer el libro Excel.",
      );
    } finally {
      setBusy(false);
    }
  }

  const sheet = workbook?.sheets[activeSheet];
  const preview = sheet ? previewSheet(sheet) : null;

  return (
    <section className="panel mt-5 overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b p-4">
        <div className="flex items-start gap-3">
          <FileSpreadsheet className="mt-0.5 size-5 text-primary" />
          <div>
            <h2 className="font-semibold">Importar datos desde Excel</h2>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">
              Lee las hojas y prepara una vista previa independiente de
              «Adjuntar documentación». En esta fase no se guarda ningún dato
              en la biblioteca ni se modifica el archivo.
            </p>
          </div>
        </div>
        {workbook ? (
          <button
            className="button-secondary"
            type="button"
            onClick={() => setWorkbook(null)}
          >
            <RotateCcw className="size-4" /> Cambiar archivo
          </button>
        ) : null}
      </div>

      <div className="space-y-4 p-4">
        {!workbook ? (
          <label
            className="flex cursor-pointer flex-col items-center gap-2 rounded-md border border-dashed p-6 text-center hover:bg-muted/30"
          >
            {busy ? (
              <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
            ) : (
              <FileSpreadsheet className="size-6 text-muted-foreground" />
            )}
            <span className="text-sm font-medium">
              {busy
                ? "Leyendo libro y hojas…"
                : "Seleccionar libro Excel (.xlsx)"}
            </span>
            <span className="text-xs text-muted-foreground">
              Máximo 50 MB · lectura local en el navegador
            </span>
            <input
              className="sr-only"
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              disabled={busy}
              onChange={(event) => void inspect(event.target.files?.[0])}
            />
          </label>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <p className="font-medium">{workbook.fileName}</p>
              <p className="text-xs text-muted-foreground">
                {workbook.sheets.length} hojas detectadas
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {workbook.sheets.map((item, index) => {
                const details = previewSheet(item);
                return (
                  <button
                    key={item.name}
                    type="button"
                    className={
                      index === activeSheet
                        ? "button-primary"
                        : "button-secondary"
                    }
                    onClick={() => setActiveSheet(index)}
                  >
                    {item.name}
                    <span className="ml-1 text-[10px] opacity-75">
                      {details.totalRows}
                    </span>
                  </button>
                );
              })}
            </div>
            {sheet && preview ? (
              <div className="overflow-hidden rounded-md border">
                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 p-3"
                >
                  <div>
                    <p className="text-sm font-medium">{sheet.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {preview.totalRows} filas de datos · encabezado detectado
                      en fila {preview.headerRow || "no detectado"}
                    </p>
                  </div>
                  <span className="rounded-full border px-2 py-1 text-[10px] text-muted-foreground">
                    Vista previa · solo lectura
                  </span>
                </div>
                {preview.headers.length === 0 ? (
                  <p className="p-4 text-sm text-muted-foreground">
                    No se ha podido detectar una fila de encabezados.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                      <thead className="bg-muted/30">
                        <tr>
                          {preview.headers.map((header, index) => (
                            <th
                              className="border-b px-3 py-2 font-semibold"
                              key={index}
                            >
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {preview.rows.map((row, rowIndex) => (
                          <tr key={rowIndex}>
                            {row.map((value, cellIndex) => (
                              <td
                                className="max-w-64 border-b px-3 py-2 align-top"
                                key={cellIndex}
                              >
                                <span className="block truncate">
                                  {value === null ? "—" : String(value)}
                                </span>
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : null}
            <div
              className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-5"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
              <p>
                La lectura y la vista previa están disponibles. La creación de
                registros se habilitará después de asignar y validar las
                columnas de cada hoja. No se importarán identificadores
                temporales como UUID ni se marcarán datos como verificados.
              </p>
            </div>
          </>
        )}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </section>
  );
}
