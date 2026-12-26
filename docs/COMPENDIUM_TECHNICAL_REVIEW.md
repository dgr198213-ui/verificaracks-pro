# Revisión crítica del compendio técnico aportado

**Documento revisado:** `COMPENDIO TÉCNICO Y TABLAS DE CARGAS SEGÚN FABRICANTES Y NORMATIVA ESTRUCTURAL EN SISTEMAS DE ALMACENAMIENTO Y MANIPULACIÓN.pdf`.
**Extensión observada:** 15 páginas.
**Fecha de revisión:** 26-12-2026.
**Estado:** revisión documental preliminar; no es dictamen jurídico, interpretación oficial de normas ni validación de ingeniería.
**Uso previsto:** identificar temas útiles para VerificaRacks Pro y bloquear la incorporación automática de afirmaciones no verificadas.

## 1. Conclusión ejecutiva

El compendio sirve como mapa temático inicial: relaciona manipulación manual, cálculo estructural, familias de fabricantes, tolerancias, placas de carga, inspección y clasificación de daños.

No debe tratarse como una fuente normativa primaria ni como un manual de cálculo validado. Combina referencias legales, normas, NTP, documentación de fabricantes, valores numéricos, ejemplos ilustrativos e inferencias causales. En varios pasajes atribuye directamente requisitos concretos a normas sin identificar apartado, edición, condición de aplicación o fuente verificable.

**Decisión para el producto:** conservarlo como documento de orientación y lista de asuntos a contrastar. No importar sus valores, ecuaciones, plazos, límites ni conclusiones legales como parámetros predeterminados de los motores.

## 2. Contenido temático identificado

- **Sección 1:** manipulación manual de cargas y fundamentos de cálculo estructural.
- **Sección 2:** referencias descriptivas a Record, Polypal, Mecalux y Litan, sus componentes y sistemas.
- **Sección 3:** clasificación operativa, tolerancias, placas base, anclajes y arriostramiento.
- **Sección 4:** placa de características, cargas por alveolo/módulo, señalización y unidades de carga.
- **Sección 5:** deformaciones, inspección, códigos de daño y niveles de riesgo.

Estos temas pueden convertirse en requisitos de producto, campos de datos o listas de verificación, pero cada requisito técnico necesita su fuente y alcance específicos.

## 3. Afirmaciones que quedan bloqueadas hasta verificación

### 3.1 Manipulación manual y límites de fuerza

El documento presenta límites de fuerza inicial y mantenida diferenciados por sexo y los relaciona con ISO/TR 12295 e INSST.

**Tratamiento:** no codificar esos cuatro valores como límites generales de seguridad. Antes hay que verificar la fuente primaria, el contexto de evaluación, la población, la postura, el tipo de tarea, la frecuencia, el método y la edición aplicable. La evaluación ergonómica de una tarea manual debe permanecer separada del cálculo resistente de la estantería.

### 3.2 Coeficientes, propiedades del acero y acciones en APR

El compendio enumera coeficientes parciales, valores por defecto de límite elástico, imperfecciones y una acción de posicionamiento manual que atribuye a UNE-EN 15512.

**Tratamiento:** no trasladar esos valores a constantes de código. Deben verificarse contra la edición exacta aplicable, anexos nacionales, situación de proyecto, material, producto y condiciones de uso. La propiedad del acero debe provenir de documentación trazable o de un procedimiento de caracterización admitido; no se asignará automáticamente por una etiqueta genérica de perfil.

### 3.3 Especificaciones de fabricante y garantías

El compendio describe procesos de fabricación, perfiles, conectores, clavijas y condiciones de garantía de varios fabricantes.

**Tratamiento:** las afirmaciones de fabricante solo se aceptan como datos atribuibles cuando se localiza el documento original, la revisión, el modelo y la configuración. Las condiciones de garantía son contractuales y no deben convertirse en reglas universales de ingeniería. No se asignará una resistencia a una conexión por la mera descripción de su geometría.

### 3.4 Tolerancias, anclajes y hormigón

El documento atribuye clases operativas, holguras, exenciones de anclaje, requisitos de contacto bajo placas base y una expresión de presión de apoyo al conjunto de referencias normativas citadas.

**Tratamiento:** bloquear todas las cifras y expresiones hasta verificar el texto autorizado, la edición, el ámbito, las condiciones geométricas y la interacción con la solera. No aplicar una exención de anclaje o una presión admisible de hormigón por una regla simplificada del compendio.

### 3.5 Placas de características y cargas ilustrativas

El documento incluye ejemplos de carga por unidad, carga por nivel y carga acumulada de módulo.

**Tratamiento:** tratarlos únicamente como ejemplos ilustrativos del documento. Nunca cargarlos como valores por defecto, capacidades típicas garantizadas ni referencias para dimensionar instalaciones. Una placa de carga debe derivarse de la configuración exacta y de una revisión aprobada.

### 3.6 Protección frente a impactos

