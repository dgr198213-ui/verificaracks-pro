# VerificaRacks Pro

Plataforma SaaS independiente para ingeniería de sistemas de almacenamiento industrial. El producto está orientado a ingenieros independientes y empresas que necesitan configurar instalaciones, gestionar expedientes técnicos, consultar información con procedencia, ejecutar verificaciones trazables y generar documentación controlada.

**Titularidad y operación:** proyecto independiente. No es una herramienta interna, iniciativa, producto ni activo de ninguna empresa empleadora o cliente. Cualquier relación comercial futura se formalizará mediante un acuerdo separado y no implica derechos sobre el producto, su código o sus activos.

## Estado de esta versión

Esta rama conserva la línea base migrada desde Lovable (commit `3e058bcf85ebff5fcc4feff67b42c4ba59aa1582`) y añade definición de producto y arquitectura SaaS. El código todavía contiene una implementación de acceso incompleta y riesgos de autorización; no debe considerarse listo para producción ni para tratar datos reales de múltiples organizaciones.

Las capacidades descritas en la documentación son objetivos de producto salvo que se indiquen expresamente como existentes y verificadas. No se declara validado el motor APR ni ningún cálculo para uso profesional.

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
npm run typecheck
npm run format:check
npm run build
```

## Configuración y seguridad

- No se incluye ningún archivo `.env` ni credenciales.
- Las variables de entorno y secretos solo deben configurarse en los entornos autorizados; nunca subirlos a Git ni exponer claves privilegiadas al cliente.
- Revisar y completar autenticación individual, autorización por organización, RLS y pruebas negativas de aislamiento antes de publicar o usar con datos reales.
- La migración `0001_lock_down_public_data_access.sql` está pendiente de revisión y aplicación. No ejecutarla hasta verificar el entorno destino y confirmar que las operaciones de datos pasan por rutas autorizadas.
- Los datos técnicos deben conservar fuente, revisión, página, condiciones de aplicación, derechos de uso y estado de verificación.
- Nunca inferir capacidades por analogía ni convertir datos pendientes en datos validados.
- No incorporar código, documentación, datos, precios, clientes, credenciales ni recursos de terceros sin autorización y derechos suficientes.

## Alcance del producto

SaaS para expedientes de ingeniería, catálogo técnico con procedencia, configuradores, motores de cálculo versionados por familia, verificación, diseño, documentación, firma mediante proveedores externos, inspecciones y trazabilidad.

Las familias sin motor específico y validado deben permanecer en modo documental. La plataforma asiste al profesional; no sustituye su revisión, atribuciones ni responsabilidad.

## Documentación principal

- [Definición de producto y arquitectura](docs/VERIFICARACKS_PRO_SAAS_PRODUCT.md)
- [Hoja de ruta del producto](docs/VERIFICARACKS_PRO_ROADMAP.md)
- [Gobierno del producto y derechos sobre datos](docs/PRODUCT_GOVERNANCE_AND_DATA_RIGHTS.md)
- [Registro normativo y regulatorio de España](docs/SPAIN_REGULATORY_AND_STANDARDS_REGISTER.md)

## Licencia y uso

No se concede por este README una licencia de reutilización, redistribución o explotación del código o de los materiales del repositorio. Los derechos y condiciones aplicables deberán quedar definidos mediante los avisos y acuerdos correspondientes.
