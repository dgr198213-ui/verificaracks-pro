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
- Configurar las variables de entorno únicamente en el entorno de ejecución autorizado.
- Revisar y completar el control de acceso antes de publicar o usar con datos reales.
- No ejecutar migraciones contra bases de datos reales hasta inspeccionar su estado y aprobar expresamente el plan.
- Los datos técnicos deben conservar fuente, revisión, página, condiciones de aplicación y estado de verificación.
- Nunca inferir capacidades por analogía ni convertir datos pendientes en datos validados.

## Alcance funcional

Aplicación de uso interno: catálogo de fabricantes y sistemas, biblioteca documental, configurador APR inicial, comparador y trazabilidad. Las familias sin motor específico deben permanecer en modo documental hasta disponer de método y datos validados.
