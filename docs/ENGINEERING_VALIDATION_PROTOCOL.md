# Protocolo de validación de motores de ingeniería

**Estado:** protocolo propuesto para desarrollo y liberación; no acredita que existan 50 casos validados ni ensayos disponibles.
**Origen:** requisitos de gobernanza de `motores-calculo-estanterias.md`, adaptados como controles de software.

## 1. Objetivo

Demostrar que cada versión de motor implementa su método dentro del alcance declarado, que los resultados son reproducibles y que los fallos o datos insuficientes no se convierten en aprobaciones.

## 2. Pirámide de evidencia

1. **Pruebas unitarias:** conversiones, unidades, esquemas, validación de entradas, ecuaciones y estados.
2. **Benchmarks analíticos:** soluciones cerradas independientes para casos simples y condiciones de contorno conocidas.
3. **Benchmarks publicados/autorizados:** casos de referencia cuya licencia y procedencia permitan su uso.
4. **Ensayos experimentales:** datos de laboratorio con protocolo, equipo, calibración, incertidumbre, muestra y configuración trazables.
5. **Comparación numérica independiente:** otro solver o modelo FEM, con malla, elementos, restricciones, convergencia y sensibilidad documentados.
6. **Validación de sistema:** pruebas de extremo a extremo desde expediente y fuentes hasta memoria/entregable.

Una comparación con FEA no constituye por sí sola validación experimental. Un benchmark no cubierto por la geometría, material o condiciones del modelo no puede usarse para justificar extrapolaciones.

## 3. Registro de cada caso

Cada caso debe registrar:

- ID único, motor y versión.
- Tipo de evidencia y fuente/licencia.
- Objetivo y fenómeno evaluado.
- Geometría, material, acciones, unidades y condiciones de contorno.
- Hipótesis y simplificaciones.
- Resultado de referencia y método con el que se obtuvo.
- Resultado del software y diferencia relativa/absoluta.
- Tolerancia justificada para ese resultado.
- Responsable de preparación, revisor y fecha.
- Estado: borrador, reproducible, revisado, aceptado o retirado.

Los valores de referencia no se deben generar con el mismo código que se está validando.

## 4. Suite de regresión

El documento fuente propone una batería de 50 casos y un umbral de desviación del 0,5% para reacciones y ratios. Se adoptan como objetivo de cobertura inicial, no como criterio universal.

- La suite crecerá hasta al menos 50 casos con cobertura documentada de fenómenos, límites y entradas.
- Cada resultado tendrá tolerancia propia según precisión de la referencia, sensibilidad, condicionamiento y propósito.
- El 0,5% podrá usarse donde la referencia sea suficientemente precisa y estable; no se aplicará ciegamente a magnitudes cercanas a cero, discontinuidades, resultados experimentales con incertidumbre superior o cambios de discretización.
- Se informarán error absoluto, relativo, unidades y tolerancia.
- Cambios fuera de tolerancia bloquean la liberación hasta análisis, corrección y aprobación explícita.
- Cambios de versión de datos, fuente, solver o parámetros también disparan regresión.

## 5. Ensayos y parámetros identificados

Los parámetros que dependan de ensayos —por ejemplo, curvas momento-rotación, rigidez de bastidor, propiedades efectivas o resistencia de componentes— requieren evidencia de ensayo trazable y representativa de la familia, geometría, espesor, material, perforación, unión y condiciones de apoyo utilizadas.

El registro debe conservar método de ensayo, laboratorio, fecha, probetas, lotes, resultados, incertidumbre, curvas originales y restricciones de extrapolación. No se asignará el estado `verificado` a un parámetro solo por aparecer en un catálogo o por coincidir con una simulación.

## 6. Pruebas mínimas transversales

- Conversión dimensional y coherencia de unidades.
- Equilibrio de fuerzas y momentos.
- Simetría y casos de carga asimétrica.
- Condiciones de contorno y mecanismos/rigideces nulas.
- Convergencia y singularidad del solver.
- Sensibilidad a malla/discretización cuando proceda.
- Imperfecciones y estabilidad cuando formen parte del método.
- Datos ausentes, fuera de dominio y entradas contradictorias.
- Determinismo: misma instantánea produce mismos resultados, salvo método probabilístico con semilla y distribución registradas.
- Integridad: hashes de entrada, evidencia, método, resultado e informe.

## 7. Estados de liberación

| Estado       | Significado                                                          | Uso permitido                                                                  |
| ------------ | -------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Prototipo    | Desarrollo exploratorio                                              | Solo equipo de desarrollo; no presentar como cálculo utilizable.               |
| Experimental | Algunos casos reproducibles, validación incompleta                   | Pruebas internas identificadas como experimentales.                            |
| Preliminar   | Alcance limitado, controles y advertencias explícitos                | Apoyo preliminar, sin declaración normativa ni capacidad global no comprobada. |
| Revisado     | Método, referencias y suite revisados por especialista independiente | Uso únicamente dentro del alcance y condiciones aprobadas.                     |
| Retirado     | Error, fuente obsoleta o alcance invalidado                          | No iniciar nuevas ejecuciones; preservar trazabilidad histórica.               |

## 8. Bloqueos automáticos

Bloquear el resultado o la liberación cuando:

- falten entradas críticas o condiciones de contorno;
- una propiedad requerida carezca de fuente, alcance o estado admisible;
- exista contradicción documental abierta;
- el solver no converja o presente mecanismo/singularidad no resuelta;
- falle un benchmark obligatorio o una regresión fuera de tolerancia;
- cambie el método sin nueva versión y revisión;
- no exista autorización/licencia para el requisito normativo o dataset empleado.

## 9. Relación con informes y placas de carga

Una memoria o placa debe derivarse de la misma instantánea congelada que fue revisada: geometría, acciones, configuración, componentes, fuentes, revisión normativa, versión de motor y resultados. Toda modificación posterior invalida la aprobación previa y exige nueva revisión.

EN 15635 se mantiene como referencia documental/operativa a confirmar en el registro normativo; no se debe afirmar que un cálculo estructural produce automáticamente una placa válida. La placa debe identificar instalación, alcance, configuración, capacidades verificadas, restricciones y responsable de emisión, según el proceso aplicable.

## 10. Criterio de aceptación de una versión

La liberación requiere evidencia archivada, suite verde, informe de diferencias, revisión técnica firmada/registrada, alcance de uso y plan de reversión. Un CI verde demuestra controles de software, no validez de ingeniería.
