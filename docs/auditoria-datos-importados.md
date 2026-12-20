# Auditoría de los datos aportados (19/12/2026)

Material revisado: `esquema-db-estanterias.sql` (SQL 1), `schema_estanterias_industriales.sql` (SQL 2),
`diccionario_bd_estanterias.xlsx`, `plantilla_importacion_fabricantes.xlsx`, `motor_calculo_estanterias.xlsx`
y el artículo «Cómo calcular la estructura del racks selectivo» (25/05/2016).

**Conclusión.** Ninguno de los valores numéricos de componentes ni de tolerancias indica fuente (documento, página,
revisión o informe de ensayo). Además se contradicen entre sí. Por la regla 1 de `AGENTS.md` **no se han cargado
como datos verificados ni como capacidades**. El artículo se ha usado únicamente para describir el alcance de las
comprobaciones.

## 1. Contradicciones entre fuentes

### Tolerancia de verticalidad por clase (EN 15620)

| Clase | SQL 1 (long. / transv.) | SQL 2 (long. / transv.) | Diccionario | Motor (xlsx)       |
| ----- | ----------------------- | ----------------------- | ----------- | ------------------ |
| 100   | H/1000 (junto a la 200) | 0,0020 (≈ H/500)        | H/500       | —                  |
| 200   | H/1000 (junto a la 100) | 0,0020 / 0,0025         | H/500       | —                  |
| 300A  | H/500 · H/500           | 0,0025 / 0,0028         | H/400       | «Clase 300»: H/500 |
| 300B  | H/750 · H/500           | 0,0028 / 0,0030         | H/350       | «Clase 300»: H/500 |
| 400   | H/350 · H/350           | 0,0028 / 0,0028         | H/350       | H/350              |

Solo la clase 400 coincide. En las clases 100 y 200 la diferencia es de un factor 2. Estos datos deben pasar a
`contradictorio` hasta contrastarlos con la norma.

### Propiedades de largueros Mecalux 110x50x1,5 y 80x50x1,5

| Dato                           | SQL 1               | Plantilla de importación |
| ------------------------------ | ------------------- | ------------------------ |
| 110×50: inercia Ib / módulo Wb | 95,4 cm⁴ / 17,3 cm³ | 125,4 cm⁴ / 22,8 cm³     |
| 110×50: MRd / VRd              | 6,14 kN·m / 32,0 kN | 7,35 kN·m / 25,0 kN      |
| 80×50: inercia Ib / módulo Wb  | 42,8 cm⁴ / 10,7 cm³ | 48,5 cm⁴ / 12,1 cm³      |
| 80×50: MRd / VRd               | 3,80 kN·m / 24,5 kN | 3,90 kN·m / 18,5 kN      |

### Holguras

SQL 2 fija una holgura por clase (75 mm laterales; 100 a 150 mm verticales). La hoja del motor las da por altura de
almacenamiento (≤ 6 m, 6-9 m, > 9 m). Son estructuras incompatibles.

### Ediciones de la norma

El artículo cita EN 15512:2009; SQL 2 cita UNE-EN 15512:2020; la cabecera de SQL 1 cita 2020/2021.

## 2. Errores técnicos detectados

| #   | Fichero                  | Problema                                                                                  | Efecto                                           |
| --- | ------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------ |
| E1  | SQL 1                    | La columna se define como `num_gavras` pero el `INSERT` usa `num_garras`                  | El script falla                                  |
| E2  | SQL 1                    | El conector `CON_STOW_CONICO` une un larguero Stow con un puntal de AR Racking            | Combinación entre fabricantes sin base física    |
| E3  | SQL 2                    | Cabecera «PostgreSQL 12+ / MySQL 8.0+», pero usa `SERIAL` y `ON CONFLICT`                 | Solo funciona en PostgreSQL                      |
| E4  | SQL 2                    | `resultado_global` solo admite `CUMPLE` / `NO CUMPLE`                                     | Contradice la regla de INCOMPLETO / NO EVALUABLE |
| E5  | SQL 2                    | Valores por defecto inventados: φ0 = 0,0033, ag = 0,04, fck = 25, curva «b», Fep = 5,0 kN | Un dato ausente se convierte en un dato aparente |
| E6  | SQL 2 y diccionario      | Cita «NCSR-02» como norma sísmica                                                         | Probablemente sea NCSE-02. Verificar             |
| E7  | Plantilla de importación | No tiene columnas de documento, página, revisión ni informe de ensayo                     | No cumple los requisitos de evidencia de la app  |

## 3. `motor_calculo_estanterias.xlsx`: por qué no se ha portado

