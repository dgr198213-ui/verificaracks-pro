import type { VerificationStatus } from "./domain";

/**
 * Referencias normativas citadas en la documentación aportada (artículo divulgativo, esquemas SQL y hojas de cálculo).
 * Ninguna se ha contrastado con la norma original, así que todas quedan como «documentado_no_validado».
 * No sustituye a la norma ni acredita cumplimiento.
 */
export interface NormReference {
  code: string;
  /** Solo cuando una fuente aportada lo indica de forma expresa. */
  title: string | null;
  /** Alcance tal y como lo describe la fuente citada, sin interpretarlo. */
  scope: string;
  mentionedIn: string[];
  /** Ediciones que citan las fuentes; pueden ser incompatibles entre sí. */
  editionsMentioned: string[];
  status: VerificationStatus;
  note?: string;
}

const ARTICLE = "Artículo «Cómo calcular la estructura del racks selectivo» (25/05/2016)";
const SQL_1 = "esquema-db-estanterias.sql";
const SQL_2 = "schema_estanterias_industriales.sql";
const DICTIONARY = "diccionario_bd_estanterias.xlsx";
const ENGINE_SHEET = "motor_calculo_estanterias.xlsx";

export const NORM_REFERENCES: readonly NormReference[] = [
  {
    code: "EN 15512",
    title: null,
    scope:
      "Requisitos de diseño estructural de estanterías selectivas de acero para unidades de carga paletizada, sujetas a cargas esencialmente estáticas (art. p. 1).",
    mentionedIn: [ARTICLE, SQL_1, SQL_2, DICTIONARY, ENGINE_SHEET],
    editionsMentioned: [
      "EN 15512:2009 (artículo)",
      "UNE-EN 15512:2020 (SQL 2)",
      "UNE-EN 15512:2020/2021 (SQL 1)",
    ],
    status: "documentado_no_validado",
    note: "Las fuentes citan ediciones distintas. Confirmar la edición vigente y aplicable antes de cualquier uso.",
  },
  {
    code: "EN 15620",
    title: "Almacenaje en estanterías metálicas. Tolerancias, deformaciones y holguras",
    scope:
      "Planeidad de la losa, holguras entre palés y estantería, holguras con la obra civil y anchura de pasillos (art. p. 9).",
    mentionedIn: [ARTICLE, SQL_1, SQL_2, DICTIONARY, ENGINE_SHEET],
    editionsMentioned: [],
    status: "documentado_no_validado",
    note: "Las cuatro fuentes con datos de tolerancias por clase se contradicen entre sí (ver docs/auditoria-datos-importados.md).",
  },
  {
    code: "EN 15629",
    title: "Almacenaje en estanterías metálicas. Especificación de los equipos de almacenaje",
    scope:
      "Responsabilidades individuales de los suministradores de los sistemas del equipo de almacenamiento (art. p. 9).",
    mentionedIn: [ARTICLE],
    editionsMentioned: [],
    status: "documentado_no_validado",
  },
  {
    code: "EN 15635",
    title: "Almacenaje en estanterías metálicas. Uso y mantenimiento de los equipos de almacenaje",
    scope:
      "Persona responsable de la seguridad, placa de características, formación del personal, evaluación de daños e inspecciones periódicas (art. pp. 9-10).",
    mentionedIn: [ARTICLE],
    editionsMentioned: [],
    status: "documentado_no_validado",
  },
  {
    code: "EN 1993-1-1",
    title: null,
    scope: "El artículo la cita para los modelos 3D del análisis global (art. p. 3).",
    mentionedIn: [ARTICLE],
    editionsMentioned: [],
    status: "documentado_no_validado",
  },
  {
    code: "UNE-EN 16681",
    title: null,
    scope:
      "El esquema SQL 2 la asigna al diseño sísmico de estanterías; sin descripción en la documentación aportada.",
    mentionedIn: [SQL_2, DICTIONARY],
    editionsMentioned: [],
    status: "documentado_no_validado",
  },
  {
    code: "FEM 10.2.09 · FEM 10.2.14",
    title: null,
    scope:
      "El esquema SQL 2 las asigna a estanterías compactas (drive-in) y en voladizo, respectivamente; sin descripción en la documentación aportada.",
    mentionedIn: [SQL_2, DICTIONARY],
    editionsMentioned: [],
    status: "documentado_no_validado",
  },
  {
    code: "UNE-EN 1090 · CTE DB-SE-A",
    title: null,
    scope:
      "El esquema SQL 2 las asigna a entreplantas industriales; sin descripción en la documentación aportada.",
    mentionedIn: [SQL_2, DICTIONARY],
    editionsMentioned: [],
    status: "documentado_no_validado",
  },
];
