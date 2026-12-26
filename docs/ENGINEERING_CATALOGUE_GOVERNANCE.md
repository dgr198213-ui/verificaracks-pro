# Gobierno del catálogo de materiales y secciones

**Estado:** contratos de dominio y controles de integridad; no constituye una biblioteca de materiales ya validada ni un motor de cálculo completo.

## Objetivo

Mantener separados y relacionados:

- Material estructural: designación, grado, tipo, norma de producto y edición, propiedades mecánicas y rango de espesores.
- Sección estructural: fabricante, referencia, familia, geometría, propiedades brutas, perforaciones y, cuando proceda, propiedades eficaces.
- Evidencia: fabricante, modelo, componente, parámetro, unidad, documento, revisión, página, hash, condiciones, limitaciones, revisor y alcance de derechos.

## Regla de habilitación

Un material o perfil no se habilita por el mero hecho de que tenga un identificador documental. La capa `catalog-integrity` comprueba que:

1. Cada ID de evidencia referenciado existe en el conjunto cargado.
2. La evidencia tiene revisión técnica completa y estado `verified`.
3. El alcance de derechos permite el uso solicitado.
4. La evidencia de un perfil corresponde al fabricante del perfil; no se mezclan marcas.
5. El perfil está enlazado al material que realmente se pretende utilizar.

El alcance `professional` admite únicamente permisos explícitos de uso profesional personal, uso SaaS comercial o redistribución. El alcance `commercial` exige `commercial_saas_use_authorized` o `redistribution_permitted`. Los derechos desconocidos y el permiso limitado al desarrollo interno no habilitan un cálculo profesional/comercial.

## Reglas de captura

- Conservar el valor original y la unidad original; normalizar unidades solo para comparar magnitudes.
- Registrar revisión, página/tabla, SHA-256, condiciones de aplicación y limitaciones.
- No completar propiedades ausentes mediante valores típicos o inferidos.
- No extrapolar propiedades entre modelos, espesores, fabricantes o familias de perfiles.
- Diferenciar propiedades brutas de eficaces. Una sección que requiera propiedades eficaces no se habilita sin evidencia y revisión de estas.
- Para perfiles perforados, mantener patrón, paso y dimensiones de perforación trazables.
- Las tablas de cargas declaradas por fabricantes son datos de configuración/capacidad declarada; no sustituyen el cálculo estructural independiente.

## Tratamiento del compendio técnico cargado

El documento «Compendio técnico y tablas de cargas según fabricantes y normativa estructural en sistemas de almacenamiento y manipulación» contiene referencias a familias y modelos comerciales, procesos de fabricación, espesores y algunos valores técnicos. En esta fase se considera una **fuente secundaria de localización y contraste**, no una fuente primaria suficiente para elevar automáticamente parámetros a `verified`.

Cualquier dato extraído del compendio debe quedar inicialmente como `documented_not_validated`, con referencia al compendio y página exacta. Antes de habilitarlo hay que contrastarlo con la ficha, catálogo, ensayo, certificado o declaración original del fabricante y comprobar las condiciones de aplicación. Los valores genéricos o de sustitución mencionados en el compendio no se convertirán en valores predeterminados del software.

## Límites de esta entrega

- Añade controles de integridad sobre evidencias ya cargadas.
- No crea todavía una interfaz CRUD de materiales o perfiles.
- No crea migraciones ni tablas nuevas en Supabase.
- No ejecuta OCR ni extracción automática de PDF.
- No alimenta todavía el motor APR ni los demás motores.
- No certifica la validez de datos de fabricante ni la conformidad normativa de un cálculo.

## Próxima ampliación

Implementar el repositorio persistente de materiales y secciones con historial de revisiones, asociación de evidencias y resolución explícita de contradicciones; después, preparar el adaptador de lectura para APR sin permitir que los datos no habilitados entren en el cálculo.
