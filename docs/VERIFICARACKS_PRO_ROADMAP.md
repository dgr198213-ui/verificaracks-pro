# VerificaRacks Pro — hoja de ruta del producto

**Estado:** hoja de ruta propuesta. Los hitos no representan funcionalidades terminadas ni validación técnica, jurídica o normativa.

## Principios de ejecución

1. Producto, código, cuentas, infraestructura, marca y documentación operados de forma independiente.
2. Separación estricta de datos por organización y por expediente.
3. Procedencia, derechos de uso y estado de verificación para cada dato técnico.
4. Ningún motor se habilita para uso profesional sin método documentado, casos de referencia y revisión competente.
5. Cada fase termina con criterios verificables; no se avanza por calendario si existen bloqueos críticos.
6. No aplicar migraciones remotas, modificar datos de producción ni introducir recursos de terceros sin revisión y autorización.

## Estado de capacidades conocido en la línea base

| Área                                           | Estado observado | Interpretación                                                                                                                          |
| ---------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend y stack TypeScript                    | Existente        | React, TanStack, Supabase y Vitest presentes en el repositorio.                                                                         |
| Catálogo y vocabulario de verificación         | Parcial          | Hay estructuras iniciales; falta gobierno completo de fuentes, licencias y publicación.                                                 |
| Configurador APR y persistencia de ejecuciones | Preliminar       | APR 0.2.0 calcula larguero aislado y algunas comprobaciones; bastidor, montantes, bases y estabilidad son no evaluables.                |
| Autenticación                                  | Implementada     | Supabase Auth individual, sesión SSR/browser y rutas protegidas; falta endurecimiento operativo (MFA/recuperación y revisión completa). |
| Autorización multiempresa y RLS                | Parcial          | Base de membresías/RLS y Storage privado con pruebas de políticas; falta completar matriz de permisos y pruebas E2E multi-organización. |
| Biblioteca y adjuntos privados                 | Parcial          | Biblioteca personal y bucket privado; pendiente prueba E2E real de subida/descarga con sesión de usuario.                               | \n  | Documentación controlada | Parcial | Metadatos, hash y estados iniciales; falta expediente versionado, aprobación e integridad de entregables. |
| Firma, pagos y facturación                     | Propuesto        | No se consideran implementados.                                                                                                         |
| Motores para otras familias                    | No implementados | Arquitectura objetivo documentada para seis familias adicionales; no hay motores habilitados.                                           |

## Fase 0 — saneamiento de línea base

**Objetivo:** disponer de una base reproducible, auditable y segura antes de ampliar el producto.

- Corregir formato, lint, tipos, tests y build.
- Inventariar rutas, tablas, funciones de servidor, políticas RLS y migraciones.
- Identificar todos los accesos privilegiados y sus límites.
- Revisar dependencias, secretos, configuración y entornos sin revelar credenciales.
- Separar hechos comprobados, deuda técnica y propuestas.

**Aceptación:** CI completo verde y reproducible; mapa de accesos y datos; riesgos críticos priorizados. No lanzar si falla cualquier control crítico.

## Fase 1 — identidad y aislamiento multiempresa

- Supabase Auth con identidad individual, recuperación y MFA para roles privilegiados.
- Organizaciones, miembros, invitaciones y roles.
- Permisos por organización y proyecto.
- RLS en todas las tablas con datos privados y Storage privado.
- Autorización en servidor; no confiar en identificadores de organización enviados por el cliente.
- Pruebas negativas automatizadas de lectura y escritura cruzada entre dos organizaciones.
- Revisar el uso de service role y restringirlo a operaciones administrativas justificadas.

**Aceptación:** una organización no puede leer, modificar, enumerar ni descargar datos de otra, incluso manipulando peticiones. Pruebas automatizadas y revisión de seguridad aprobadas.

## Fase 2 — expediente técnico y control documental

- Expedientes, clientes, emplazamientos, responsables y miembros.
- Estados de flujo y permisos.
- Revisiones inmutables de geometría, hipótesis, componentes y fuentes.
- Documentos originales y derivados con código, revisión, fecha, autor y procedencia.
- Historial de eventos y auditoría.
- Exportación y recuperación de un expediente completo.

**Aceptación:** expediente reproducible y exportable; los documentos originales no se sobrescriben y cada cambio queda trazado.

## Fase 3 — biblioteca técnica gobernada

