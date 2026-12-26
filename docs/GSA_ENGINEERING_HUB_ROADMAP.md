# GSA Engineering Hub — plan de evolución

## Objetivo

Evolucionar VerificaRacks Pro como núcleo de ingeniería técnica de GSA, reutilizando su catálogo, biblioteca documental, trazabilidad y configurador APR. Esta iniciativa toma como referencia patrones funcionales públicos de plataformas de cálculo estructural (flujo por fases, revisión, cálculo reproducible y entregables), pero su diseño, código y documentación son originales y específicos para almacenamiento industrial.

## Principios no negociables

1. **No sustituir validación profesional.** La aplicación asiste al técnico; no certifica ni aprueba automáticamente una instalación.
2. **Evidencia antes que resultado.** Todo dato técnico debe conservar fuente primaria, fabricante/modelo, revisión, página, unidad, condiciones y estado de verificación.
3. **No inferir capacidades.** Datos pendientes, estimados, contradictorios o documentados sin validar no pueden presentarse como capacidades autorizadas.
4. **Trazabilidad reproducible.** Cada ejecución conserva entradas, hipótesis, motor y versión, resultados, fecha y responsable.
5. **Separación por familia.** Una familia sin método y datos validados permanece en modo documental; no hereda reglas de otra familia.
6. **Control documental.** Los originales se conservan; las salidas derivadas llevan código, revisión, fecha, proyecto y autor.
7. **Seguridad por defecto.** No introducir credenciales en el repositorio ni abrir acceso público a datos operativos.

## Alcance funcional objetivo

| Área           | Capacidades previstas                                         | Dependencias / límites                                  |
| -------------- | ------------------------------------------------------------- | ------------------------------------------------------- |
| Expedientes    | Cliente, emplazamiento, sistema, alcance, responsables, estado y archivos | Requiere modelo de permisos y persistencia |
| Biblioteca técnica | Fabricantes, modelos, perfiles, componentes, documentos y fuentes | Reutilizar catálogo actual; conservar procedencia |
| Cálculo        | Hipótesis, entradas, verificaciones y resultados versionados   | Solo motores implementados y validados por familia |
| Diseño         | Planta, alzado, geometría y representación 3D                  | No confundir visualización con comprobación estructural |
| Anclajes       | Datos de soporte, fijación y comprobaciones aplicables         | Método y documentación del fabricante necesarios |
| Mediciones     | Despiece, cantidades, unidades y reglas de medición            | Separar cantidades calculadas de cantidades verificadas |
| Presupuestos   | Material, transporte, montaje y partidas manuales              | No sobrescribir ni sustituir GSA Ofertas |
| Documentación  | Memoria, planos, fichas, informes y exportaciones               | Plantillas controladas y referencias cruzadas |
| Inspecciones   | Daños, deformaciones, fotografías y acciones                   | Reutilizar el flujo de inspección cuando exista |
| Calidad ISO    | Revisiones, aprobaciones, registro de cambios y auditoría       | Aprobación por persona competente |

## Flujo de expediente propuesto

1. Alta del expediente y asignación de identificador.
2. Recopilación de documentación original y registro de su procedencia.
3. Identificación del sistema, fabricante, modelo y condiciones de uso.
4. Definición de geometría, acciones, hipótesis y datos faltantes.
5. Selección explícita del método y del motor aplicable.
6. Ejecución reproducible; las comprobaciones sin datos suficientes quedan como no evaluables.
7. Revisión técnica de entradas, hipótesis y resultados.
8. Generación de documentos derivados con código y revisión.
9. Aprobación por responsable autorizado y entrega.
10. Conservación del expediente y del historial completo.

## Normativa y alcance

La plataforma deberá contemplar, cuando corresponda y previa revisión de las ediciones vigentes y su aplicabilidad:

- UNE-EN 15512: diseño estructural de sistemas de almacenamiento de acero ajustables.
- UNE-EN 15620: tolerancias, deformaciones y holguras.
- UNE-EN 15629: especificación de equipos de almacenamiento.
- Otras normas, especificaciones de fabricante y requisitos de proyecto aplicables.

No se deben codificar coeficientes, fórmulas, límites ni criterios normativos a partir de resúmenes comerciales. Cada regla implementada deberá tener referencia normativa/documental, versión, justificación, pruebas y revisión por personal competente.

## Arquitectura de evolución

- Mantener React, TypeScript, TanStack Start/Router, TanStack Query, Zod y Supabase/PostgreSQL ya presentes.
- Extender el dominio actual de catálogo y cálculo mediante módulos acotados, sin duplicar fabricantes, sistemas, componentes ni evidencias.
- Mantener motores de cálculo puros y separados de la interfaz y del acceso a datos.
- Persistir cada ejecución como instantánea inmutable de entradas, hipótesis, versión de motor y resultados.
- Generar documentos desde datos estructurados y plantillas versionadas.
- Integrar GSA Ofertas mediante referencias/exports controlados; no duplicar su circuito comercial.

## Fases de implementación

### Fase 0 — línea base y seguridad

- Revisar CI, compilación, lint, tipos y pruebas.
- Resolver las incidencias de seguridad y confirmar el modelo de acceso.
- Revisar las migraciones existentes antes de aplicarlas a cualquier entorno.
- Identificar las funciones y pantallas ya implementadas para evitar duplicidades.

### Fase 1 — expediente técnico y control documental

- Modelo de expediente y relaciones con catálogo, cálculos y documentos.
- Código documental, revisión, autor, fecha y estado.
- Registro de originales, derivados y evidencias.
- Historial de cambios y permisos.

### Fase 2 — memoria técnica reproducible

- Plantillas controladas.
- Resumen de entradas, hipótesis, fuentes, resultados y límites.
- Referencias cruzadas a cálculo y documentos fuente.
- Exportación PDF/Excel cuando proceda.

### Fase 3 — mediciones y diseño

- Despiece desde configuraciones existentes.
- Planta/alzado y visualización geométrica.
- Unidades, reglas de medición y trazabilidad de cantidades.
- Integración no destructiva con GSA Ofertas.

### Fase 4 — expansión de motores

- Validar un método por familia antes de habilitar cálculo.
- Pruebas unitarias, casos de referencia y revisión técnica.
- Mantener las familias no cubiertas en modo documental.

## Criterios de aceptación

- No se rebaja ningún estado de verificación ni se promocionan datos no validados.
- Cada resultado se puede reproducir con la versión de motor y las entradas guardadas.
- Las exportaciones identifican expediente, código, revisión, fecha y autor.
- Los originales permanecen inalterados.
- No se publican datos internos ni secretos.
- CI, lint, typecheck, pruebas y build pasan antes de integrar cambios.
- Ningún motor se declara apto para uso técnico sin casos de validación documentados y revisión competente.

## Estado

Este documento define el alcance y la secuencia de trabajo. No declara implementadas las capacidades enumeradas ni valida ningún cálculo. El siguiente paso es auditar el estado real del repositorio y completar primero la línea base de seguridad y calidad antes de introducir nuevos flujos operativos.
