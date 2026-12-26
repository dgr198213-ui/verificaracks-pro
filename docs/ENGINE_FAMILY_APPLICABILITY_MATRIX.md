# Matriz de aplicabilidad documental por familia de sistemas

**Estado:** matriz de trabajo documental. No es una matriz de conformidad normativa ni habilita cálculos.
**Fecha de corte:** 26-12-2026.
**Proyecto:** VerificaRacks Pro, independiente de cualquier empleador o tercero.
**Fuentes revisadas:** compendio técnico de 15 páginas aportado en esta conversación; inventario de `NORMATIVA.zip` (52 archivos); `biblioteca_documental_fase2B.zip` (27 entradas: 13 PDF, 13 vistas previas PNG y un manifiesto CSV).

## 1. Criterio de lectura

La matriz separa cuatro conceptos que no deben confundirse:

- **Presencia documental:** existe un archivo cuyo nombre, contenido extraído o manifiesto apunta a esa familia.
- **Cobertura técnica:** el documento parece tratar componentes, configuración, montaje, uso o capacidades de esa familia.
- **Evidencia de cálculo:** contiene datos y condiciones suficientemente trazables para reproducir una verificación. La mera presencia de una tabla de cargas no cumple este criterio.
- **Habilitación del motor:** exige método definido, datos aplicables, licencia/alcance, benchmarks independientes, pruebas y revisión técnica. Ninguna familia queda habilitada por esta matriz.

Estados usados: **documentación identificada**, **cobertura parcial**, **brecha importante**, **pendiente de inspección de contenido** y **no localizado en los paquetes revisados**. La última expresión no significa que el documento no exista en otras carpetas del usuario.

## 2. Matriz por familia

### 2.1 APR — paletización convencional

**Documentación identificada**

- UNE-EN 15512:2021+A1:2024, identificada en el ZIP normativo.
- UNE-EN 15629:2009 y UNE-EN 15635:2010, identificadas en el ZIP normativo.
- Catálogos o documentación de paletización convencional de ATOX y Record en la biblioteca fase 2B.
- Manual de seguridad APR de Mecalux, catálogo APR de Mecalux, catálogo de paletización de Esnova y memoria de producto Record en el ZIP normativo.
- Manuales técnicos denominados convencional SP 80-115, SP-55 y manual técnico general de racks en el ZIP normativo.
- Tablas de carga de bastidores fechadas en febrero de 2016, en el ZIP normativo.

**Cobertura:** amplia para identificación de componentes, configuraciones de fabricante, uso y seguridad; parcial para propiedades resistentes y cálculo estructural reproducible.

**Brechas para el motor**

- Identificación inequívoca de fabricante, familia, perfil, espesor, acero, perforación, conector, base y configuración.
- Curvas o rigideces de uniones y bastidores respaldadas por ensayos representativos.
- Propiedades eficaces de perfiles perforados y condiciones de aplicación.
- Modelo global, imperfecciones, estabilidad, segundo orden, bases y anclajes.
- Benchmarks independientes para largueros, montantes, bastidores y sistema global.

**Prioridad:** primera familia para continuar, pero manteniendo APR 0.2.0 como cálculo preliminar aislado de larguero hasta completar el modelo global y su validación.

### 2.2 Compactación — Drive-In / Drive-Through / Shuttle / bases móviles

**Documentación identificada**

- Catálogos de paletización compacta ATOX y Record en la biblioteca fase 2B.
- Manuales técnicos COMPACTA CARGA PESADA y COMPACTA SP80-115 en el ZIP normativo.
- El catálogo Record 2026 y el catálogo general Kimer aparecen en los paquetes revisados.
- El compendio describe Drive-In/Drive-Through, Shuttle y bases móviles, pero esa descripción no sustituye especificaciones de fabricante ni un modelo validado.

**Cobertura:** parcial para sistemas compactos convencionales; insuficiente para tratar como una única mecánica Drive-In, Shuttle y bases móviles motorizadas.

**Brechas para el motor**

- Separar Drive-In, Drive-Through, Shuttle y móvil motorizado como subtipos con modelos y acciones propios.
- Geometría y tolerancias de carriles, ménsulas, topes, guías y apoyos.
- Acciones de inserción/extracción, aceleración, frenado, impactos y excentricidades.
- Rigideces, resistencias y datos de ensayo del fabricante para cada configuración.
- Estabilidad global y condiciones de apoyo/solera específicas.

**Prioridad:** después de consolidar el núcleo común y APR. No compartir automáticamente el modelo de APR.

### 2.3 Cantilever

**Documentación identificada**

