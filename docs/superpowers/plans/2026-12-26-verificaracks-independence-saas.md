# VerificaRacks Pro — Plan de independencia y preparación SaaS

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Alinear la documentación y la hoja de ruta de VerificaRacks Pro con un SaaS de titularidad y explotación independientes, sin dependencias ni atribuciones a GSA.

**Architecture:** Mantener el repositorio y el stack existentes. Separar documentación de producto, arquitectura, gobierno de datos y hoja de ruta; no introducir cambios de aplicación, infraestructura ni base de datos en esta fase documental.

**Tech Stack:** Markdown, GitHub branch/PR, React, TypeScript, TanStack Start, Supabase/PostgreSQL (solo como contexto técnico existente).

**Spec:** `docs/VERIFICARACKS_PRO_SAAS_PRODUCT.md`

## Global Constraints

- VerificaRacks Pro es un proyecto personal e independiente; GSA no es propietario, promotor ni cliente comprometido.
- No incorporar código, documentos, datos, precios, clientes, credenciales ni recursos de GSA sin autorización y derechos suficientes.
- Mercado inicial: ingenieros independientes y empresas; geografía inicial: España.
- Firma: flujo integrado con adaptadores para certificados y prestadores externos; no custodiar claves privadas.
- No exponer datos técnicos como verificados sin evidencia suficiente y revisión competente.
- No aplicar migraciones remotas ni modificar Supabase en esta fase.
- No fusionar el PR sin autorización expresa.
- No usar ni reproducir contenido de normas protegidas en sistemas de IA sin licencia que lo permita.

## Review Focus

- La documentación histórica puede seguir describiendo el producto como herramienta interna de GSA: actualizar README y sustituir la hoja de ruta GSA por una hoja de ruta del producto independiente.
- La especificación SaaS puede nombrar GSA como piloto: eliminar ese supuesto y describir cualquier relación futura como contrato/tenant opcional, no comprometido.
- La arquitectura de tenant puede permitir fugas por service role: mantener como bloqueo de lanzamiento la migración a identidad individual, RLS y pruebas negativas multiempresa.
- Los datos de fabricantes pueden tener derechos limitados: exigir procedencia, licencia/condiciones de uso y autorización de publicación.
- La edición normativa puede cambiar: registrar edición, estado y ámbito de aplicación por fuente oficial, sin codificar fórmulas desde resúmenes comerciales.

---

### Task 1: Corregir identidad y documentación principal

**Files:**
- Modify: `README.md`
- Modify: `docs/VERIFICARACKS_PRO_SAAS_PRODUCT.md`

**Interfaces:**
- Produce: descripción inequívoca del SaaS independiente y límites de titularidad/datos.

- [ ] **Step 1:** Revisar que README ya no describa VerificaRacks Pro como herramienta interna de GSA.
- [ ] **Step 2:** Actualizar resumen, estrategia de piloto y límites de integración en la especificación SaaS.
- [ ] **Step 3:** Verificar que no queda ninguna afirmación de propiedad, promoción o piloto comprometido de GSA.
- [ ] **Step 4:** Ejecutar Prettier sobre los Markdown modificados y comprobar el diff.

### Task 2: Sustituir hoja de ruta GSA por hoja de ruta de producto

**Files:**
- Create: `docs/VERIFICARACKS_PRO_ROADMAP.md`
- Delete: `docs/GSA_ENGINEERING_HUB_ROADMAP.md`

**Interfaces:**
- Produce: roadmap independiente por hitos y criterios de aceptación.

- [ ] **Step 1:** Crear roadmap de producto: fundación segura, expedientes, motor de cálculo de primera familia, documentos, firma, monetización y beta.
- [ ] **Step 2:** Mantener explícita la diferencia entre capacidades existentes, parciales, propuestas y bloqueadas.
- [ ] **Step 3:** Eliminar el documento cuyo nombre y alcance atribuyen el producto a GSA.
- [ ] **Step 4:** Verificar enlaces internos y referencias documentales.

### Task 3: Añadir gobierno de propiedad intelectual y datos

**Files:**
- Create: `docs/PRODUCT_GOVERNANCE_AND_DATA_RIGHTS.md`

**Interfaces:**
- Produce: política operativa para código, documentos, catálogos, datos, contribuciones y proveedores.

- [ ] **Step 1:** Definir categorías de datos: propios, públicos, licenciados, aportados por cliente y restringidos.
- [ ] **Step 2:** Definir derechos de uso, publicación, modificación, retención y eliminación por categoría.
- [ ] **Step 3:** Prohibir la publicación global por defecto de material privado de cualquier cliente.
- [ ] **Step 4:** Añadir proceso de revisión de conflictos de titularidad, licencias y documentación de terceros.

### Task 4: Registrar investigación normativa y legal pública

**Files:**
- Create: `docs/SPAIN_REGULATORY_AND_STANDARDS_REGISTER.md`
- Modify: `docs/VERIFICARACKS_PRO_SAAS_PRODUCT.md`

**Interfaces:**
- Produce: registro de fuentes públicas, edición/estado conocido, alcance preliminar y límites de uso.

- [ ] **Step 1:** Registrar las ediciones identificadas en AENOR de UNE-EN 15512, UNE-EN 15620, UNE-EN 15629 y normas relacionadas relevantes.
- [ ] **Step 2:** Añadir UNE 58014:2025 y UNE 58018:2022 como referencias a estudiar para validación e inspección, sin extrapolar requisitos.
- [ ] **Step 3:** Registrar eIDAS, Reglamento (UE) 2024/1183 y Ley 6/2020 para firma/identidad; RGPD y orientaciones AEPD para tratamiento de datos.
- [ ] **Step 4:** Documentar que los extractos y normas de AENOR pueden tener restricciones de uso en sistemas de IA; no solicitar ni procesar PDFs completos sin licencia que autorice expresamente ese uso.
- [ ] **Step 5:** Distinguir fuentes de contexto de fuentes normativas primarias y exigir revisión jurídica/técnica antes de implementar reglas.

### Task 5: Verificación documental y estado del PR

**Files:**
- Todos los Markdown de Tasks 1–4.

- [ ] **Step 1:** Ejecutar `bun run format:check`.
- [ ] **Step 2:** Ejecutar `bun run typecheck`, `bun run test`, `bun run lint` y `bun run build` si el entorno local disponible permite instalar dependencias.
- [ ] **Step 3:** Revisar que el PR sigue en draft y que no se ha fusionado.
- [ ] **Step 4:** Informar de verificaciones realizadas y de cualquier bloqueo restante; no afirmar CI verde sin evidencia de GitHub Actions.

## Dependencias y fuera de alcance

Esta fase es documental. No implementa Auth, RLS, migraciones, pagos, firma, motores ni pantallas SaaS. Esas áreas tendrán planes de implementación separados después de verificar la línea base real y confirmar el entorno de despliegue.
