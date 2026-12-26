# Migraciones de VerificaRacks

Ninguna de estas migraciones está aplicada en la base de datos remota. `AGENTS.md` exige revisar el estado
remoto y documentar el impacto antes de ejecutar cualquiera.

| Migración                                    | Qué hace                                                                                                                               |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `0000_create_verificaracks_core.sql`         | Crea las tablas y los datos iniciales. **Crea políticas de acceso abiertas a `anon`.**                                                 |
| `0001_lock_down_public_data_access.sql`      | Elimina esas políticas y deja el acceso solo a `service_role`.                                                                         |
| `0002_document_provenance_and_conflicts.sql` | Hash SHA-256 y estado documental, restricciones de estados, tablas de cálculo y auditoría de solo adición, y tabla de contradicciones. |
| `0003_user_workspaces_and_memberships.sql`   | Organizaciones, membresías iniciales, perfiles y almacenamiento remoto privado por usuario con RLS.                                    |
| `0004_rls_policy_performance.sql`            | Optimiza evaluación de claims en políticas RLS e indexa la clave de creador de organización.                                             |

## Cómo aplicarlas

1. Hacerlo primero en un proyecto de Supabase de **staging**, nunca directamente en producción.
2. Aplicar `0000`, `0001`, `0002` y `0003` **en este orden**. La migración `0000` ahora elimina sus políticas históricas y revoca el acceso de `anon` y `authenticated` antes de terminar; `0001` repite el cierre como defensa en profundidad.
3. Antes de aplicar, comprobar que el remoto está vacío:

   ```sql
   SELECT tablename FROM pg_tables WHERE schemaname = 'public';
   ```

4. Aplicar `0003` solo después de comprobar el resultado de `0000`-`0002`. La migración 0003 concede a `authenticated` únicamente permisos sobre sus tablas nuevas y añade políticas RLS por propietario y membresía. En esta primera versión, solo el creador puede consultar los metadatos de su organización; las invitaciones y la consulta de organizaciones compartidas quedan desactivadas hasta implementar y probar helpers de autorización sin recursión RLS. La migración `0004` ajusta las políticas para evitar reevaluaciones por fila de los claims JWT.
5. Después de aplicar, comprobar los privilegios y políticas de cada tabla:

   ```sql
   SELECT tablename,
          has_table_privilege('anon', format('public.%I', tablename), 'SELECT')          AS anon_select,
          has_table_privilege('anon', format('public.%I', tablename), 'INSERT')          AS anon_insert,
          has_table_privilege('authenticated', format('public.%I', tablename), 'SELECT') AS auth_select
   FROM pg_tables
   WHERE schemaname = 'public';
   -- Todas las columnas deben salir en false.

   SELECT tablename, policyname FROM pg_policies WHERE schemaname = 'public';
   -- Debe devolver 0 filas.
   ```

6. Hacer una copia de seguridad antes de cualquier cambio posterior.

## Ojo con 0002

- `calculation_runs`, `calculation_checks` y `audit_log` pasan a ser de solo adición: ninguna fila se puede
  modificar ni borrar, ni siquiera con `service_role`. Si algún día hace falta corregir un dato, se añade una fila nueva.
- Un documento solo puede estar `verificado` si tiene hash SHA-256.
