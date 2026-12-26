# Captura de parámetros desde la biblioteca privada

**Estado:** captura manual de datos documentados; no es extracción OCR ni validación de ingeniería.
**Persistencia:** `workspace_records`, tipo `manufacturer_parameter_evidence`, con aislamiento RLS por usuario y organización.

## Flujo

1. Registrar el fabricante en la biblioteca privada.
2. Adjuntar el catálogo, tabla, manual, certificado o plano.
3. Abrir **Registrar parámetro** en el documento.
4. Identificar familia, modelo, componente, clave, valor y unidad.
5. Registrar página/tabla, condiciones de aplicación, configuración y limitaciones.
6. Seleccionar el alcance de derechos que corresponda y describir el permiso.
7. Guardar el parámetro.

El registro queda en `documented_not_validated`. Se conserva el valor original, la unidad, la revisión, la página, el hash SHA-256 del archivo y las condiciones declaradas.

## Controles

- Los valores numéricos requieren unidad física.
- La configuración debe ser un objeto JSON.
- El parámetro queda vinculado al documento y al fabricante de origen.
- El registro no se marca como verificado automáticamente.
- El estado técnico y el alcance de derechos son independientes.
- Los derechos desconocidos bloquean el uso comercial y la redistribución.
- La captura requiere conexión porque escribe primero en el espacio privado de Supabase; después se conserva copia local de metadatos.

## Límites

- No hay OCR, lectura automática de tablas ni extracción de PDF en este incremento.
- No se interpretan tablas de cargas ni se calculan propiedades.
- No se envían documentos a servicios externos de IA.
- No se alimentan los motores APR ni otras familias.
- El dato no es válido para cálculo hasta completar la revisión técnica, verificar su configuración y confirmar el alcance de derechos.

Siguiente paso: revisión y aprobación de parámetros, vinculación con materiales/secciones y, después, lectura asistida de documentos dentro del alcance autorizado.

## 7. Control de calidad

La CI comprueba el esquema, los tipos, las pruebas y la compilación. La prueba real de carga, persistencia, recarga y descarga de un archivo requiere una sesión autenticada del usuario en el navegador; todavía no se considera validada por el mero hecho de que el código compile.
