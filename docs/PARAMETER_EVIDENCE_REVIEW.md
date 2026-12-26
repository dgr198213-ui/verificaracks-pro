# Revisión de parámetros de fabricante

**Estado:** flujo de dominio implementado; pendiente de interfaz de revisión y conexión con materiales/secciones.

## Estados y transiciones

1. `documented_not_validated`: captura literal de un dato encontrado en una fuente.
2. `in_review`: un técnico inicia la comprobación.
3. `verified`: revisión técnica satisfactoria, con revisor, fecha, criterio, revisión del documento, página/tabla y SHA-256.
4. `contradictory`: la evidencia presenta discrepancias; no es utilizable.
5. `rejected`: la evidencia se descarta con motivo documentado.

No se permite pasar directamente de documentado a verificado. La decisión terminal requiere una revisión iniciada. Para verificar un parámetro numérico también es obligatoria su unidad.

## Separación de controles

- La revisión técnica queda registrada en `reviewedBy`, `reviewedAt` y `reviewNotes`.
- Solo la decisión `verified` completa `verifiedBy` y `verifiedAt`.
- Los derechos siguen en `rightsScope` y no se modifican por validar técnicamente el dato.
- `canUseAsVerifiedEvidence` comprueba la validación técnica.
- `canUseInCommercialCalculation` exige además un alcance de derechos que autorice expresamente el uso comercial SaaS o la redistribución.

## Límites actuales

Este incremento implementa contratos y transiciones de dominio con pruebas. Todavía no añade botones/formularios de revisión en la biblioteca, no crea registros de materiales o secciones y no conecta estos datos al motor APR. No realiza OCR ni interpreta automáticamente las tablas del fabricante.
