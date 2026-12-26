# Gobierno del producto, propiedad intelectual y derechos sobre datos

**Estado:** política operativa propuesta para el desarrollo y la explotación de VerificaRacks Pro. No sustituye contratos, asesoramiento jurídico ni revisión de licencias.

## 1. Principio de independencia

VerificaRacks Pro es un producto independiente. Su código, marca, repositorios, cuentas, infraestructura, documentación propia, hojas de ruta y activos comerciales deben mantenerse bajo control de su titular y separados de los activos de empleadores, clientes, proveedores y colaboradores.

La relación laboral o comercial con una organización no concede por sí misma derechos sobre el producto ni autoriza a incorporar sus recursos. Cualquier colaboración, licencia, desarrollo por encargo, integración o prestación de servicios deberá formalizarse por escrito, con alcance, titularidad, licencias, confidencialidad y derechos de explotación definidos.

## 2. Separación de activos

Mantener separados, como mínimo:

- Repositorios, organizaciones Git, cuentas cloud, dominios y credenciales.
- Facturación, API keys, presupuestos y costes de infraestructura.
- Código fuente, diseños, documentación y hojas de ruta.
- Datos de clientes, expedientes, proyectos, tarifas y contactos.
- Catálogos, documentación de fabricantes y evidencias técnicas.
- Entornos de desarrollo, pruebas, staging y producción.

No copiar ni reutilizar material de un tercero por el mero hecho de tener acceso a él. Ante duda sobre titularidad o autorización, detener la incorporación y solicitar aclaración documentada.

## 3. Clasificación de información y derechos

| Categoría                            | Ejemplos                                                                   | Uso permitido por defecto                                   | Publicación en catálogo común                               |
| ------------------------------------ | -------------------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------------- |
| Creación propia                      | Código original, textos, esquemas y modelos propios                        | Según titularidad y licencia del producto                   | Solo tras revisión de titularidad y calidad                 |
| Información pública                  | Datos publicados legítimamente en web o registros                          | Según términos, derechos y límites de la fuente             | No automática; revisar licencia, atribución y restricciones |
| Material licenciado                  | Manuales, planos, tablas y datasets bajo licencia                          | Solo dentro del alcance de la licencia                      | Solo si la licencia autoriza redistribución/publicación     |
| Aportación de cliente                | Planos, informes, mediciones, cálculos, precios y expedientes              | Para prestar el servicio contratado y según instrucciones   | Prohibida por defecto                                       |
| Información confidencial/restringida | Secretos comerciales, credenciales, datos personales y documentos bajo NDA | Solo con base jurídica, autorización y controles aplicables | Prohibida salvo autorización expresa y compatible           |
| Datos derivados                      | Extracciones, normalizaciones, índices, embeddings, resúmenes y resultados | Depende de derechos de origen, contrato y finalidad         | No se presume que sean libres por estar transformados       |

La transformación de un documento no elimina automáticamente derechos de autor, confidencialidad, secreto empresarial ni restricciones contractuales.

## 4. Datos y aislamiento por organización

- Todo expediente privado pertenece a una organización y tiene un ámbito de acceso explícito.
- Los datos de clientes no se utilizan para entrenar, mejorar o evaluar modelos compartidos salvo autorización válida y específica.
- No se agregan documentos, planos, tablas ni resultados privados a catálogos globales por defecto.
- Los datos agregados o anonimizados solo se consideran publicables tras evaluar riesgo de reidentificación, contrato y derechos.
- Las exportaciones deben respetar permisos, retención y derechos de terceros.
- La eliminación de una cuenta debe contemplar obligaciones legales, conservación de evidencias y derechos de los interesados.

## 5. Documentación técnica y fabricantes

Cada recurso documental debe registrar, cuando esté disponible:

- Titular/editor y fabricante.
- URL o referencia de origen y fecha de consulta.
- Identificador, título, edición/revisión y fecha del documento.
- Página o sección de la que procede el dato.
- Condiciones de aplicación y ámbito técnico.
- Licencia, términos de uso, atribución y restricciones de reproducción.
- Estado de revisión técnica y persona responsable.
- Huella del archivo original cuando sea legal y técnicamente apropiado.

No extraer ni republicar tablas, planos, manuales o contenidos protegidos si no existe permiso suficiente. Una página accesible públicamente no equivale a una licencia de reutilización.

Las normas técnicas protegidas se tratarán conforme a sus licencias. No cargar documentos completos en sistemas de IA ni extraer su contenido para implementar reglas salvo que la licencia o autorización lo permita expresamente.

## 6. Código, dependencias y contribuciones

- Registrar licencia y procedencia de dependencias de terceros.
- Revisar licencias copyleft, comerciales, restricciones de uso y obligaciones de atribución antes de incorporar paquetes o código.
- No copiar código de repositorios externos sin revisar licencia y compatibilidad.
- Exigir que las contribuciones de colaboradores incluyan una declaración de titularidad o licencia suficiente.
- Mantener avisos de copyright y licencias de terceros.
- No incluir secretos, datos reales ni documentos de clientes en commits, issues, logs o fixtures.
- Utilizar datos sintéticos o expresamente autorizados en pruebas.

## 7. Uso de IA y proveedores

Antes de enviar información a un proveedor de IA, OCR, almacenamiento, firma o analítica:

1. Clasificar la información y confirmar que su uso está permitido.
2. Revisar términos, retención, entrenamiento, región, subencargados y controles de seguridad.
3. Aplicar minimización, seudonimización o anonimización cuando sea viable.
4. No enviar secretos, credenciales ni datos de clientes sin base contractual y controles adecuados.
5. Conservar registro de proveedor, finalidad, versión/configuración y autorizaciones relevantes.

La IA puede ayudar a localizar, clasificar o contrastar información, pero no puede elevar por sí sola un dato a estado verificado ni aprobar un cálculo de ingeniería.

## 8. Proceso de incorporación de un recurso

1. Registrar el recurso y su origen.
2. Identificar titular, licencia, restricciones y finalidad prevista.
3. Clasificarlo según la tabla de este documento.
4. Revisar confidencialidad, datos personales y derechos de terceros.
5. Aprobar el uso concreto y registrar responsable/fecha.
6. Aplicar controles de acceso, retención y publicación.
7. Revalidar si cambian la licencia, el contrato o las condiciones de uso.

Si no se puede acreditar el derecho de uso, el recurso no se incorpora al producto ni a su catálogo compartido.

## 9. Incidentes y retirada

Ante una reclamación, sospecha de uso no autorizado, filtración o conflicto de titularidad:

- Suspender la publicación o uso controvertido.
- Preservar evidencia y registrar el incidente.
- Restringir acceso mientras se investiga.
- Identificar sistemas, clientes y derivados afectados.
- Solicitar asesoramiento cuando proceda.
- Retirar, sustituir o corregir el material si corresponde.
- Notificar a las partes afectadas cuando exista obligación legal o contractual.
- Documentar causa, resolución y medidas preventivas.

## 10. Revisión y aprobación

Esta política debe revisarse antes del lanzamiento comercial y cuando cambien los contratos, proveedores, licencias o categorías de datos. Los contratos con clientes y proveedores prevalecen en su ámbito cuando establezcan obligaciones específicas compatibles con la ley.

**Regla de cierre:** sin titularidad o permiso acreditable, no incorporar; sin derechos de publicación, no compartir; sin procedencia y revisión, no presentar como dato técnico verificado.