El compendio atribuye alturas, energía de absorción y prolongaciones de bastidor a NTP 852.

**Tratamiento:** no codificar esos valores como obligación universal sin comprobar la NTP original, la edición, el tipo de protección, el ensayo y el alcance de aplicación. Registrar los protectores como componentes con declaración/ensayo propio.

### 3.7 Deformaciones e inspección

El documento incluye límites de flecha, porcentajes de deformación residual, reducciones de capacidad, periodicidad anual, códigos de daño y plazos de actuación naranja/rojo.

**Tratamiento:** no convertir automáticamente L/200, 20 %, 50 %, 30–40 %, 12 meses o el plazo de un mes en reglas universales. Deben verificarse por fuente, tipo de elemento, estado de carga, método de medición, norma vigente y procedimiento de inspección aplicable. Los códigos de daño pueden usarse como vocabulario de captura si se identifican como taxonomía del compendio y se revisa su correspondencia con los criterios adoptados por el producto.

## 4. Problemas de razonamiento o redacción detectados

- El texto afirma que una desviación angular se amplifica “exponencialmente”. La relación geométrica básica entre ángulo pequeño y desplazamiento lateral a una altura dada es aproximadamente lineal (Δ ≈ h·tan(θ)); el término exponencial no es correcto para esa descripción. La cifra concreta debe recalcularse con geometría y unidades explícitas.
- Se afirma que duplicar una longitud no arriostrada reduce una carga crítica de pandeo en un porcentaje fijo. En el modelo ideal de Euler, la carga crítica depende del cuadrado de la longitud efectiva, pero no se puede trasladar esa proporción directamente a una estantería real sin comprobar condiciones de apoyo, rigideces, imperfecciones y modo de fallo.
- Varias secciones pasan de una descripción técnica a conclusiones categóricas sobre negligencia, responsabilidad civil/penal, seguros o delito. Esas conclusiones requieren análisis jurídico y evidencia del caso; no son salidas admisibles de un motor de cálculo.
- La explicación causal de colapsos se presenta a veces como determinista sin describir geometría, acciones, condiciones de contorno ni evidencia experimental. No debe usarse como prueba de causalidad.

## 5. Registro de control para convertir una afirmación en requisito

Antes de implementar cualquier afirmación del compendio, crear un registro con:

1. Identificador único de requisito.
2. Texto técnico redactado de forma independiente y sin copiar cláusulas protegidas.
3. Fuente primaria exacta, edición, apartado y estado bibliográfico.
4. Ámbito: familia, componente, geometría, material, configuración y situación de proyecto.
5. Tipo: requisito normativo, recomendación, dato de fabricante, ejemplo, hipótesis o criterio interno.
6. Licencia y derechos que cubren consulta, extracción, tratamiento automatizado y uso en la aplicación.
7. Parámetro/unidad y método de obtención.
8. Evidencia: ensayo, memoria, benchmark o documento del fabricante.
9. Interpretación técnica, incertidumbre y limitaciones.
10. Responsable, revisor, fecha y decisión: aceptado, condicionado, rechazado o pendiente.

## 6. Reglas para la implementación

- No copiar al código tablas, ecuaciones o límites del compendio por el hecho de que estén redactados en él.
- Mantener separados los datos originales del fabricante, la interpretación técnica y los parámetros que consume el motor.
- Todo parámetro numérico debe tener unidad, fuente, configuración, revisión, estado y rango de aplicación.
- Los datos de catálogo se clasifican inicialmente como declarados/documentados, no como verificados.
- Los valores de ejemplo no se convierten en valores por defecto.
- Los bloqueos de cálculo deben activarse ante fuentes contradictorias, parámetros críticos ausentes o configuraciones fuera del alcance documentado.
- Una inspección, una verificación de diseño y una evaluación ergonómica son flujos distintos aunque compartan el expediente de instalación.

## 7. Decisión y acciones siguientes

**Decisión:** conservar el compendio como índice de temas y fuente secundaria de hipótesis. No utilizarlo como autoridad para declarar conformidad ni para habilitar cálculos.

Acciones:

1. Contrastar las afirmaciones de APR con la edición autorizada de UNE-EN 15512 y sus referencias de cálculo.
2. Contrastar los criterios de uso/inspección con las ediciones autorizadas de UNE-EN 15635, UNE 58013, UNE 58014 y UNE 58018, según su ámbito.
3. Contrastar tolerancias y holguras con UNE-EN 15620:2022, no con referencias antiguas sin comprobar sustitución.
4. Vincular cada dato de fabricante a su manual/catálogo original y configuración.
5. Convertir únicamente los requisitos aprobados en esquemas de entrada, parámetros y pruebas de software.

La autorización profesional de desarrollo comunicada por el usuario se registra como contexto de trabajo. Los derechos específicos de cada documento y los usos que puedan ofrecerse a terceros deben mantenerse como metadatos separados por fuente.