- Catálogo de productos Cantilever de Record en la biblioteca fase 2B.
- Manual de montaje y operación SSI Schäfer MA55 para cantilever KRM/KRS en la biblioteca fase 2B.
- Manual Técnico CANTILEVER y anexo de tablas de carga Cantilever ligero en el ZIP normativo.

**Cobertura:** buena identificación documental de la familia y de productos; cobertura de cálculo pendiente de verificar documento por documento.

**Brechas para el motor**

- Secciones de columna y brazo con geometría, espesor, acero y propiedades trazables.
- Rigidez y resistencia de la conexión brazo-columna, placas base y anclajes.
- Torsión, alabeo, excentricidad de carga y estabilidad lateral-torsional.
- Casos de carga por brazo, nivel, cara simple/doble y distribución longitudinal.
- Ensayos o benchmarks específicos de brazos, columnas y conjunto.

**Prioridad:** segundo grupo de estudio, una vez que el núcleo de unidades, materiales, geometría y evidencia esté estabilizado. El modelo Vlasov de 7 grados de libertad sigue siendo una capacidad objetivo, no una implementación.

### 2.4 Dinámica — Pallet Live / Push-Back / gravedad

**Documentación identificada**

- Manual Técnico III DINÁMICAS (Selectaflo, Flowtrack, Push Back) en el ZIP normativo.
- Catálogos generales Record y Kimer en los paquetes revisados.
- El compendio menciona sistemas de acumulación dinámica, pero no aporta por sí solo un conjunto completo de parámetros de diseño y validación.

**Cobertura:** parcial y principalmente descriptiva. El manual identificado requiere extracción y revisión de contenido antes de asignar capacidades concretas.

**Brechas para el motor**

- Diferenciar rodillos, carriles de ruedas, carros Push-Back y variantes de Shuttle.
- Masas, velocidades, pendientes, fricción, resistencia a la rodadura y acumulación.
- Curvas de frenado, topes, amortiguación, recorridos y escenarios de impacto.
- Datos experimentales de ciclos y configuraciones representativas.
- Separar cálculo estático, dinámica transitoria y comprobación de retenedores.

**Prioridad:** no implementar un factor dinámico genérico. Primero construir el modelo de datos y el protocolo de ensayo.

### 2.5 Picking / Longspan / shelving

**Documentación identificada**

- Catálogo de carga manual de Record en la biblioteca fase 2B.
- Sistema de estantería SSI Schäfer R7000, con instrucciones de montaje, en la biblioteca fase 2B.
- Catálogo general Kimer y catálogo Record 2026.
- Manuales SP-55, SP1-SP2, IM-55 e IMPEC ESTILO en el ZIP normativo.

**Cobertura:** parcial para estantería ligera, media carga y componentes de almacenamiento manual. No se debe mezclar automáticamente shelving de baja altura con bastidores elevados.

**Brechas para el motor**

- Límites de aplicación por altura, luz, carga y configuración.
- Bandejas, paneles, diafragmas, uniones y arriostramiento.
- Perfiles perforados y modos de inestabilidad local/distorsional.
- Cargas de uso, concentradas y excéntricas.
- Ensayos de paneles y conexiones, o modelos verificados para la configuración exacta.

**Prioridad:** separar un submotor de shelving de baja/media altura de cualquier estructura elevada o multinivel.

### 2.6 Entreplantas / multinivel

**Documentación identificada**

- Catálogo de entreplanta de Record en la biblioteca fase 2B.
- Catálogos generales Record y Kimer.
- El compendio menciona pasillos elevados y soluciones multinivel, sin aportar un expediente estructural completo.

**Cobertura:** documental parcial. No se ha identificado todavía una memoria de cálculo completa que cubra el sistema de entreplanta de extremo a extremo.

**Brechas para el motor**

- Vigas principales/secundarias, pilares, uniones, placas base y anclajes.
- Forjado, tablero o chapa colaborante y sus condiciones de apoyo.
- Sobrecargas uniformes, cargas puntuales, cargas de ruedas y combinaciones.
- Vibraciones, flechas, estabilidad lateral y efectos de segundo orden.
- Escaleras, barandillas, rodapiés y accesos como subsistemas con verificaciones propias.
- Interacción con el edificio, protección contra incendios y condiciones de uso.

**Prioridad:** después de APR y cantilever; requiere un modelo estructural de edificación ligera, no una extensión del cálculo de largueros APR.

### 2.7 Automatizadas / AS-RS / high-bay / miniload

**Documentación identificada**

