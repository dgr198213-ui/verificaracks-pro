# VerificaRacks Pro SaaS — definición de producto y arquitectura

**Estado:** propuesta de producto y arquitectura; no equivale a implementación ni a validación técnica/legal.  
**Mercado inicial:** ingenieros independientes y empresas (B2B y profesional individual).  
**Geografía de lanzamiento:** España.  
**Firma:** flujo integrado en la plataforma con soporte de proveedores/certificados externos.  
**Repositorio de referencia:** `dgr198213-ui/verificaracks-pro`.

## 1. Resumen ejecutivo

VerificaRacks Pro será una plataforma SaaS especializada en ingeniería de sistemas de almacenamiento industrial. Permitirá crear expedientes, configurar instalaciones, consultar información técnica con procedencia, ejecutar motores de cálculo específicos, revisar resultados, producir documentación y gestionar su firma y emisión.

No será una calculadora genérica ni un certificador automático. La plataforma proporciona herramientas, trazabilidad y controles; la revisión y firma técnica corresponden a profesionales competentes dentro de sus atribuciones y responsabilidades.

La captación de organizaciones piloto y primeros clientes se realizará de forma independiente, mediante acuerdos específicos. Cada organización conservará la titularidad y el control de sus documentos, datos, precios y conocimiento privado. Ningún contenido aportado por un cliente se incorporará a un catálogo compartido sin autorización expresa, derechos suficientes y un proceso de publicación y verificación separado.

## 2. Segmentos y propuesta de valor

### Ingeniero independiente
- Espacio de trabajo individual, proyectos propios y archivo técnico.
- Acceso a catálogo y motores habilitados.
- Pago por proyecto o plan profesional.
- Posibilidad de incorporar colaboradores puntuales y gestionar su propia firma.

### Empresa de ingeniería / instaladora
- Organización multiusuario, roles y equipos.
- Proyectos compartidos, revisión y aprobación interna.
- Plantillas, documentación corporativa y auditoría.
- Suscripción por organización y capacidad adicional por proyecto/uso.

### Propuesta de valor
- Reducir duplicación de introducción de datos y documentación.
- Hacer reproducibles los cálculos y visibles sus hipótesis.
- Mantener la relación entre componentes, fuentes, revisiones y resultados.
- Acelerar la preparación de entregables sin ocultar incertidumbres.
- Facilitar la colaboración y la gestión de firma/emisión.

## 3. Alcance funcional

### 3.1 Núcleo de plataforma
1. Identidad, inicio/cierre de sesión, recuperación y MFA.
2. Organizaciones, miembros, invitaciones, roles y permisos por proyecto.
3. Espacios de trabajo y expedientes.
4. Planes, suscripciones, cuotas, pagos y facturación.
5. Auditoría de acciones relevantes, notificaciones y administración.

### 3.2 Expediente de ingeniería
Cada expediente contendrá como mínimo:
- Identificador, código documental, cliente y emplazamiento.
- Organización propietaria y responsables.
- Familia de sistema, fabricante, modelo y componentes.
- Geometría, acciones, condiciones de uso e hipótesis.
- Fuentes, documentos, revisiones y estados de verificación.
- Ejecuciones de cálculo y comprobaciones.
- Incidencias, revisiones, aprobaciones y entregables.
- Solicitudes y evidencias de firma.
- Historial de versiones y eventos.

Estados orientativos: borrador, incompleto, configurado, calculado, con incidencias, pendiente de revisión, revisado, pendiente de firma, firmado, emitido, sustituido y archivado. Las transiciones se implementarán como reglas de dominio y permisos, no como etiquetas libres.

Una modificación que afecte a entradas, hipótesis, geometría, componentes, fuentes o motor genera una nueva revisión del expediente y deja obsoleta la aprobación anterior. Los documentos firmados no se sobrescriben.

### 3.3 Biblioteca técnica
Reutilizar y ampliar el catálogo actual:
- Fabricantes, familias, modelos/series y componentes.
- Geometría, materiales y propiedades mecánicas.
- Tablas de cargas declaradas.
- Documentos, fuentes, páginas, revisiones y derechos de uso.
- Evidencias y contradicciones entre fuentes.
- Historial de versiones y estado de verificación.

