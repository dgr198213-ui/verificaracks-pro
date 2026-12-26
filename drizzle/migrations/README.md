# Migraciones de VerificaRacks

## Estado del proyecto remoto

El proyecto `verificaracks-pro-production` (`kphiinecbdqsonchlowj`) tiene aplicadas y registradas las migraciones `0000` a `0006`. La base se creó vacía y no contiene cuentas ni expedientes reales. Las pruebas de aislamiento A/B se ejecutaron en transacciones con `ROLLBACK`.

## Historial de migraciones

| Archivo                                      | Función                                                                                                                            |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `0000_create_verificaracks_core.sql`         | Crea las tablas de catálogo, cálculo y auditoría, con datos iniciales de demostración. Cierra el acceso público antes de terminar. |
| `0001_lock_down_public_data_access.sql`      | Repite el cierre de privilegios y elimina las políticas históricas del catálogo.                                                   |
| `0002_document_provenance_and_conflicts.sql` | Añade procedencia documental, hash SHA-256, restricciones de estados, auditoría append-only y contradicciones.                     |
| `0003_user_workspaces_and_memberships.sql`   | Crea organizaciones, membresías iniciales, perfiles y registros remotos privados por usuario con RLS.                              |
| `0004_rls_policy_performance.sql`            | Optimiza la evaluación de claims JWT en políticas RLS e indexa el creador de organización.                                         |
| `0005_authenticated_catalog_readonly.sql`    | Concede lectura autenticada solo de filas demostrativas o publicadas; bloquea la escritura del catálogo desde clientes.            |
| `0006_personal_manufacturer_storage.sql`     | Crea el bucket privado de documentos de fabricantes y políticas Storage por propietario y membresía activa.                        |

## Procedimiento para otros entornos

1. Crear un proyecto de staging separado. No reutilizar el proyecto Supabase ajeno identificado en la auditoría.
2. Aplicar `0000`, `0001`, `0002`, `0003`, `0004` y `0005`, en ese orden.
3. La migración `0000` elimina sus políticas históricas y revoca el acceso de `anon` y `authenticated` antes de terminar; `0001` repite el cierre como defensa en profundidad.
4. Aplicar `0005` para permitir lectura autenticada del catálogo compartido. Las filas reales permanecen privadas hasta que administración las publique con `is_public = true`.
5. Las tablas `configurations`, `calculation_runs`, `calculation_checks`, `data_conflicts` y `audit_log` siguen cerradas a clientes. Los nuevos cálculos se guardan en `workspace_records` bajo RLS.
6. Tras aplicar, comprobar privilegios, RLS y políticas. No basta con comprobar que las tablas existen.
7. Ejecutar pruebas negativas con dos usuarios y dos organizaciones antes de conectar la aplicación.
8. Hacer una copia de seguridad antes de cualquier cambio posterior.

## Verificación aplicada en el proyecto nuevo

- RLS está habilitado en las 16 tablas del esquema `public`.
- `anon` no tiene privilegios de tabla en `public`.
- `authenticated` tiene privilegios de propietario sobre las cuatro tablas nuevas: `organizations`, `organization_members`, `user_profiles` y `workspace_records`, y solo `SELECT` sobre siete tablas del catálogo técnico.
- Las cinco tablas de cálculos heredados, conflictos y auditoría quedan sin políticas y sin privilegios para clientes. En ellas, RLS deniega el acceso por defecto; no es una apertura accidental.
- Las filas de catálogo solo se muestran si son demostrativas o tienen `is_public = true`; las escrituras de catálogo siguen reservadas a administración.
- Las políticas de workspace exigen identidad autenticada, propietario y membresía activa.
- El bucket privado `manufacturer-documents` exige propietario y membresía activa en las políticas de Storage; no es accesible mediante URL pública.
- En esta primera versión, solo el creador puede consultar los metadatos de su organización. Las invitaciones y la consulta de organizaciones compartidas quedan desactivadas hasta implementar y probar autorización sin recursión RLS.
- Las pruebas A/B verificaron que el usuario B no puede leer, insertar, actualizar ni borrar registros del usuario A. Las pruebas terminaron con `ROLLBACK`, sin datos de prueba persistentes.
- El Security Advisor no muestra hallazgos críticos. Los cinco avisos informativos de RLS sin política corresponden a las tablas heredadas de cálculo, conflictos y auditoría deliberadamente cerradas.

## Ojo con 0002

- `calculation_runs`, `calculation_checks` y `audit_log` pasan a ser append-only: ninguna fila se puede modificar ni borrar, ni siquiera con `service_role`. Si hace falta corregir un dato, se añade un registro nuevo.
- Un documento solo puede estar `verificado` si tiene hash SHA-256.

## Biblioteca personal

La migración `0006_personal_manufacturer_storage.sql` crea el bucket privado `manufacturer-documents`. Los metadatos de fabricantes y documentos se guardan en `workspace_records` con los tipos `manufacturer` y `manufacturer_document`, respetando sus políticas RLS existentes. Los archivos siguen la ruta `<user_id>/<organization_id>/<document_id>/<filename>`; las políticas de Storage exigen propietario y membresía activa. El bucket no es público y limita cada objeto a 50 MiB.

La interfaz excluye los registros `is_demo = true` sin eliminarlos de la base. Los registros de fabricante no demo permanecen intactos y no se marcan como verificados por defecto.
