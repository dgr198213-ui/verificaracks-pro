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
  /** Fuente y página donde se menciona. Ambas son fuentes secundarias, no la norma. */
  reference: string;
  /** Código de comprobación del motor APR, o null si el motor no la implementa. */
  engineCode: string | null;
  /** Qué falta o por qué el motor no la evalúa. */
  gap: string;
}

const RESEARCH = "Investigación de herramientas, §8";

export const ARTICLE_TITLE = "Cómo calcular la estructura del racks selectivo (25/05/2016)";

export const VERIFICATION_SCOPE: readonly ScopeItem[] = [
  {
    id: "global-stability",
    area: "Análisis global",
    name: "Estabilidad global de la instalación (análisis longitudinal y transversal, efectos de segundo orden)",
    reference: "Artículo, p. 3",
    engineCode: null,
    gap: "Requiere análisis global 2D/3D con la rigidez semirrígida de conexiones y bases. El motor no lo realiza.",
  },
  {
    id: "imperfections",
    area: "Análisis global",
    name: "Imperfecciones globales (inclinación de puntales o fuerzas horizontales equivalentes)",
    reference: "Artículo, p. 4",
    engineCode: null,
    gap: "No se modelan. Dependen del análisis global.",
  },
  {
    id: "upright-frame",
    area: "Elementos",
    name: "Bastidores: puntales y diagonales (axil, flexión, pandeo)",
    reference: "Artículo, p. 3",
    engineCode: "APR-UPRIGHT",
    gap: "El motor lo declara «no evaluable»: necesita solicitaciones del análisis global y datos ensayados del puntal.",
  },
  {
    id: "base-anchors",
    area: "Elementos",
    name: "Placas base, presión sobre la losa y anclajes",
    reference: "Artículo, p. 3",
    engineCode: "APR-BASE",
    gap: "El motor lo declara «no evaluable»: faltan solicitaciones, datos de losa y de anclajes.",
  },
  {
    id: "beam-bending",
    area: "Elementos",
    name: "Largueros: estado tensional a flexión",
    reference: "Artículo, p. 3",
    engineCode: "APR-BEAM-BEND",
    gap: "Comprobación aislada con los datos introducidos. No sustituye a la verificación con rigidez de conexión ni al análisis global.",
  },
  {
    id: "beam-shear",
    area: "Elementos",
    name: "Largueros: esfuerzo cortante",
    reference: "Artículo, p. 5",
    engineCode: "APR-BEAM-SHEAR",
    gap: "Comprobación aislada con los datos introducidos.",
  },
  {
    id: "beam-deflection",
    area: "Elementos",
    name: "Largueros: flecha (el artículo indica un máximo de L/200, con valores menores en algunas instalaciones)",
    reference: "Artículo, p. 5",
    engineCode: "APR-BEAM-DEFL",
    gap: "El divisor de flecha es una entrada del usuario: el motor no presume su valor.",
  },
  {
    id: "connectors",
    area: "Elementos",
    name: "Conectores: cortante y flector en la grapa",
    reference: "Artículo, p. 5",
    engineCode: "APR-CONNECTION",
    gap: "Solo compara la resistencia introducida y exige verificación documental de su fuente.",
  },
  {
    id: "bracing",
    area: "Elementos",
    name: "Arriostrado vertical y horizontal, distanciadores y torsión del bloque de arriostrado",
    reference: "Artículo, p. 5",
    engineCode: null,
    gap: "No implementado.",
  },
  {
    id: "load-combinations",
    area: "Acciones y combinaciones",
    name: "Combinaciones de acciones en ELU y ELS (el artículo enumera tres combinaciones)",
    reference: "Artículo, p. 7",
    engineCode: null,
    gap: "El motor evalúa una única carga gravitatoria por nivel. No genera combinaciones.",
  },
  {
    id: "actions",
    area: "Acciones y combinaciones",
    name: "Acciones permanentes, variables y accidentales (impacto de carretilla, sismo, colocación de palés)",
    reference: "Artículo, p. 6",
    engineCode: null,
    gap: "No implementado. Solo se considera el peso de las unidades de carga.",
  },
  {
    id: "eccentricities",
    area: "Acciones y combinaciones",
    name: "Excentricidades de palés y de diagonales de arriostrado",
    reference: "Artículo, p. 8",
    engineCode: null,
    gap: "No implementado. El motor admite una distribución uniforme.",
  },
  {
    id: "tolerances",
    area: "Tolerancias, uso y mantenimiento",
    name: "Tolerancias de montaje, holguras y anchura de pasillos (EN 15620)",
    reference: "Artículo, p. 9",
    engineCode: null,
    gap: "Los datos aportados se contradicen entre sí y carecen de fuente primaria. No se han cargado como datos verificados.",
  },
  {
    id: "use-maintenance",
    area: "Tolerancias, uso y mantenimiento",
    name: "Uso, mantenimiento, inspecciones periódicas y evaluación de daños (EN 15635)",
    reference: "Artículo, p. 10",
    engineCode: null,
    gap: "Fuera del alcance del motor. Pendiente de las entidades de instalación e inspección.",
  },
  {
    id: "rack-condition",
    area: "Tolerancias, uso y mantenimiento",
    name: "Estado del rack y daños existentes",
    reference: RESEARCH,
    engineCode: null,
    gap: "No implementado. El motor no conoce el estado ni las modificaciones de una instalación existente.",
  },
  {
    id: "load-plate",
    area: "Tolerancias, uso y mantenimiento",
    name: "Placa de cargas e instrucciones del fabricante",
    reference: RESEARCH,
    engineCode: null,
    gap: "No implementado. Las capacidades autorizadas deben salir de la documentación del fabricante o de ingeniería.",
  },
  {
    id: "operations-safety",
    area: "Tolerancias, uso y mantenimiento",
    name: "Compatibilidad con carretillas y pasillos, evacuación y protección contra incendios",
    reference: RESEARCH,
    engineCode: null,
    gap: "Fuera del alcance de la aplicación. Depende del emplazamiento y de la normativa aplicable.",
  },
];