Estados de fiabilidad existentes: pendiente, en_revision, documentado_no_validado, verificado, contradictorio, estimado y rechazado. Solo `verificado` puede alimentar una comprobación que requiera datos verificados, y siempre dentro del alcance documentado. La verificación de una fuente no implica que cualquier aplicación del dato sea válida.

### 3.4 Familias y motores
Familias objetivo:
- Convencional / APR.
- Compactación.
- Cantilever.
- Dinámica.
- Picking.
- Entreplantas.
- Automatizadas.

Cada familia tendrá un adaptador y un método versionado independiente. No se transferirán fórmulas, coeficientes o límites de una familia a otra. Si no existe un motor revisado para una familia, se habilita el modo documental y se bloquea la declaración de verificación calculada.

Cada ejecución conservará instantánea de entradas, unidades, hipótesis, fuentes, versión de motor, resultados, comprobaciones, advertencias, usuario y fecha. Los resultados no se recalcularán silenciosamente al cambiar el catálogo o el motor.

### 3.5 Diseño y documentación
- Configuración geométrica y representación de planta/alzado.
- Despiece y cantidades con unidades y procedencia.
- Memoria técnica y anexos desde plantillas versionadas.
- PDF y formatos de intercambio según alcance.
- Cajetín con código, revisión, fecha, proyecto y autor.
- Huella/hash de los entregables y relación con la versión del expediente.

La representación gráfica no equivale a una comprobación estructural. Las cantidades derivadas se distinguirán de las revisadas manualmente.

### 3.6 Firma y emisión
La plataforma integrará el flujo de firma, pero no desarrollará una autoridad de certificación propia ni almacenará claves privadas de los profesionales.

Capacidades:
- Preparar el paquete documental y fijar su hash.
- Invitar a firmantes y recoger identidad, consentimiento y evidencias del proveedor.
- Integrarse con proveedores de firma y certificados externos mediante adaptadores.
- Aceptar certificados/firmas externas cuando el formato y la validación sean compatibles.
- Validar integridad, certificado, cadena, sello temporal y estado de validación.
- Conservar el documento firmado original, el informe de validación y la evidencia del proceso.
- Vincular la firma a una revisión concreta e impedir la modificación posterior del documento firmado.

La interfaz distinguirá firma electrónica simple, avanzada y cualificada según la evidencia realmente aportada. La firma de un documento no demuestra por sí sola competencia profesional, atribuciones, habilitación ni cumplimiento de requisitos de visado. Los requisitos aplicables en España y la elección de prestadores deberán revisarse con asesoría jurídica y proveedores cualificados antes del lanzamiento.

## 4. Arquitectura técnica objetivo

### 4.1 Principio de evolución
Mantener React, TypeScript, TanStack Start/Router, TanStack Query, Zod, Supabase/PostgreSQL y Vitest. Evolucionar el repositorio como monolito modular. No introducir microservicios hasta que carga, disponibilidad o independencia de despliegue lo justifiquen.

### 4.2 Capas
| Capa         | Responsabilidad                                   | Implementación objetivo               |
| ------------ | ------------------------------------------------- | ------------------------------------- |
| UI           | Panel, expedientes, editor, biblioteca y revisión | React + TanStack Router               |
| Aplicación   | Casos de uso, validación y autorización           | TanStack Start server functions + Zod |
| Identidad    | Sesión, MFA, recuperación                         | Supabase Auth                         |
| Multi-tenant | Organizaciones, membresías y permisos             | PostgreSQL + RLS                      |
| Dominio      | Proyectos, catálogo, revisiones y estados         | Módulos TypeScript                    |
| Ingeniería   | Adaptadores y motores puros/versionados           | TypeScript + Vitest                   |
| Archivos     | Originales, planos, informes y evidencias         | Supabase Storage privado              |
| Procesos     | PDF, tareas largas, notificaciones y firma        | Worker/cola asíncrona                 |
| Comercial    | Suscripciones, pagos y cuotas                     | Adaptador PSP y webhooks              |
| Operación    | Logs, métricas, alertas y auditoría               | Logging estructurado y monitorización |

