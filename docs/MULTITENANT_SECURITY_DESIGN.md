# Diseño de seguridad multiempresa

Estado: propuesta técnica en rama de trabajo; no desplegada ni aplicada a ninguna base de datos.

## 1. Objetivo y límites

Convertir VerificaRacks Pro en un SaaS multiempresa donde cada organización tenga usuarios, roles y expedientes aislados. La separación debe imponerse en PostgreSQL mediante RLS y claves de propiedad, además de comprobarse en las funciones de servidor.

Esta rama no modifica `main`, no aplica migraciones remotas y no utiliza el proyecto Supabase que se identificó como ajeno al producto.

## 2. Evidencia del estado actual

La revisión de `main` confirma:

- `src/lib/gate.server.ts` usa una contraseña compartida (`SITE_PASSWORD`) y una sesión común; no representa una identidad individual.
- `src/lib/catalog.functions.ts` y `src/lib/calculations.functions.ts` autorizan mediante `requireUnlocked()`, no mediante identidad y membresía.
- `src/lib/catalog.server.ts` importa `supabaseAdmin` directamente y realiza lecturas y escrituras con privilegios que omiten RLS.
- `src/lib/calculations.functions.ts` usa también `supabaseAdmin`; la lectura de un cálculo se filtra por ID, sin comprobar organización propietaria.
- Existe middleware `requireSupabaseAuth` que valida claims y obtiene `userId`, y un attacher cliente que adjunta el token. La existencia de ese middleware no protege funciones que no lo declaran como middleware.
- Las once tablas originales no incluyen una clave de organización. La migración `0001` revoca acceso directo a roles públicos, pero no crea aislamiento entre empresas.
- El catálogo actual se consulta como un conjunto compartido y editable. No se debe convertir automáticamente todo el catálogo en propiedad de una empresa sin definir antes su procedencia y derechos.

## 3. Modelo de identidad y organización

### Tablas nuevas

- `organizations`: una fila por empresa/espacio de trabajo; UUID, nombre legal/comercial, estado y marcas temporales.
- `organization_members`: relación entre `organization_id` y `user_id` (UUID de Supabase Auth), rol, estado, invitación y marcas temporales. Restricción única por organización y usuario.
- Roles iniciales: `owner`, `admin`, `engineer`, `inspector`, `viewer`. Los permisos se expresan como capacidades explícitas; no confiar en un rol enviado por el cliente.

La identidad procede exclusivamente del JWT validado por Supabase Auth. La organización activa debe resolverse en servidor y verificarse contra una membresía activa. No aceptar `organization_id`, `user_id` ni rol como autoridad desde el payload del navegador.

## 4. Propiedad y clasificación de datos

No todas las tablas deben recibir el mismo tratamiento:

| Conjunto                                                                                                        | Tratamiento propuesto                                                                                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `system_families`                                                                                               | Catálogo de plataforma, lectura para usuarios autenticados; cambios solo por administración de plataforma.                                                                                                      |
| `manufacturers`, `manufacturer_systems`, `technical_documents`, `evidence_sources`, `components`, `load_tables` | Biblioteca técnica compartida y curada, separada de aportaciones privadas. Antes de habilitar edición por clientes, introducir un modelo explícito de contribuciones/elementos privados y revisión/publicación. |
| `configurations`                                                                                                | Propiedad obligatoria de una organización.                                                                                                                                                                      |
| `calculation_runs`                                                                                              | Hereda y conserva organización propietaria; la relación con configuración debe coincidir con la misma organización.                                                                                             |
| `calculation_checks`                                                                                            | Acceso derivado del cálculo y organización propietaria; impedir referencias cruzadas.                                                                                                                           |
| `audit_log`                                                                                                     | Registro por organización para acciones de negocio; eventos de plataforma separados.                                                                                                                            |
| `data_conflicts`                                                                                                | La visibilidad debe seguir la propiedad de las evidencias implicadas; no permitir conflictos que mezclen organizaciones salvo flujo explícito de curación de plataforma.                                        |

La primera migración no debe asignar propietarios ficticios a filas existentes. Si el entorno contiene datos previos, se requiere una estrategia de clasificación y backfill revisada antes de hacer obligatoria cualquier columna.

## 5. Autorización en servidor

