# Autenticación y espacio de trabajo local

## Sesiones e identidad

- El cliente de navegador usa `@supabase/ssr` con cookies para conservar la sesión entre
  navegador y servidor.
- Las funciones de servidor crean un cliente Supabase nuevo por petición mediante
  `createServerClient`.
- `requireSupabaseAuth` valida los claims con `auth.getClaims()`; no confía en identificadores
  enviados por el navegador.
- La ruta raíz comprueba la identidad mediante `getCurrentUser` y redirige a `/cuenta` si la
  sesión falta o no es válida.
- La aplicación ya no utiliza `SITE_PASSWORD` como barrera de acceso. La autorización de datos se
  realiza en servidor y en RLS.

## Datos compartidos y privados

- El catálogo técnico compartido es de solo lectura para cuentas normales.
- Solo son visibles filas demostrativas o registros publicados expresamente mediante
  `is_public = true`.
- Las operaciones de escritura del catálogo están desactivadas hasta disponer de roles y flujo de
  publicación administrativa.
- Los cálculos APR se guardan como un único `workspace_records` con `owner_id`,
  `organization_id` y `record_type = 'apr_calculation'`.
- El motor usa el cliente del usuario autenticado; no usa `service_role` para guardar o consultar
  cálculos.
- La lectura de un cálculo comprueba el propietario y queda protegida adicionalmente por RLS.

## Copia local y portabilidad

- Tras guardar un cálculo en Supabase, el navegador conserva una copia del mismo registro en
  IndexedDB, vinculada al UUID de usuario y organización.
- El estado local se marca como sincronizado únicamente después de confirmar el guardado remoto.
- La cuenta permite exportar e importar copias JSON versionadas; la protección de la copia usa
  contraseña y cifrado autenticado.
- La sincronización offline general y la resolución de conflictos siguen siendo trabajo pendiente.

## Configuración de Supabase

Configurar en el entorno de servidor:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`

Configurar para el cliente Vite:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

En Supabase Auth, configurar los dominios permitidos y las URLs de redirección de correo para cada
entorno (local, preview, staging y producción). No activar usuarios externos hasta probar registro,
confirmación de correo, inicio/cierre de sesión, recuperación de contraseña y expiración/renovación
de sesión.

## Límites actuales

- El flujo APR admite una sola membresía activa por usuario. Si hay varias, solicita elegir
  organización; el selector aún no está implementado.
- Las invitaciones y la consulta de organizaciones compartidas están desactivadas en esta primera
  versión.
- El catálogo no tiene panel administrativo ni publicación de datos reales.
- No se ha desplegado esta rama ni se ha probado un registro real con proveedor de correo.
- No fusionar hasta probar autenticación de extremo a extremo en un entorno de staging y revisar el
  flujo de recuperación de sesión.