### 4.3 Módulos de dominio
`identity`, `organizations`, `projects`, `catalog`, `engineering`, `calculation`, `verification`, `documents`, `signatures`, `billing`, `audit`, `notifications`.

Cada módulo expondrá servicios/casos de uso y esquemas de entrada/salida. La UI no accederá directamente a tablas sensibles ni decidirá permisos. Los motores de cálculo serán funciones puras sin dependencia de React, Supabase ni proveedor de firma.

### 4.4 Modelo multiempresa
Entidades principales propuestas:
- `profiles`: identidad de aplicación vinculada a Auth.
- `organizations`: espacio personal o empresa.
- `organization_members`: usuario, organización, rol y estado.
- `projects`: expediente con `organization_id` obligatorio.
- `project_members`: permisos específicos por expediente.
- `project_revisions`: instantáneas inmutables de entradas.
- `project_documents`: metadatos, hash, versión y ubicación privada.
- `calculation_runs`: ejecución, motor y versión, entradas y resultados.
- `reviews`: revisiones y decisiones.
- `signature_requests` / `signature_events`: proveedor, firmantes y estado.
- `plans`, `subscriptions`, `usage_ledger`, `payment_events`.
- `audit_events`: actor, organización, recurso, acción, fecha y correlación.

Las tablas compartidas del catálogo global se separarán lógicamente de los datos privados de cada organización. Una entidad global publicada deberá tener propietario/editorial, procedencia, derechos y estado de publicación; las aportaciones privadas no se compartirán por defecto.

### 4.5 Seguridad y aislamiento
- Sustituir el acceso actual por contraseña compartida (`SITE_PASSWORD`) por autenticación individual.
- Eliminar la dependencia del gate compartido para autorizar operaciones SaaS.
- Aplicar RLS por organización y permisos de proyecto, con pruebas negativas de acceso cruzado.
- No confiar en `organization_id` enviado por el cliente: derivar y verificar membresía en servidor.
- Las operaciones privilegiadas se limitarán a funciones administrativas explícitas, con autorización, validación y auditoría.
- No exponer `SUPABASE_SERVICE_ROLE_KEY`, secretos de firma ni claves de proveedor al cliente.
- Storage privado con rutas asociadas a tenant, políticas de acceso y enlaces temporales.
- MFA para roles privilegiados; sesiones seguras, límites de intentos y protección CSRF donde corresponda.
- Webhooks con firma/verificación, idempotencia y protección frente a repetición.
- Pruebas automatizadas de aislamiento entre dos organizaciones.
- Backups, restauración probada, retención y respuesta a incidentes.

**Bloqueo de producción:** el estado actual documenta un gate de contraseña compartida y funciones de servidor que usan el cliente Supabase con service role (bypass RLS). No habilitar usuarios externos ni datos reales multiempresa hasta sustituir ese modelo y demostrar aislamiento efectivo. La migración de bloqueo de acceso público indicada en README sigue pendiente de revisión/aplicación; no aplicarla sin verificar el entorno y las rutas de acceso.

### 4.6 Integridad y trazabilidad
- Revisiones inmutables para cálculos y documentos emitidos.
- Hash SHA-256 de archivos y entregables.
- Versionado semántico de motores y plantillas.
- Registro append-only de eventos relevantes, con acceso restringido.
- Idempotencia en pagos, firmas, exportaciones y webhooks.
- Copias de seguridad y pruebas de restauración.
- Retención y borrado conforme a obligaciones legales y contractuales.

## 5. Integraciones y límites entre productos

Las integraciones con herramientas de terceros se realizarán mediante API o exportaciones versionadas, permisos explícitos y contratos de datos documentados. El núcleo de ingeniería no asumirá funciones comerciales específicas de un cliente ni mezclará expedientes, tarifas o datos privados de organizaciones distintas.

