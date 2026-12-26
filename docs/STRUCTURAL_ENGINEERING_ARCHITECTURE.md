# Arquitectura de ingeniería estructural — VerificaRacks Pro

**Estado:** arquitectura objetivo y especificación de diseño. No describe motores ya implementados ni valida sus métodos.
**Base documental:** `motores-calculo-estanterias.md`, aportado para este proyecto el 26-12-2026.
**Ámbito:** siete familias de sistemas de almacenaje. Este documento es independiente de GSA y no incorpora documentación corporativa ajena al proyecto.

## 1. Objetivo y reglas de diseño

Construir motores especializados que produzcan resultados reproducibles, trazables y revisables. La arquitectura separa:

1. **Dominio y contratos:** unidades, materiales, geometría, acciones, combinaciones, secciones, conexiones, estabilidad y evidencia.
2. **Solvers:** análisis matricial, estabilidad, análisis dinámico/modal o elementos finitos según el alcance aprobado de cada familia.
3. **Motores de familia:** ensamblan el modelo y ejecutan verificaciones específicas; no reutilizan automáticamente límites ni coeficientes de otra familia.
4. **Gobernanza:** requisitos normativos licenciados, hipótesis, datos ensayados, benchmarks, regresión y aprobación de versiones.
5. **Entregables:** memoria, resultados, placas y expediente vinculados a una instantánea inmutable de entradas, fuentes y versión del motor.

La primera entrega de arquitectura no introduce nuevas ecuaciones de resistencia ni declara conformidad normativa.

## 2. Contrato común de cálculo

Cada motor debe implementar un contrato versionado equivalente a:

- `engineId`, `engineVersion`, `methodRevision` y estado de habilitación.
- `inputSchemaVersion`, entradas validadas y unidades explícitas.
- Referencias a expediente, configuración, fabricante, componentes y evidencias utilizadas.
- Hipótesis, condiciones de contorno, combinaciones y criterios de aceptación.
- Resultados numéricos con unidades, comprobaciones, ratios, advertencias y datos ausentes.
- Estado por comprobación: `pass_preliminary`, `fail_preliminary`, `not_evaluable`, `not_applicable`; nunca convertir falta de datos en aprobación.
- Trazabilidad de autor, fecha, entorno, hash de entradas, hash de salida y revisión técnica.
- Clasificación de salida: informativa, preliminar, revisada o aprobada para el uso expresamente definido. La aprobación requiere un flujo humano autorizado.

Los cálculos deben ser funciones puras o servicios deterministas separados de UI, persistencia, red y autenticación. No usar datos de fabricante si su estado, alcance, revisión o derechos no permiten ese uso.

## 3. Núcleo común

Áreas lógicas previstas:

| Área           | Responsabilidad                                                                         |
| -------------- | --------------------------------------------------------------------------------------- |
| `units`        | Unidades SI, conversiones explícitas y comprobación dimensional.                        |
| `materials`    | Material, norma de producto, lote/origen, propiedades y evidencia.                      |
| `geometry`     | Nodos, barras, placas, excentricidades, sistemas de coordenadas y tolerancias.          |
| `actions`      | Acciones permanentes, variables, accidentales, dinámicas y climáticas.                  |
| `combinations` | Combinaciones por situación de proyecto y marco normativo aplicable.                    |
| `sections`     | Propiedades brutas/efectivas, clasificación y límites de aplicabilidad.                 |
| `connections`  | Curvas fuerza-desplazamiento o momento-rotación, rigideces y resistencias documentadas. |
| `stability`    | Imperfecciones, pandeo, modos propios y efectos de segundo orden.                       |
| `solver`       | Ensamblaje, restricciones, solución, convergencia y diagnóstico numérico.               |
| `validation`   | Benchmarks, tolerancias, regresión y comparación independiente.                         |
| `evidence`     | Procedencia, licencias, ensayos, revisión, hash y ámbito de aplicación.                 |

No se implementará un solver 3D genérico solo por anticipación. Cada capacidad numérica se incorpora cuando exista especificación matemática, test de referencia y revisión.

## 4. Motores por familia

### 4.1 APR — paletización convencional

**Especificación objetivo del documento fuente:** análisis espacial, flexibilidad de conexiones, rigidez a cortante de bastidor, imperfecciones, segundo orden, estabilidad y propiedades efectivas de perfiles perforados; referencias a EN 15512, Eurocódigos y ensayos de componentes.

**Estado real auditado de la línea base:** el módulo `src/lib/apr-engine.ts` v0.2.0 calcula comprobaciones preliminares aisladas de larguero (flexión, cortante y flecha) y una comparación de reacción con resistencia de conexión si existe evidencia verificada. Montantes/bastidor y placa base/anclajes/losa quedan explícitamente como `no_evaluable`. No implementa análisis matricial 3D, P-Delta/P-delta, `alpha_cr`, rigidez de marco `S`, curva momento-rotación `K0`, anchuras eficaces, pandeo global ni una capacidad global. `globalCapacity` es siempre `null` y el estado general es incompleto/no evaluable.

**Evolución:** mantener el cálculo aislado actual identificado como preliminar; diseñar por separado el modelo estructural global, contratos de ensayos, solver y verificaciones. No renombrar ni presentar la versión actual como motor EN 15512 validado.

### 4.2 Compactación — Drive-In, Shuttle y bases móviles

Modelar por separado Drive-In/Drive-Through, Shuttle y bases móviles cuando sus acciones y condiciones de contorno difieran. La especificación fuente requiere análisis espacial, asimetrías de carga, excentricidades de carriles y consolas, estabilidad global y acciones de aceleración/frenado. Registrar FEM 10.2.07, 10.2.19 y 10.2.18 como referencias pendientes de confirmación/licencia y alcance. No activar verificaciones hasta disponer de geometría, uniones, acciones y datos ensayados aplicables.

