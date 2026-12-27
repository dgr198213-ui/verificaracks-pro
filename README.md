# VerificaRacks Pro

**VerificaRacks Pro** es una aplicación web en desarrollo para apoyar la ingeniería, documentación y revisión técnica de sistemas de almacenamiento industrial. Su objetivo es reunir en un mismo expediente la información de fabricantes, los documentos de origen, los parámetros técnicos, las comprobaciones y la trazabilidad de las revisiones.

El producto está concebido para profesionales independientes y empresas de ingeniería/instalación. El ámbito inicial previsto es España.

> **Estado del producto:** prototipo funcional en evolución. Hay módulos utilizables y controles automatizados, pero el conjunto todavía no está preparado para producción profesional ni para ofrecer un SaaS multiempresa a clientes externos.

**Aplicación publicada:** [Abrir VerificaRacks Pro](https://dgr198213-ui.github.io/verificaracks-pro/)  
**Repositorio:** [dgr198213-ui/verificaracks-pro](https://github.com/dgr198213-ui/verificaracks-pro)

## 1. Qué pretende resolver

La aplicación está diseñada para ayudar a:

- Organizar fabricantes, sistemas, componentes y documentación técnica.
- Conservar los documentos originales y relacionar los datos extraídos con su fuente.
- Registrar parámetros con unidades, página/referencia, condiciones de aplicación y derechos de uso.
- Revisar evidencias técnicas y mantener el estado de cada dato.
- Preparar, a medio plazo, expedientes de ingeniería reproducibles y documentación controlada.
- Incorporar motores de cálculo específicos por familia de sistema, únicamente cuando estén implementados y validados.

La aplicación es una herramienta de apoyo. No sustituye el criterio, la comprobación independiente, las atribuciones ni la responsabilidad del técnico competente. Una etiqueta de «verificado» dentro de la biblioteca acredita el estado de revisión registrado para ese dato y su alcance; no constituye por sí sola una certificación de la instalación.

## 2. Estado funcional actual

Estado conocido del repositorio a **27 de diciembre de 2026**.

| Módulo                              | Estado actual                       | Alcance real                                                                                                                                                                                      |
| ----------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Aplicación web                      | Implementado                        | Interfaz React/TypeScript publicada mediante GitHub Pages.                                                                                                                                        |
| Cuenta y espacios de trabajo        | Parcial                             | Hay base de autenticación Supabase y estructura de organización/membresía. Faltan completar y probar los controles de autorización de extremo a extremo.                                          |
| Fabricantes y biblioteca documental | Parcial                             | Alta y consulta de fabricantes/documentos, adjuntos privados y metadatos de procedencia. La prueba E2E completa de subida, descarga y aislamiento aún está pendiente.                             |
| Parámetros técnicos                 | Parcial                             | Captura manual de parámetros, unidades, fuente, página, condiciones, limitaciones y derechos.                                                                                                     |
| Revisión de evidencias              | Implementado en su flujo inicial    | Estados documentado-no-validado, en revisión, verificado, contradictorio y rechazado, con datos de revisión y trazabilidad.                                                                       |
| Contraste de parámetros             | Parcial                             | Existen controles de correspondencia entre evidencia y parámetro declarado, incluidas comprobaciones de unidades y valores. No reemplazan la revisión técnica del documento y de sus condiciones. |
| Lectura de Excel                    | Implementado como vista previa      | Permite seleccionar un .xlsx, leer sus hojas en el navegador y mostrar encabezados y una muestra de filas. No guarda ni importa registros en la base de datos.                                    |
| Cálculo APR                         | Experimental / preliminar           | Motor versionado APR_PRELIMINAR 0.2.0 para comprobaciones parciales de larguero aislado. El resultado global permanece «INCOMPLETO / NO EVALUABLE».                                               |
| Otras familias de cálculo           | No implementado                     | No hay motores habilitados para compactación, cantiléver, dinámica, picking, entreplantas ni sistemas automatizados.                                                                              |
| Diseño, planos y despiece           | En desarrollo / objetivo            | Forma parte del alcance previsto, pero no debe interpretarse como un flujo completo de diseño y validación estructural.                                                                           |
| Informes, firma y emisión           | No implementado como flujo completo | La generación documental controlada y la firma integrada siguen siendo objetivos de producto.                                                                                                     |
| Suscripciones, pagos y facturación  | No implementado                     | No hay un servicio comercial SaaS operativo.                                                                                                                                                      |

### 2.1 Importador Excel: límite importante

El lector actual procesa libros .xlsx localmente en el navegador y permite inspeccionar sus hojas. La vista previa:

- No modifica el archivo original.
- No carga el libro a Supabase.
- No crea fabricantes, documentos ni parámetros.
- No interpreta automáticamente las filas como registros de negocio.
- No valida capacidades ni datos estructurales.

La importación real requiere una fase posterior de mapeo de columnas, validación de datos, resolución de relaciones y confirmación antes de guardar. Hasta entonces, el Excel es una fuente para consulta y preparación, no una importación completada.

### 2.2 Motor APR: límite técnico

La versión APR_PRELIMINAR 0.2.0 realiza comprobaciones parciales de un larguero aislado cuando dispone de los datos necesarios. No calcula ni valida la capacidad global del sistema de almacenamiento.

Permanecen fuera de su alcance validado, entre otros, el análisis global del pórtico, la estabilidad global, los montantes, las placas base, los anclajes, la losa, las interacciones completas y las combinaciones de acciones. Los elementos no evaluables deben permanecer expresamente identificados como tales.

**No utilizar sus resultados como certificación, declaración de conformidad ni justificación estructural final.**

## 3. Alcance funcional previsto

El alcance objetivo se organiza en los siguientes bloques:

1. **Biblioteca técnica:** fabricantes, modelos, perfiles, componentes, propiedades, tablas de carga, documentos, revisiones y derechos.
2. **Expedientes:** proyecto, cliente, emplazamiento, sistema, geometría, acciones, hipótesis, responsables, revisiones y documentos.
3. **Ingeniería y cálculo:** motores independientes y versionados para cada familia, con entradas, unidades, hipótesis, límites, advertencias y resultados reproducibles.
4. **Diseño y mediciones:** configuración geométrica, planta, alzado, despiece y cantidades.
5. **Revisión y trazabilidad:** evidencias, incidencias, decisiones, historial y aprobaciones.
6. **Documentación:** memorias, anexos, planos, códigos documentales, revisiones, hashes y exportaciones.
7. **Firma y emisión:** integración futura con proveedores externos, conservación del documento firmado y evidencias de validación.
8. **SaaS multiempresa:** organizaciones, usuarios, roles, permisos, auditoría, almacenamiento privado y separación de datos.
9. **Modelo comercial:** planes profesionales/empresariales y pago por proyecto, sujeto a una fase posterior.

Este listado describe el alcance previsto, no funcionalidades que puedan darse por terminadas.

## 4. Familias de sistemas contempladas

La arquitectura de producto contempla:

- Estantería convencional / APR.
- Sistemas de compactación.
- Cantiléver.
- Sistemas dinámicos.
- Picking, longspan y shelving.
- Entreplantas y multinivel.
- Sistemas automatizados / AS/RS y autoportantes.

La existencia de una familia en el catálogo, en un formulario o en la documentación no significa que exista un motor de cálculo operativo para ella. Cuando no haya un método implementado y revisado, la aplicación deberá limitarse al registro documental y bloquear cualquier declaración de verificación calculada.

## 5. Criterios de fiabilidad de los datos

VerificaRacks Pro diferencia expresamente entre:

- **Documentado, no validado:** dato capturado desde una fuente, todavía sin revisión técnica.
- **En revisión:** evidencia sometida a contraste.
- **Verificado:** revisión registrada con fuente, referencia, unidad cuando proceda, responsable y criterio.
- **Contradictorio:** existen fuentes o valores incompatibles; no debe consumirse como dato válido.
- **Rechazado:** evidencia descartada.
- **Estimado:** valor orientativo que no debe confundirse con una declaración del fabricante.

Reglas esenciales:

- Conservar el documento original sin alterarlo.
- No convertir una captura manual o una vista previa Excel en un dato verificado.
- Mantener la relación entre parámetro, componente, modelo, fabricante y fuente.
- Registrar unidades, condiciones de aplicación, revisión y página cuando existan.
- No atribuir automáticamente a un fabricante documentos cuya titularidad no esté demostrada.
- No reutilizar ni redistribuir documentación normativa o de fabricantes sin derechos suficientes.

## 6. Seguridad y preparación para producción

La arquitectura incorpora Supabase Auth, PostgreSQL, políticas RLS y almacenamiento privado. Sin embargo, la preparación para producción requiere cerrar y demostrar, como mínimo:

- Matriz completa de permisos por usuario, organización y expediente.
- Pruebas negativas de aislamiento entre organizaciones.
- Revisión de todas las funciones de servidor y de cualquier acceso privilegiado.
- Pruebas E2E reales de subida, descarga, acceso y recuperación de archivos.
- Gestión de sesiones, recuperación de cuenta y MFA para roles privilegiados.
- Revisión de migraciones, secretos, copias de seguridad y restauración.
- Auditoría de seguridad y revisión de privacidad y obligaciones contractuales.

**No habilitar clientes externos ni utilizar el estado actual como SaaS multiempresa de producción hasta superar estos controles.** La publicación en GitHub Pages acredita que existe una versión accesible, no que la plataforma esté certificada, securizada o lista para operar con datos profesionales reales.

## 7. Arquitectura y tecnologías

Stack principal presente en el repositorio:

- React y TypeScript.
- TanStack Start / Router y TanStack Query.
- Supabase Auth, PostgreSQL y Storage.
- Zod para validación de esquemas.
- Vitest para pruebas.
- Vite y Bun/npm para desarrollo y automatización.

La dirección arquitectónica es un monolito modular, con separación entre interfaz, casos de uso, dominio, motores de ingeniería, persistencia, documentos e integraciones externas.

### Desarrollo local

Requisitos: Node.js compatible con Vite 8 (Node 20.19+ o 22.12+ recomendado).

```bash
npm install
npm run dev
```

Comprobaciones disponibles:

```bash
npm run format:check
npm run typecheck
npm test
npm run lint
npm run build
```

El pipeline de CI asociado a la incorporación de la vista previa Excel completó correctamente formato, TypeScript, pruebas, lint y build. Esto valida esos controles de software en esa revisión; no valida los métodos de cálculo ni la seguridad integral del SaaS.

## 8. Documentación técnica del repositorio

- [Definición de producto y arquitectura SaaS](docs/VERIFICARACKS_PRO_SAAS_PRODUCT.md)
- [Hoja de ruta del producto](docs/VERIFICARACKS_PRO_ROADMAP.md)
- [Gobierno del producto y derechos sobre datos](docs/PRODUCT_GOVERNANCE_AND_DATA_RIGHTS.md)
- [Registro normativo y regulatorio de España](docs/SPAIN_REGULATORY_AND_STANDARDS_REGISTER.md)
- [Auditoría de línea base del motor APR](docs/APR_ENGINE_BASELINE_AUDIT.md)
- [Arquitectura de ingeniería estructural](docs/STRUCTURAL_ENGINEERING_ARCHITECTURE.md)
- [Protocolo de validación de ingeniería](docs/ENGINEERING_VALIDATION_PROTOCOL.md)
- [Inventario de biblioteca normativa](docs/NORMATIVE_LIBRARY_INVENTORY.md)
- [Catálogo normativo revisado](docs/NORMATIVE_CATALOGUE_CHECK_2026-12-26.md)

La hoja de ruta contiene fases propuestas y criterios de aceptación. No debe interpretarse como un registro automático de tareas completadas; el estado real debe comprobarse en el código, las pruebas y las evidencias de cada módulo.

## 9. Titularidad, independencia y derechos

VerificaRacks Pro es un proyecto independiente. No es una herramienta interna, iniciativa, producto ni activo de GSA ni de otra empresa empleadora o cliente. El trabajo profesional realizado en otros entornos no transfiere automáticamente titularidad sobre este repositorio, su código, marca, cuentas, infraestructura o datos.

Los documentos aportados por usuarios, fabricantes o terceros conservan sus derechos y restricciones. El uso profesional propio, el desarrollo interno, la explotación comercial del SaaS y la redistribución de contenidos son alcances distintos y deben estar cubiertos por los permisos correspondientes.

No se concede por este README una licencia de reutilización, redistribución o explotación del código o de los materiales del repositorio. Deben respetarse los avisos y acuerdos aplicables.

## 10. Próximas prioridades técnicas

1. Cerrar el flujo guiado de navegación y uso de la biblioteca.
2. Completar la importación Excel real mediante mapeo, validación y confirmación transaccional.
3. Probar de extremo a extremo la biblioteca y el almacenamiento privado.
4. Completar autorización, RLS y aislamiento multiempresa.
5. Mantener el motor APR en estado preliminar hasta disponer de método, casos de referencia y revisión técnica independiente.
6. Definir criterios de aceptación separados para cada familia de cálculo.
7. Construir el expediente técnico y el control documental antes de habilitar firma, emisión y monetización.

---

**Resumen:** VerificaRacks Pro ya dispone de una base web funcional, una biblioteca técnica inicial, captura y revisión de evidencias, controles de coherencia y lectura preliminar de Excel. El cálculo APR sigue siendo parcial y no evaluable globalmente; la importación Excel a base de datos, los motores de otras familias, el expediente integral y la operación SaaS comercial siguen pendientes.