- Fabricantes, familias, modelos, perfiles, componentes y propiedades.
- Registro de fuente, revisión, página, condiciones, derechos y restricciones.
- Estados de evidencia: pendiente, en revisión, documentado no validado, verificado, contradictorio, estimado y rechazado.
- Flujo de revisión y publicación de entradas globales.
- Aislamiento por defecto de aportaciones privadas de clientes.
- Proceso de retirada, corrección y aviso ante datos erróneos.

**Aceptación:** cada dato consumido por un cálculo tiene procedencia, ámbito de aplicación, estado y derechos revisados.

## Fase 4 — primer motor de ingeniería reproducible\n\n**Documentación de arquitectura creada:** `docs/STRUCTURAL_ENGINEERING_ARCHITECTURE.md`, `docs/APR_ENGINE_BASELINE_AUDIT.md` y `docs/ENGINEERING_VALIDATION_PROTOCOL.md`. La auditoría confirma que APR 0.2.0 es un cálculo preliminar de larguero aislado, no el análisis global descrito como objetivo.

- Auditar el configurador y el cálculo APR existentes.
- Definir contrato de motor: versión, unidades, entradas, hipótesis, límites, comprobaciones, advertencias y resultados.
- Separar cálculo puro de UI, persistencia y servicios externos.
- Crear casos de referencia independientes y pruebas de regresión.
- Revisión técnica de método, entradas y resultados por profesional competente.
- Bloquear resultados cuando falten datos o condiciones de aplicación.

**Aceptación:** ejecución reproducible desde una instantánea; informe de validación técnica; incertidumbres y límites visibles. No declarar conformidad normativa sin evidencia y revisión.

## Fase 5 — diseño, mediciones y documentación

- Configuración geométrica y vistas de planta/alzado.
- Despiece y cantidades con unidades, reglas y procedencia.
- Memorias, anexos y fichas desde plantillas versionadas.
- PDF y formatos de intercambio.
- Hash de entregables y relación con la revisión exacta del expediente.
- Diferenciar claramente representación, medición, cálculo y verificación.

**Aceptación:** paquete documental coherente con una revisión congelada y con trazabilidad de todos los datos.

## Fase 6 — firma y emisión

- Modelo de firmantes, solicitudes, eventos y estados.
- Integración mediante adaptadores de proveedores externos.
- Validación de integridad, certificados, cadena y sellos temporales cuando corresponda.
- Conservación del original firmado y evidencias.
- Revisión jurídica de flujos, niveles de firma, atribuciones y visado cuando aplique.

**Aceptación:** prueba de extremo a extremo con proveedor; validación independiente de firma; responsabilidades profesionales claramente delimitadas.

## Fase 7 — monetización y beta privada en España

- Plan profesional, pago por proyecto y plan empresarial.
- Cuotas, libro de consumo y límites transparentes.
- Checkout, webhooks idempotentes, facturación e impuestos.
- Términos, privacidad, DPA, subencargados, retención y exportación.
- Soporte, monitorización, backups y respuesta a incidentes.
- Beta con participantes seleccionados mediante acuerdos independientes.

**Aceptación:** costes unitarios medidos, soporte operativo, cumplimiento contractual revisado y ausencia de bloqueos críticos.

## Fase 8 — expansión\n\nLa secuencia de desarrollo de motores debe seguir las puertas de habilitación del protocolo de validación. El siguiente incremento técnico es cerrar las pruebas dimensionales y benchmarks del APR preliminar, reforzar la trazabilidad de evidencia en servidor y diseñar el modelo global APR antes de introducir otros motores.

- Motores adicionales por familia: compactación, cantilever, dinámica, picking, entreplantas y automatizadas.
- Inspecciones, mediciones y seguimiento de incidencias.
- API e integraciones de terceros.
- Escalado de procesos y workers solo cuando métricas lo justifiquen.

**Aceptación:** cada familia dispone de método, fuentes, pruebas y revisión propios; no hereda automáticamente criterios de otra.

## Bloqueos de salida a producción

- CI completo y repetible.
- Identidad individual y MFA para roles privilegiados.
- RLS, Storage privado y pruebas de aislamiento multiempresa.
- Revisión de server functions, service role, secretos y dependencias.
- Backups y restauración probada.
- Auditoría, trazabilidad e integridad documental.
- Motores revisados con casos de referencia.
- Firma, pagos, privacidad, contratos e impuestos revisados.
- Plan de soporte, incidentes y continuidad.

## Fuera de alcance de esta hoja de ruta

Esta hoja de ruta no certifica el estado actual del código, no valida motores ni sustituye una revisión profesional. Tampoco autoriza la aplicación de migraciones remotas, la incorporación de datos de terceros o la publicación de documentos protegidos.