### 4.3 Cantiléver

La especificación fuente plantea barras 3D, torsión/alabeo, brazos en voladizo, cargas excéntricas, conexión brazo-columna, base y pandeo lateral-torsional. El modelo Vlasov de 7 grados de libertad por nodo es una capacidad objetivo, no una implementación existente. Requiere formulación, elementos, condiciones de contorno y benchmarks propios antes de codificarse. Referencias FEM 10.2.09 y UNI 11598 pendientes de comprobación documental.

### 4.4 Dinámica — Pallet Live y Push-Back

Separar el equilibrio estático de la simulación transitoria y del impacto en retenedores. La fórmula aproximada de impacto y el rango de amplificación que aparecen en el documento aportado son hipótesis propuestas, no valores universales ni fórmulas aprobadas. Exigir modelo de masa, velocidad, fricción, pendiente, rigidez/recorrido del tope, disipación y escenarios de acumulación, con validación experimental o fuente autorizada. No aplicar un `gamma_dyn` fijo sin justificación.

### 4.5 Picking / Longspan / Shelving

Distinguir sistemas low-rise de estructuras elevadas y bandejas de los bastidores. La rigidez de paneles como diafragma, las cargas de operación y las inestabilidades local/distorsional requieren ensayos o modelos verificados para la configuración exacta. Las partes y anexos FEM 10.2.06 citados en el documento se mantienen como referencias por verificar; no extrapolar rigideces ensayadas a geometrías no cubiertas.

### 4.6 Entreplantas / Multitier

Modelar emparrillados, placas/suelos, uniones, apoyos, cargas concentradas y vibración. Separar requisitos estructurales de los de acceso, barandillas y uso. La expresión simplificada de frecuencia y el umbral de 5 Hz del documento fuente son hipótesis de partida a revisar para cada tipología y criterio de confort; no deben codificarse como límite general. Referencias EN 1993, FEM 10.2.21 y EN ISO 14122-3 pendientes de análisis de aplicabilidad/licencia.

### 4.7 Automatizadas / AS/RS / High-Bay

Objetivo de análisis espacial de alta exigencia: acciones de transelevadores, tolerancias funcionales, viento, nieve y sismo, efectos geométricos y análisis modal/espectral cuando proceda. El uso de Monte Carlo es complementario para sensibilidad/incertidumbre y no sustituye imperfecciones normativas ni combinaciones de acciones. Los valores de tolerancia, flecha, velocidad de viento, altura, masa participativa y espectro citados en el documento no se tratarán como reglas universales. Requiere modelo específico, datos del fabricante de equipos, parámetros del emplazamiento y revisión especializada.

## 5. Estructura de código objetivo

La estructura se introducirá gradualmente, conservando el stack TypeScript actual:

```text
src/engineering/
  core/
    units/
    materials/
    geometry/
    actions/
    combinations/
    sections/
    connections/
    stability/
    solver/
    validation/
    evidence/
  engines/
    apr/
    compaction/
    cantilever/
    dynamic/
    picking/
    mezzanine/
    automated/
  benchmarks/
    analytical/
    experimental/
    numerical/
  reporting/
    calculation-reports/
    load-plates/
    technical-records/
```

La ruta es objetivo: no crear directorios vacíos ni duplicar `src/lib/apr-engine.ts` hasta que exista una migración incremental con pruebas de equivalencia.

## 6. Registro normativo y parámetros configurables

Los identificadores normativos se gestionan en el registro regulatorio del proyecto. Antes de codificar un requisito se confirma edición, modificaciones, ámbito, cláusula, licencia, anexo nacional y aplicabilidad al proyecto.

No fijar globalmente coeficientes parciales, límites de flecha/desplome, imperfecciones, rigideces ni amplificaciones dinámicas a partir de este documento. Deben derivarse de fuente primaria autorizada, situación de proyecto, jurisdicción, especificación de fabricante o criterio aprobado, y quedar trazados.

## 7. Discrepancias documentales que bloquean la codificación\n\nEl documento técnico aportado cita EN 15512:2020+A1:2022, mientras que el registro normativo del repositorio identifica UNE-EN 15512:2021+A1:2024 como edición consultada en AENOR. No se debe elegir una edición por inferencia: hay que confirmar catálogo oficial, adopción nacional, modificaciones, licencia y edición aplicable al proyecto. Hasta resolver la discrepancia, ninguna fórmula, límite o coeficiente atribuido a EN 15512 se considera requisito implementable.\n\nEl documento fuente también enumera valores concretos de flecha, desplome, factores parciales, aceleración, tolerancias y cargas. Se conservan como propuestas de especificación pendientes de verificación, no como requisitos normativos confirmados.\n\n## 8. Puertas de habilitación

Un motor solo puede avanzar de prototipo a uso controlado cuando dispone de:

1. Método matemático y alcance explícitos.
2. Esquemas de entrada/unidades y validación de condiciones de contorno.
3. Fuente normativa/licencia y matriz requisito-implementación.
4. Datos experimentales cuando el método dependa de propiedades ensayadas.
5. Benchmarks analíticos independientes y regresión.
6. Revisión de resultados y límites por profesional competente.
7. Memoria reproducible, versionado, registro de cambios y rollback.

La salida de una ejecución no es una placa de carga ni un certificado por defecto. Los entregables deben proceder de una revisión aprobada y de una instalación/proyecto identificados.
