# Auditoría de línea base — motor APR

**Objeto:** `src/lib/apr-engine.ts` en la línea base `main` consultada el 26-12-2026.
**Versión declarada por código:** `APR_PRELIMINAR 0.2.0`.
**Resultado:** módulo de comprobaciones aisladas preliminares; no es un análisis estructural global APR ni un motor EN 15512 validado.

## 1. Alcance realmente implementado

El esquema de entrada contiene datos geométricos de configuración, palés y masa, propiedades de un larguero, resistencia/evidencia de conexión y campos descriptivos de montante, arriostramiento, base, anclajes y losa.

La función `calculateApr` calcula:

- carga gravitatoria por nivel a partir del número de palés, masa y (g=9,81\,m/s²);
- reparto igualitario entre dos largueros;
- carga lineal equivalente;
- momento y cortante de una viga biapoyada bajo carga uniforme;
- resistencia elástica a flexión a partir de (W_{el}), (f_y) y (gamma_{M0});
- resistencia a cortante a partir de (A_v), (f_y) y (gamma_{M0});
- flecha elástica de viga biapoyada y comparación con un divisor (L/n) introducido;
- ratio demanda/resistencia de conexión solo si hay resistencia, fuente, vínculo de evidencia y marca de dato verificado.

## 2. Límites expresos del código

El resultado define `globalCapacity: null` y `overallStatus: "INCOMPLETO / NO EVALUABLE"`.

Las comprobaciones de montantes/bastidor y placa base/anclajes/losa se devuelven como `no_evaluable`, con sus datos faltantes. El motor añade advertencias de que es una comprobación preliminar de elementos aislados y no una validación profesional.

## 3. Capacidades objetivo aún no implementadas

No se observa en este módulo:

- análisis matricial espacial 3D ni ensamblaje de rigidez global;
- no linealidad geométrica (P-\Delta) o (P-\delta);
- cálculo de `alpha_cr`;
- rigidez a cortante del bastidor (S);
- curva momento-rotación de conector (K_0);
- rigidez de base `K_base`;
- imperfecciones globales/locales;
- secciones efectivas de perfiles perforados;
- pandeo flexional, torsional o flexo-torsional del montante;
- interacción global de esfuerzos de bastidor;
- anclajes, placa base, losa o interacción con cimentación;
- combinaciones completas de acciones de proyecto.

Estos elementos pertenecen a la especificación objetivo y no deben figurar en la interfaz como prestaciones disponibles hasta implementarse y validarse.

## 4. Hipótesis que deben permanecer visibles

- Dos largueros por nivel y reparto igual.
- Carga uniformemente distribuida equivalente.
- Viga aislada biapoyada.
- Propiedades elásticas introducidas sin reducción por perforaciones, daño, corrosión o interacción con montante.
- Coeficiente parcial y límite de flecha configurados por usuario; no son valores normativos inferidos por la aplicación.

La resistencia de conexión comparada con el cortante máximo de una viga aislada solo es representativa si la evidencia documenta el mismo tipo de conexión, carga, configuración y criterio. No sustituye una comprobación completa del nudo.

## 5. Riesgos y acciones recomendadas

| Prioridad | Hallazgo                                                                                      | Acción                                                                                                                                  |
| --------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Alta      | El nombre de la pantalla puede inducir a interpretar el resultado como capacidad APR global.  | Mantener etiqueta «preliminar / elemento aislado» en cada pantalla, exportación y resultado.                                            |
| Alta      | Los datos geométricos y de estabilidad del bastidor no intervienen aún en las comprobaciones. | Mostrar claramente qué entradas son descriptivas y cuáles participan en cada ecuación.                                                  |
| Alta      | `beamDataVerified` es una marca del cliente y no prueba por sí sola una revisión autorizada.  | En servidor, resolver estado y alcance desde evidencia persistida; no confiar en booleano del navegador para elevar nivel de confianza. |
| Media     | La hipótesis de reparto 50/50 puede no corresponder a todas las configuraciones.              | Mantener como hipótesis explícita y añadir distribución validada por modelo/fabricante cuando exista.                                   |
| Media     | La ecuación de flecha requiere coherencia de unidades y esquema biapoyado/UDL.                | Añadir pruebas dimensionales y benchmarks independientes de flexión, cortante y flecha.                                                 |
| Media     | Los coeficientes y límites proceden de entradas configuradas.                                 | Registrar fuente, revisión y justificación de cada parámetro; no usar valores predeterminados como regla normativa.                     |

## 6. Próximo trabajo de ingeniería

1. Añadir pruebas de regresión y dimensionales para cada ecuación existente.
2. Separar el contrato del motor de la interfaz y persistir instantánea exacta de entradas.
3. Sustituir cualquier confianza en flags del cliente por consulta/autorización de evidencia en servidor.
4. Diseñar el modelo de análisis global APR y sus contratos de ensayo/benchmark antes de programar el solver.
5. Mantener el motor actual como adaptador preliminar hasta que la nueva ruta supere las puertas del protocolo de validación.

## 7. Fuentes y alcance

Esta auditoría es estática y se basa en el archivo indicado en la línea base del repositorio. No incluye ejecución local, inspección de la interfaz completa, verificación de datos de producción, revisión de una norma licenciada ni validación por especialista estructural.
