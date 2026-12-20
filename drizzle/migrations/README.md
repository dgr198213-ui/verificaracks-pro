# Migraciones de VerificaRacks

Ninguna de estas migraciones está aplicada en la base de datos remota. `AGENTS.md` exige revisar el estado
remoto y documentar el impacto antes de ejecutar cualquiera.

| Migración                                    | Qué hace                                                                                                                               |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `0000_create_verificaracks_core.sql`         | Crea las tablas y los datos iniciales. **Crea políticas de acceso abiertas a `anon`.**                                                 |
| `0001_lock_down_public_data_access.sql`      | Elimina esas políticas y deja el acceso solo a `service_role`.                                                                         |
| `0002_document_provenance_and_conflicts.sql` | Hash SHA-256 y estado documental, restricciones de estados, tablas de cálculo y auditoría de solo adición, y tabla de contradicciones. |

## Cómo aplicarlas

1. Hacerlo primero en un proyecto de Supabase de **staging**, nunca directamente en producción.
2. Aplicar `0000`, `0001` y `0002` **en una sola sesión y en este orden**. Entre `0000` y `0001` el proyecto
   queda con acceso anónimo abierto; no debe haber datos reales ni haberse expuesto la URL en ese intervalo.
3. Antes de aplicar, comprobar que el remoto está vacío:

   ```sql
   SELECT tablename FROM pg_tables WHERE schemaname = 'public';
   ```

4. Después de aplicar, comprobar que `anon` y `authenticated` no tienen acceso a nada:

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

5. Hacer una copia de seguridad antes de cualquier cambio posterior.

## Ojo con 0002

- `calculation_runs`, `calculation_checks` y `audit_log` pasan a ser de solo adición: ninguna fila se puede
  modificar ni borrar, ni siquiera con `service_role`. Si algún día hace falta corregir un dato, se añade una fila nueva.
- Un documento solo puede estar `verificado` si tiene hash SHA-256.