Con los valores por defecto de la hoja (3 palés de 1000 kg, vano 2700 mm, I = 185 cm⁴, E = 210 000 MPa):

| Comprobación        | Hoja                | Fórmula correcta     | Diferencia                                                                 |
| ------------------- | ------------------- | -------------------- | -------------------------------------------------------------------------- |
| Flecha del larguero | 0,97 mm (ratio 7 %) | 9,71 mm (ratio 72 %) | **La hoja subestima la flecha 10 veces** (fallo de conversión de unidades) |
| Momento de diseño   | 5,91 kN·m           | 6,95 kN·m            | La hoja reduce el momento un 15 % con un factor 0,85 sin fuente            |

Otros problemas de la hoja:

- Usa como «área efectiva» del puntal 680 mm², que en la plantilla es el área **bruta** del P-110 (la efectiva allí es 595 mm²).
- Constantes sin fuente: χ = 0,72 fijo, λ = h₁/35, momento secundario del puntal = 0,15·M, fuerza de colocación = 10 % de la carga.
- La interacción del puntal divide su momento por el MRd **del larguero**.
- «Carga máxima admisible por alveolo» es la carga de entrada convertida a kg, no una capacidad.
- Emite un diagnóstico global CUMPLE / NO CUMPLE a partir de comprobaciones aisladas.

El motor APR del repositorio usa la fórmula correcta (δ = 5·w·L⁴ / (384·E·I)) y no presume ningún coeficiente. Tiene una
prueba que lo comprueba. No se importa ninguna lógica de la hoja.

## 4. Qué se ha implementado

- `src/lib/verification-scope.ts` y `src/components/normative-scope.tsx` (ruta `/alcance`): matriz de las comprobaciones que describe
  el artículo, con su página, frente a las que implementa el motor. Una prueba impide que se desfase del motor.
- `src/lib/norm-references.ts`: referencias normativas citadas, todas como `documentado_no_validado`, con las ediciones
  contradictorias a la vista.

## 5. Cómo cargar los datos de componentes

1. Obtener cada valor del catálogo técnico o del informe de ensayo del fabricante, con documento, página y revisión.
2. Registrar el documento y la evidencia en la app y marcarla `verificado` solo cuando lo haya comprobado una persona competente.
3. Cargar los datos con su estado real (`documentado_no_validado` si falta contraste). Los valores de estos ficheros, si se usan,
   solo como datos de demostración (`is_demo`).
4. Ampliar la plantilla de importación con las columnas de documento, página, revisión y verificador.

## 6. Procedencia documental y contradicciones (PR siguiente)

- **Hash SHA-256 y ubicación maestra** en los documentos técnicos: el original no se copia a la base de datos, solo se
  registra dónde está y qué contenido tiene. Un documento solo puede marcarse como verificado si tiene hash.
- **Aviso de duplicados** en la biblioteca: documentos con el mismo hash. No se eliminan automáticamente.
- **Estado documental** (original conservado, copia de trabajo, derivado, sustituido, duplicado confirmado, pendiente de
  revisión), separado del estado de fiabilidad.
- **Contradicciones entre fuentes** (`/contradicciones`): dos evidencias distintas, dos valores y un estado. Las
  discrepancias de la sección 1 de este documento (tolerancias por clase, propiedades de largueros) deben registrarse
  ahí en cuanto cada valor tenga su evidencia con documento y página.
- **Migración `0002`**: restringe los estados en la base de datos con el mismo vocabulario que la aplicación (una
  prueba comprueba que coinciden) y deja `calculation_runs`, `calculation_checks` y `audit_log` de solo adición.
  Sigue **sin aplicarse**: ver `drizzle/migrations/README.md`.

## 7. Peso previsto y fuentes añadidas por la investigación de herramientas

- `/cargas-previstas`: balance de **peso previsto** por nivel y módulo (palés × peso bruto), con las posiciones de suelo
  aparte. Nunca emite «cumple»: solo contrasta con cargas declaradas **verificadas**, reales, en kg y con alcance exacto
  «por nivel» o «por módulo», y únicamente después de que una persona confirme que las condiciones coinciden.
- Tipo de documento «plano CAD» para registrar bloques y planos de terceros (Freecads, ARCAT…), con hash y derechos de uso
  pendientes de verificar.
- La matriz de `/alcance` incorpora el estado del rack, la placa de cargas y la seguridad operativa, citando la
  investigación de herramientas (§8), que es una fuente secundaria no probada en la práctica.
- Exportación a FreeCAD: macro que crea un esquema de ejes paramétrico y la hoja del peso previsto. Ver `docs/freecad.md`.
