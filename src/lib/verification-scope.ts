/**
 * Matriz de comprobaciones que menciona el artículo divulgativo aportado frente a las que implementa
 * el motor APR preliminar. Su función es hacer visible qué NO se evalúa: sin análisis global, ensayos de
 * conexión y comprobación de bastidores y anclajes, no existe capacidad admisible del sistema.
 *
 * `engineCode` apunta a un código de comprobación del motor; una prueba garantiza que la matriz no se
 * desfase de lo que el motor realmente emite.
 */
export type ScopeArea =
  "Análisis global" | "Elementos" | "Acciones y combinaciones" | "Tolerancias, uso y mantenimiento";

export interface ScopeItem {
  id: string;
  area: ScopeArea;
  name: string;
  /** Página del artículo aportado donde se menciona. */
  articlePage: number;
  /** Código de comprobación del motor APR, o null si el motor no la implementa. */
  engineCode: string | null;
  /** Qué falta o por qué el motor no la evalúa. */
  gap: string;
}

export const ARTICLE_TITLE = "Cómo calcular la estructura del racks selectivo (25/05/2016)";

export const VERIFICATION_SCOPE: readonly ScopeItem[] = [
  {
    id: "global-stability",
    area: "Análisis global",
    name: "Estabilidad global de la instalación (análisis longitudinal y transversal, efectos de segundo orden)",
    articlePage: 3,
    engineCode: null,
    gap: "Requiere análisis global 2D/3D con la rigidez semirrígida de conexiones y bases. El motor no lo realiza.",
  },
  {
    id: "imperfections",
    area: "Análisis global",
    name: "Imperfecciones globales (inclinación de puntales o fuerzas horizontales equivalentes)",
    articlePage: 4,
    engineCode: null,
    gap: "No se modelan. Dependen del análisis global.",
  },
  {
    id: "upright-frame",
    area: "Elementos",
    name: "Bastidores: puntales y diagonales (axil, flexión, pandeo)",
    articlePage: 3,
    engineCode: "APR-UPRIGHT",
    gap: "El motor lo declara «no evaluable»: necesita solicitaciones del análisis global y datos ensayados del puntal.",
  },
  {
    id: "base-anchors",
    area: "Elementos",
    name: "Placas base, presión sobre la losa y anclajes",
    articlePage: 3,
    engineCode: "APR-BASE",
    gap: "El motor lo declara «no evaluable»: faltan solicitaciones, datos de losa y de anclajes.",
  },
  {
    id: "beam-bending",
    area: "Elementos",
    name: "Largueros: estado tensional a flexión",
    articlePage: 3,
    engineCode: "APR-BEAM-BEND",
    gap: "Comprobación aislada con los datos introducidos. No sustituye a la verificación con rigidez de conexión ni al análisis global.",
  },
  {
    id: "beam-shear",
    area: "Elementos",
    name: "Largueros: esfuerzo cortante",
    articlePage: 5,
    engineCode: "APR-BEAM-SHEAR",
    gap: "Comprobación aislada con los datos introducidos.",
  },
  {
    id: "beam-deflection",
    area: "Elementos",
    name: "Largueros: flecha (el artículo indica un máximo de L/200, con valores menores en algunas instalaciones)",
    articlePage: 5,
    engineCode: "APR-BEAM-DEFL",
    gap: "El divisor de flecha es una entrada del usuario: el motor no presume su valor.",
  },
  {
    id: "connectors",
    area: "Elementos",
    name: "Conectores: cortante y flector en la grapa",
    articlePage: 5,
    engineCode: "APR-CONNECTION",
    gap: "Solo compara la resistencia introducida y exige verificación documental de su fuente.",
  },
  {
    id: "bracing",
    area: "Elementos",
    name: "Arriostrado vertical y horizontal, distanciadores y torsión del bloque de arriostrado",
    articlePage: 5,
    engineCode: null,
    gap: "No implementado.",
  },
  {
    id: "load-combinations",
    area: "Acciones y combinaciones",
    name: "Combinaciones de acciones en ELU y ELS (el artículo enumera tres combinaciones)",
    articlePage: 7,
    engineCode: null,
    gap: "El motor evalúa una única carga gravitatoria por nivel. No genera combinaciones.",
  },
  {
    id: "actions",
    area: "Acciones y combinaciones",
    name: "Acciones permanentes, variables y accidentales (impacto de carretilla, sismo, colocación de palés)",
    articlePage: 6,
    engineCode: null,
    gap: "No implementado. Solo se considera el peso de las unidades de carga.",
  },
  {
    id: "eccentricities",
    area: "Acciones y combinaciones",
    name: "Excentricidades de palés y de diagonales de arriostrado",
    articlePage: 8,
    engineCode: null,
    gap: "No implementado. El motor admite una distribución uniforme.",
  },
  {
    id: "tolerances",
    area: "Tolerancias, uso y mantenimiento",
    name: "Tolerancias de montaje, holguras y anchura de pasillos (EN 15620)",
    articlePage: 9,
    engineCode: null,
    gap: "Los datos aportados se contradicen entre sí y carecen de fuente primaria. No se han cargado como datos verificados.",
  },
  {
    id: "use-maintenance",
    area: "Tolerancias, uso y mantenimiento",
    name: "Uso, mantenimiento, inspecciones periódicas y evaluación de daños (EN 15635)",
    articlePage: 10,
    engineCode: null,
    gap: "Fuera del alcance del motor. Pendiente de las entidades de instalación e inspección.",
  },
];