### Servicios externos
- Firma: proveedores compatibles con niveles de firma requeridos en la UE.
- Pagos: proveedor de servicios de pago con soporte de suscripciones, pagos únicos y webhooks.
- Correo: invitaciones, avisos de revisión y firma.
- Almacenamiento y copias: servicios privados con residencia/región y contrato adecuados.
- Observabilidad: errores, latencia, consumo de procesos y costes por tenant.

Los proveedores concretos se seleccionarán tras comparar cumplimiento, costes, portabilidad, soporte en España y condiciones contractuales. No se acoplará el dominio a un único proveedor.

## 6. Modelo comercial

### 6.1 Estructura de oferta
| Plan         | Cliente                        | Forma de cobro                         | Alcance orientativo                                                 |
| ------------ | ------------------------------ | -------------------------------------- | ------------------------------------------------------------------- |
| Profesional  | Ingeniero independiente        | Suscripción individual                 | Usuario, biblioteca, proyectos y cuota mensual                      |
| Proyecto     | Profesional ocasional          | Pago por expediente                    | Acceso temporal a un proyecto y entregables                         |
| Empresa      | Equipos                        | Suscripción por organización / puestos | Miembros, roles, colaboración, auditoría y cuota de uso             |
| Empresa Plus | Organizaciones con más volumen | Contrato                               | Límites ampliados, soporte, integraciones y condiciones específicas |

Complementos facturables potenciales: proyectos adicionales, almacenamiento extra, paquetes de cálculo de alto consumo, firma de terceros, exportaciones avanzadas, API e integraciones.

No fijar precios hasta medir coste real de almacenamiento, cómputo, soporte, firma, pagos y adquisición de clientes.

### 6.2 Recomendación de monetización
Modelo híbrido:
- Suscripción para acceso, colaboración y herramientas.
- Pago por proyecto o créditos para profesionales esporádicos y consumos extraordinarios.
- Plan empresarial para multiusuario y control corporativo.

La facturación debe ser predecible. No cobrar por cada comprobación individual si incentiva a omitir verificaciones. Mostrar antes de ejecutar el coste/consumo estimado y mantener un libro de consumo auditable.

### 6.3 Controles comerciales
- Periodo de prueba o proyecto piloto con límites claros.
- Límites de proyectos activos, miembros, almacenamiento y procesos.
- Estado de pago separado del estado técnico del proyecto.
- No borrar ni bloquear el acceso a documentos firmados por una deuda sin un procedimiento de continuidad/descarga definido contractualmente.
- Facturas, impuestos, IVA y obligaciones de facturación españolas resueltos con proveedor y asesoría antes de cobrar.
- Condiciones de servicio, privacidad, DPA, encargados, subencargados, retención y política de exportación.

## 7. Hoja de ruta de implementación

Las fases se liberarán por criterios de aceptación, no solo por fechas.

### Fase 0 — auditoría y línea base
- Resolver CI, lint, typecheck, test y build.
- Inventariar rutas, tablas, funciones, políticas RLS y migraciones.
- Confirmar entornos Supabase y secretos sin imprimirlos ni copiarlos.
- Documentar el gate actual y todos los accesos con service role.
- No aplicar migraciones remotas sin revisión del entorno y autorización.

**Salida:** mapa de arquitectura real, riesgos y pipeline verde reproducible.

### Fase 1 — identidad y multi-tenancy
- Supabase Auth, perfiles, organizaciones y membresías.
- Roles iniciales: owner, admin, engineer, reviewer, viewer.
- RLS para todas las tablas tenant-owned.
- Storage privado por organización.
- Sustituir el gate compartido.
- Pruebas de aislamiento y autorización en cada server function.

**Salida:** dos organizaciones de prueba sin posibilidad de lectura/escritura cruzada.

### Fase 2 — expediente técnico
- Proyectos, miembros, estados y revisiones.
- Relacionar configuraciones y cálculos existentes con un proyecto.
- Historial de cambios y documentos.
- Permisos por expediente y auditoría.

**Salida:** un ingeniero puede crear, compartir y mantener un expediente completo.