1. Añadir `requireSupabaseAuth` a cada función de negocio que opere con datos privados.
2. Resolver organización activa y rol desde membresía en servidor.
3. Construir un cliente Supabase ligado al JWT del usuario para operaciones ordinarias; no utilizar `service_role` para solicitudes de usuario.
4. Si una tarea privilegiada requiere `service_role`, verificar explícitamente identidad, capacidad y organización antes de cada operación y mantenerla aislada en un módulo administrativo.
5. Cada consulta/actualización privada debe limitarse por `organization_id`; no basta con ocultar botones en la interfaz.
6. Las operaciones sobre una configuración deben comprobar que los cálculos y comprobaciones relacionados pertenecen a la misma organización.
7. Mantener el gate compartido solo durante una transición controlada; eliminarlo cuando autenticación individual esté implementada y probada.

## 6. RLS y restricciones de base de datos

- Habilitar RLS en todas las tablas privadas.
- Crear funciones SQL seguras para comprobar membresía activa y capacidades, con `search_path` fijo y sin confiar en parámetros del cliente.
- Políticas de lectura/escritura basadas en `auth.uid()` y membresía vigente.
- Restricciones compuestas o triggers para garantizar coherencia de `organization_id` entre padre e hijos.
- Revocar acceso a `anon`; no crear políticas universales `USING (true)` para datos privados.
- Mantener la biblioteca pública de plataforma separada y de solo lectura para clientes autenticados.

## 7. Pruebas obligatorias

Crear fixtures aislados para dos organizaciones (A y B) y usuarios de cada una. Verificar como mínimo:

- A no puede leer, actualizar ni borrar configuraciones de B, aunque conozca sus UUID.
- A no puede leer cálculos ni comprobaciones de B.
- A no puede asociar una comprobación a un cálculo de B.
- Un usuario sin membresía activa no puede operar en una organización.
- Un usuario `viewer` no puede ejecutar escrituras.
- Un usuario dado de baja pierde acceso en la siguiente petición.
- Los accesos anónimos quedan rechazados en todas las tablas privadas.
- Las funciones de servidor rechazan organización o rol manipulados en el payload.

Las pruebas deben ejecutarse contra un Supabase local o un proyecto de staging específico del producto. No se deben ejecutar contra un proyecto Supabase ajeno ni contra producción.

## 8. Secuencia de implementación

1. Mantener el proyecto Supabase propio identificado; preparar un entorno local/staging antes de aplicar DDL.
2. Añadir pruebas de autorización y contratos del modelo.
3. Implementar tablas de organización/membresía y helpers de autorización.
4. Añadir propiedad a expedientes y cálculos con backfill explícito, si existen datos.
5. Crear políticas RLS y restricciones de integridad.
6. Migrar funciones de servidor a cliente autenticado y eliminar el uso de `service_role` en rutas ordinarias.
7. Añadir invitaciones, selección de organización y gestión de miembros.
8. Ejecutar pruebas negativas, lint, typecheck, tests y build.
9. Preparar instrucciones de despliegue y rollback; solicitar aprobación antes de cualquier aplicación remota.

## 9. Criterios de aceptación

- No hay operaciones privadas disponibles solo por conocer un UUID.
- Toda función de negocio identifica usuario, organización y capacidad.
- RLS impide el acceso cruzado incluso si se omite una comprobación de interfaz.
- Los datos de catálogo globales no pueden ser modificados por clientes ordinarios.
- Las pruebas A/B demuestran aislamiento de lectura y escritura.
- No se ha aplicado ninguna migración a una base de datos no identificada.
- La CI pasa en el commit exacto propuesto para revisión.

## 10. Bloqueos actuales

- El proyecto Supabase propio de VerificaRacks Pro ya está creado y vacío (`kphiinecbdqsonchlowj`, región `eu-west-1`). La consulta de migraciones remotas devuelve cero migraciones.
- No hay todavía un entorno local/staging independiente. El proyecto recién creado no se ha usado como entorno de pruebas ni se le han aplicado migraciones.
- La política comercial de aportaciones privadas al catálogo (frente a biblioteca global curada) debe quedar definida antes de implementar edición multiempresa de fabricantes, componentes y documentos.

Hasta resolver estos bloqueos, se puede desarrollar y probar la capa de dominio y las pruebas con dobles, pero no afirmar que el aislamiento RLS está verificado ni aplicar cambios de base de datos.
