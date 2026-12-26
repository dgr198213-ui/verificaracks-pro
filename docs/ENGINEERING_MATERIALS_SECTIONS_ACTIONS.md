# Contratos de materiales, secciones y acciones

**Estado:** contratos de entrada de ingeniería; no son un motor de cálculo ni una interpretación normativa.
**Dependencia:** núcleo de unidades y contrato de evidencia de fabricante.

## 1. Cantidades dimensionales

`quantitySchemaFor` valida que una magnitud use una unidad de la dimensión declarada. Las variantes positiva y no negativa permiten definir restricciones según el parámetro. Las conversiones siguen centralizadas en el módulo de unidades.

## 2. Materiales

El contrato de material registra designación, grado, tipo, referencia y edición de norma de producto, módulos elásticos, coeficiente de Poisson, densidad, resistencias y rango de espesor.

Reglas:

- Los módulos y resistencias usan unidades de tensión.
- Densidad, longitud y demás magnitudes se validan por dimensión.
- El rango de espesor debe ser creciente.
- La resistencia última no puede ser inferior al límite elástico declarado.
- Para uso en cálculo se exige estado verificado, E, G, fy, fuente de evidencia, revisor y fecha.
- `canUseMaterialAtThickness` impide extrapolar fuera del intervalo documentado.

No se asignan valores por defecto a S235, S355 ni a ningún otro grado.

## 3. Secciones

El contrato almacena propiedades geométricas brutas y, cuando se exige, propiedades eficaces por separado. Incluye familia de forma, dimensiones, área, inercias, módulos resistentes, áreas a cortante, constante torsional, perforaciones y referencias de evidencia.

Una sección perforada requiere patrón, paso, dimensiones de hueco y fuente. Si el método requiere propiedades eficaces, estas deben tener método, evidencia y revisión propia. No se derivan automáticamente propiedades eficaces desde las brutas.

## 4. Acciones y combinaciones

Los componentes de acción son discriminados por efecto:

- Fuerza puntual.
- Carga lineal.
- Presión superficial.
- Momento.
- Aceleración.
- Desplazamiento impuesto.

Cada efecto acepta exclusivamente una magnitud de su dimensión física. Los casos se clasifican por naturaleza (almacenamiento, manipulación, impacto, viento, nieve, sismo, montaje, accidental u otras).

Las combinaciones ULS/SLS requieren factores explícitos, referencia de base, situación de proyecto y evidencia. El núcleo no contiene coeficientes parciales ni factores de combinación normativos predeterminados. Los coeficientes de los tests son ficticios y solo sirven para verificar el contrato.

## 5. Límites

- Estos contratos no calculan resistencias ni estabilidad.
- La validación dimensional no valida el modelo físico.
- Los estados verificados requieren revisión y evidencia trazable.
- La aplicabilidad de un material o sección debe comprobarse frente al proyecto, configuración, espesor y temperatura.
- Los factores de combinación deben proceder de la base normativa y criterios del proyecto que correspondan; no se infieren del tipo de sistema.

Siguiente paso: conectar estos contratos con el expediente de fabricante y los datos de proyecto, manteniendo el control de procedencia y derechos antes de alimentar cualquier motor.

## 6. Control de calidad del esquema

La aceptación de un registro solo acredita que sus campos y dimensiones cumplen el contrato. No acredita la resistencia real del material o sección, ni la corrección de las acciones, combinaciones o interpretación normativa. La revisión de ingeniería y los benchmarks siguen siendo obligatorios antes de conectar estos datos a un motor.