### Fase 3 — ingeniería reproducible
- Separar motores puros de acceso a datos.
- Mantener APR como primer adaptador sujeto a validación técnica.
- Contrato común de motor, versión, entradas, unidades, checks y advertencias.
- Tests de regresión y casos de referencia revisados.
- Bloqueo de cálculo para familias sin motor habilitado.

**Salida:** ejecución reproducible y trazable, sin afirmar validez normativa no demostrada.

### Fase 4 — documentos y diseño
- Generación de memoria y anexos desde plantillas versionadas.
- Planos planta/alzado y despiece.
- Códigos documentales, revisión, hash y referencias.
- Interfaces de exportación documentadas para herramientas externas, sin acoplar el dominio a un producto comercial concreto.

**Salida:** paquete técnico coherente con la revisión del proyecto.

### Fase 5 — firma y emisión
- Modelo de firmantes, solicitudes y eventos.
- Adaptador para proveedor de firma.
- Validación de firmas/certificados y conservación de evidencias.
- Firma de una revisión congelada y emisión inmutable.
- Revisión jurídica y pruebas de extremo a extremo.

**Salida:** expediente firmado con evidencia de integridad y validación.

### Fase 6 — monetización y beta española
- Catálogo de planes, suscripciones y cuotas.
- Checkout y webhooks idempotentes.
- Portal de facturación y gestión de plan.
- Términos, privacidad, IVA y soporte.
- Grupo inicial de profesionales y empresas participantes, seleccionados mediante acuerdos independientes y condiciones homogéneas.

**Salida:** beta privada con métricas de uso, costes y soporte.

### Fase 7 — expansión
- Motores adicionales tras validación independiente por familia.
- Inspecciones, mediciones, integraciones y API.
- Mejoras de escalabilidad y separación de workers si las métricas lo justifican.

## 8. Criterios de salida a producción

No lanzar el SaaS con datos reales hasta cumplir todo lo siguiente:
1. CI completo y repetible: formato, lint, tipos, tests y build.
2. Autenticación individual, recuperación y MFA para administradores.
3. RLS y pruebas de aislamiento multiempresa en todas las rutas de datos.
4. Revisión de seguridad de server functions, service role, Storage y secretos.
5. Backups y restauración probada.
6. Registro de auditoría y trazabilidad de cambios.
7. Reproducibilidad de cálculos y revisión técnica documentada.
8. Firma validada por proveedor y revisión jurídica.
9. Pagos, IVA, privacidad y contratos revisados.
10. Prueba piloto, plan de soporte y respuesta a incidentes.

## 9. Estado del repositorio y decisiones pendientes

La inspección de la línea base muestra:
- React/TypeScript, TanStack Start/Router, TanStack Query, Zod, Supabase y Vitest ya presentes.
- Catálogo y vocabulario de verificación técnica existentes.
- Configurador APR y persistencia de ejecuciones existentes.
- Gate de acceso mediante contraseña compartida y cookie de sesión.
- Server functions que acceden a un cliente Supabase service role, que evita RLS.
- README advierte que el proyecto no está listo para producción.
- README indica que la migración `0001_lock_down_public_data_access.sql` está pendiente.
- El catálogo actual está diseñado para un entorno interno, no para aislamiento SaaS.

Decisiones que se deberán cerrar antes de implementar cada fase:
- Entornos Supabase de desarrollo, staging y producción y estrategia de migración.
- Proveedor de firma y niveles requeridos por tipo de documento.
- Proveedor de pagos y facturación.
- Política de residencia, retención, exportación y borrado de datos.
- Alcance de uso/publicación de documentación y datos de fabricantes.
- Primera familia de cálculo que se someterá a validación formal.

## 10. Fuera de alcance de esta definición

Este documento no implementa autenticación multiempresa, motores, firma, pagos ni emisión legal de proyectos. Tampoco declara que el motor APR actual esté validado para uso profesional. Es una especificación de producto y una secuencia de implementación para orientar cambios incrementales y revisables en el repositorio existente.
