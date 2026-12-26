# Contratos del núcleo de ingeniería

**Estado:** primera implementación de contratos compartidos; no constituye un motor de cálculo.
**Ámbito:** unidades, conversiones y trazabilidad de parámetros de fabricante.

## 1. Unidades y magnitudes

El núcleo define unidades SI y unidades de trabajo habituales en ingeniería de estanterías. Cada unidad tiene una dimensión física y un factor de conversión a SI.

Dimensiones incluidas:

- Longitud, área, volumen y segundo momento de área.
- Masa, fuerza, momento y tensión.
- Carga lineal, aceleración y densidad.
- Magnitudes adimensionales y porcentajes.

Funciones disponibles:

- `toSi` y `fromSi`: conversión a/desde la unidad SI de la dimensión.
- `convertUnit`: conversión entre unidades de una misma dimensión.
- `createQuantity`: creación de una magnitud finita.
- `convertQuantity`: conversión de un objeto cantidad.
- `addQuantities`: suma con conversión a la unidad del primer término.

Las conversiones entre dimensiones incompatibles generan error. No se convierte masa a fuerza automáticamente: la conversión requiere introducir explícitamente la aceleración gravitatoria y definir si se trata de masa o peso.

## 2. Contrato de evidencia de fabricante

Cada parámetro se almacena como dato trazable, no como una capacidad universal. El contrato separa:

- Fabricante, familia, modelo y componente.
- Clave del parámetro, valor original, valor estructurado y unidad.
- Origen: declaración de fabricante, ensayo, certificado, cálculo, catálogo o hipótesis interna.
- Documento, revisión, página, fecha y hash SHA-256.
- Condiciones de aplicación, configuración y limitaciones.
- Estado de verificación.
- Alcance de derechos y notas sobre el uso autorizado.
- Responsable y fecha de revisión.

Un dato numérico requiere unidad explícita. El estado `verified` exige revisión, página, hash, responsable y fecha. La verificación técnica y los derechos de explotación son dimensiones independientes: un parámetro puede estar técnicamente verificado para uso profesional personal y, aun así, quedar bloqueado para cálculos comerciales SaaS o redistribución.

## 3. Estados y bloqueos

| Estado                     | Significado                                                       |
| -------------------------- | ----------------------------------------------------------------- |
| `pending`                  | Pendiente de identificación o revisión.                           |
| `documented_not_validated` | Localizado en una fuente; no se ha evaluado su aplicabilidad.     |
| `in_review`                | En revisión técnica.                                              |
| `verified`                 | Revisado con trazabilidad completa dentro de un alcance definido. |
| `contradictory`            | Existen fuentes incompatibles.                                    |
| `estimated`                | Estimación explícita; no equivale a dato verificado.              |
| `rejected`                 | Dato rechazado o no aplicable.                                    |

No existe transición automática de documentado a verificado. No se extraen capacidades ni se alimenta APR con estos registros todavía.

## 4. Límites y siguientes pasos

- No se ha añadido persistencia ni migración de base de datos.
- No se ha conectado la biblioteca personal ni el bucket privado a este contrato.
- El hash identifica el fichero exacto; no sustituye la referencia a página, revisión o configuración.
- La autorización profesional declarada no modifica automáticamente los derechos de cada fuente.
- El núcleo no calcula esfuerzos, resistencias ni estabilidad. `canUseAsVerifiedEvidence` comprueba trazabilidad técnica; `canUseInCommercialCalculation` exige autorización comercial SaaS expresa; `canRedistributeSourceContent` exige permiso de redistribución específico.

Siguiente incremento: definir contratos de materiales, secciones y acciones con las mismas reglas de unidades y procedencia, y después diseñar la integración de evidencia con la biblioteca documental.

## 5. Control de formato

El documento y los módulos de este incremento se han normalizado con Prettier; la CI debe confirmar los controles completos del repositorio.

## 6. Matriz de derechos de uso

| Alcance                          | Verificación técnica                                                            | Cálculo comercial SaaS                           | Redistribución del contenido fuente                          |
| -------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------ |
| `personal_professional_use`      | Permitida dentro del alcance profesional declarado                              | Bloqueada                                        | Bloqueada                                                    |
| `internal_development`           | Permitida para desarrollo interno                                               | Bloqueada                                        | Bloqueada                                                    |
| `commercial_saas_use_authorized` | Permitida                                                                       | Permitida para los usos expresamente autorizados | No implica permiso para copiar o mostrar el contenido fuente |
| `redistribution_permitted`       | Permitida                                                                       | Permitida                                        | Permitida dentro de los límites documentados                 |
| `unknown`                        | La trazabilidad técnica puede revisarse, pero el alcance de uso queda pendiente | Bloqueada                                        | Bloqueada                                                    |

La clasificación es un control de producto y no una interpretación legal automática. El responsable debe conservar la evidencia del permiso y describir su alcance exacto en `rightsNotes`.

El estado `verified` nunca concede por sí mismo derechos comerciales, de publicación ni de redistribución.
