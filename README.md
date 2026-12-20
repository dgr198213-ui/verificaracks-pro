# VerificaRacks Pro

Herramienta interna de GSA para centralizar fabricantes, sistemas de almacenamiento, componentes, documentación técnica y datos de capacidad, con trazabilidad de fuentes y resultados.

## Estado de esta versión

Esta es la línea base de migración del proyecto Lovable, commit `3e058bcf85ebff5fcc4feff67b42c4ba59aa1582`. Se conserva el estado exacto del código para auditarlo y continuar su desarrollo desde GitHub. La versión de origen quedó con una incidencia de compilación pendiente y una implementación de acceso incompleta; no debe considerarse lista para producción.

## Desarrollo

Requisitos: Node.js compatible con Vite 8 (Node 20.19+ o 22.12+ recomendado).

```bash
npm install
npm run dev
```

Comprobaciones:

```bash
npm test
npm run lint
npm run build
```

## Configuración y seguridad

- No se incluye ningún archivo `.env` ni credenciales.
- Configurar las variables `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET` y `SITE_PASSWORD` únicamente en los secretos del entorno de ejecución autorizado.
- `SESSION_SECRET` debe ser aleatorio y de alta entropía (mínimo 32 bytes); `SITE_PASSWORD` es la contraseña compartida de oficina. No reutilizar la misma cadena para ambos valores.
- En desarrollo local, guardar los valores en `.env` (nunca subirlo a Git).
- Revisar y completar el control de acceso antes de publicar o usar con datos reales.
- Se ha añadido `0001_lock_down_public_data_access.sql` para retirar el acceso directo de `anon` y `authenticated` a las tablas públicas. La migración está **pendiente de aplicación**; no ejecutarla hasta revisar el entorno destino y confirmar que las operaciones de datos pasan por funciones de servidor.
- Los datos técnicos deben conservar fuente, revisión, página, condiciones de aplicación y estado de verificación.
- Nunca inferir capacidades por analogía ni convertir datos pendientes en datos validados.

## Alcance funcional

Aplicación de uso interno: catálogo de fabricantes y sistemas, biblioteca documental, configurador APR inicial, comparador y trazabilidad. Las familias sin motor específico deben permanecer en modo documental hasta disponer de método y datos validados.
