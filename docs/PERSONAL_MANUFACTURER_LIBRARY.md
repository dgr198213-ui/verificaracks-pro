# Biblioteca personal de fabricantes

## Alcance

La biblioteca personal de VerificaRacks Pro permite que cada usuario registre sus fabricantes y adjunte documentos técnicos a su espacio privado. No publica automáticamente información en el catálogo común.

## Datos y archivos

- Los metadatos de fabricantes y documentos se guardan en `public.workspace_records` con los tipos `manufacturer` y `manufacturer_document`.
- El archivo original se guarda en el bucket privado `manufacturer-documents`.
- La ruta del objeto sigue el patrón `<user_id>/<organization_id>/<document_id>/<filename>`.
- Las políticas RLS de `workspace_records` y `storage.objects` exigen usuario autenticado, propietario y membresía activa.
- El bucket no es público. La aplicación descarga el objeto usando el JWT de la sesión.
- Se limita el tamaño por archivo a 50 MiB y se aceptan PDF, Office, CSV, imágenes, DWG, DXF y ZIP.
- Se calcula SHA-256 al adjuntar para identificar exactamente el contenido. Un hash no valida técnicamente el documento.

## Copia local y trabajo sin conexión

- IndexedDB conserva los metadatos sincronizados.
- Los archivos recién adjuntados y los descargados expresamente se conservan como Blob en IndexedDB.
- Sin conexión se pueden consultar los metadatos y descargar archivos que ya estén en la caché local.
- La carga de archivos requiere conexión.
- El backup JSON existente no incluye binarios; para una copia completa de los archivos se debe descargar cada original o preparar un paquete de exportación específico.

## Demostraciones y catálogo común

Las filas marcadas como demostración se excluyen de la interfaz del catálogo. No se eliminan de la base de datos. Los 12 registros de fabricantes no marcados como demo se conservan sin cambios y continúan con estado pendiente hasta que se documenten y revisen.

## Límites técnicos

La biblioteca conserva los archivos sin convertirlos ni extraer automáticamente capacidades. Ningún dato se considera verificado por el mero hecho de adjuntar un documento. La interpretación de tablas, modelos y capacidades requiere vincular la evidencia exacta y una revisión técnica competente.