- El compendio y los catálogos generales mencionan transelevadores, almacenes autoportantes, Miniload, Shuttle automático y otros automatismos.
- No se ha identificado en los dos paquetes revisados un manual de cálculo estructural AS/RS completo ni una memoria de interacción estructura-máquina.
- El inventario del ZIP normativo no localizó por nombre UNE-EN 16681 ni FEM 9.831; esa ausencia se limita a ese ZIP.

**Cobertura:** brecha importante. La mención comercial de una tecnología no constituye evidencia de cálculo.

**Brechas para el motor**

- Acciones y combinaciones específicas de equipos móviles, ruedas, guiado, aceleración y frenado.
- Tolerancias geométricas y funcionales coordinadas entre estructura, máquina, carriles y solera.
- Viento, nieve, sismo y acciones de montaje cuando resulten aplicables.
- Análisis modal/dinámico y estabilidad global cuando lo exija el sistema.
- Datos del fabricante del transelevador y de la estructura autoportante.
- Referencias técnicas aplicables, ediciones, derechos y benchmarks autorizados.

**Prioridad:** última familia para implementación de cálculo. Empezar por requisitos de datos e interfaces estructura-máquina, no por un solver.

## 3. Sistemas transversales y subtipos que requieren clasificación propia

- **Móvil motorizado:** el manual IM-55 MOVIL aparece en el ZIP normativo. No debe asimilarse sin más a Drive-In ni a Shuttle.
- **Bobinas y cargas cilíndricas:** el compendio describe soportes específicos para bobinas. Se debe tratar como sistema/componentes especiales, con cuna, contacto y estabilidad propios; no como larguero APR estándar.
- **Estantería de carga manual:** distinguir shelving, longspan y sistemas de picking; los límites de altura/carga y la presencia de paneles cambian el modelo.
- **Protecciones, topes y accesorios:** registrar como componentes y acciones/condiciones de uso, sin asumir que una referencia de catálogo acredita resistencia.

## 4. Secuencia recomendada de ingeniería

1. **Cerrar el núcleo común:** unidades SI, cantidades físicas, geometría, materiales, acciones, combinaciones configurables, evidencias y estados de evaluación.
2. **Consolidar APR:** auditar los datos de larguero actuales, formalizar entradas y unidades, añadir benchmarks independientes y diseñar el modelo global por fases.
3. **Preparar cantilever:** inventariar perfiles, brazos, uniones y tablas con su alcance exacto.
4. **Preparar compactación y dinámica:** separar subtipos y construir escenarios de acción/ensayo.
5. **Desarrollar picking y entreplantas:** mantener modelos independientes.
6. **Automatizadas:** iniciar cuando existan datos de máquina, estructura, emplazamiento y referencias verificadas.

## 5. Reglas de publicación de datos de fabricante

Cada dato que se incorpore a la biblioteca deberá incluir, como mínimo:

- Fabricante, marca, familia, modelo y código de componente.
- Valor y unidad original; conversión SI separada y reproducible.
- Fuente, archivo, página/tabla, URL si procede, fecha de consulta y hash.
- Edición/revisión del documento y fecha de validez conocida.
- Configuración exacta, geometría, material, apoyos y condiciones de carga.
- Tipo de evidencia: catálogo, tabla declarada, memoria, ensayo, certificado o cálculo.
- Derechos y restricciones de uso.
- Estado: pendiente, documentado-no-validado, revisado, verificado, contradictorio o retirado.
- Revisor, fecha y motivo de cualquier cambio.

Una capacidad publicada por un fabricante solo se aplica a la configuración cubierta por ese documento. No se extrapola a otro perfil, fabricante, luz, conector, material o condición de apoyo.

## 6. Límites de esta matriz

- No se han leído exhaustivamente las 52 piezas del ZIP normativo ni todos los documentos de fabricante; se ha contrastado el inventario, el manifiesto y muestras de contenido.
- Las tablas de cargas no se han transcrito al repositorio.
- La presencia de una norma o manual no acredita que el requisito esté correctamente interpretado.
- La autorización profesional declarada por el usuario se toma como contexto para desarrollar herramientas de apoyo a su profesión. El alcance concreto de almacenamiento, tratamiento automatizado, redistribución o acceso de terceros se debe reflejar en los controles de derechos de cada fuente.
- Ningún motor queda aprobado, certificado ni habilitado para emitir capacidades o placas por el hecho de que esta matriz exista.

## 7. Siguiente entregable

El siguiente incremento técnico será un **modelo de datos de evidencia de fabricante y parámetros de componente**, seguido de primitivas de unidades y validación dimensional. Esto permite organizar los documentos ya disponibles sin convertir automáticamente sus valores en capacidades de cálculo.

## 8. Control de formato

El documento se ha normalizado con Prettier. La CI de la revisión debe confirmar los controles completos del repositorio.
