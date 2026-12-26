# Almacenamiento local y copias JSON

Estado: base técnica e interfaz inicial en rama de revisión. No desplegada.

## Objetivo

Cada cuenta dispone de una base IndexedDB separada por UUID de usuario en cada navegador/dispositivo. La aplicación puede trabajar sin conexión y mantener una cola de operaciones pendientes. Supabase ofrece identidad y una copia sincronizable, sin convertir Internet en requisito para consultar el trabajo local.

## Componentes

- IndexedDB: registros locales y cola de sincronización, particionados por usuario y organizados por organización. La partición es lógica dentro del perfil del navegador; no cifra el contenido local ni protege frente a otra persona con acceso al mismo perfil/dispositivo.
- Supabase Auth: identidad individual. El UUID autenticado identifica la partición local.
- workspace_records: copia remota privada, protegida por RLS; cada fila pertenece a un usuario y a una organización.
- JSON: exportación/importación versionada, con SHA-256 y comprobación del propietario.
- Cifrado opcional del archivo: AES-256-GCM con clave derivada mediante PBKDF2-SHA-256. La contraseña no se almacena; si se pierde, no puede recuperarse el archivo cifrado.

## Reglas de seguridad

1. No usar user_metadata como fuente de roles o permisos.
2. El cliente no puede cambiar owner_id para escribir como otro usuario.
3. RLS exige usuario propietario y membresía activa en la organización.
4. La importación rechaza copias de otra cuenta, versiones desconocidas, datos alterados o registros cuyo propietario no coincida; también omite IDs duplicados para no sobrescribir datos locales existentes.
5. La base local se separa por usuario; cerrar sesión no borra automáticamente los datos locales.
6. No incluir claves service_role en el navegador.
7. Los datos locales de IndexedDB no están cifrados en reposo en esta entrega; en dispositivos compartidos se debe usar un perfil de navegador/usuario del sistema operativo separado y cerrar sesión.
8. La cola de sincronización no se ejecuta hasta completar y probar el servicio de sincronización y la política de conflictos.

## Límites de esta entrega

- No se ha migrado el catálogo, las configuraciones ni los cálculos heredados a propiedad multiempresa.
- No se ha sustituido aún el gate de contraseña compartida ni migrado todas las funciones de servidor a Auth.
- No se ha desplegado la migración 0003 en Supabase.
- Se ha añadido una primera interfaz de cuenta en /cuenta para alta/inicio de sesión, creación/selección de organización, registros locales y exportación/importación JSON. La sincronización automática sigue pendiente.
- No se afirma que el aislamiento RLS esté verificado en una base desplegada.

## Secuencia pendiente

1. Probar migraciones 0000-0003 en una instancia local/staging limpia.
2. Implementar alta/login y creación de organización con primera membresía owner.
3. Migrar funciones de negocio a JWT validado y operaciones sujetas a RLS.
4. Conectar IndexedDB a la interfaz y añadir importación/exportación.
5. Implementar sincronización idempotente, conflictos y recuperación.
6. Ejecutar pruebas de dos usuarios y dos organizaciones antes de producción.
