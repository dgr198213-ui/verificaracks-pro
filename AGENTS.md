# Guía de trabajo — VerificaRacks Pro

## Objetivo

Herramienta interna y sencilla para consultar fabricantes y calcular/consultar cargas admisibles de sistemas de almacenamiento a partir de documentación técnica verificable.

## Reglas técnicas

- Mantener la interfaz simple, progresiva y orientada a tareas de oficina.
- Separar motores de cálculo por familia y versionar cada motor en cada ejecución.
- No inventar ni completar capacidades, geometrías, materiales o propiedades por analogía.
- Distinguir datos obligatorios, opcionales y pendientes de confirmar.
- Todo resultado debe conservar entradas, unidades, fuente, revisión, página, condiciones y advertencias.
- Comparar capacidades solo cuando coincidan base de carga, alcance, configuración, unidades y condiciones.
- Los sistemas sin motor validado permanecen en modo documental; no presentar una estimación como capacidad admisible.
- No modificar ni ejecutar migraciones de base de datos sin revisar el estado remoto y documentar el impacto.
- No añadir secretos, tokens, claves, archivos .env ni datos personales al repositorio.
- Mantener pruebas unitarias para motores, formularios, comparaciones y control de acceso.
- Verificar build, tests y lint antes de declarar una versión estable.

## Contexto de migración

El código inicial procede de Lovable commit `3e058bcf85ebff5fcc4feff67b42c4ba59aa1582`. La migración preserva una línea base incompleta; no implica que la aplicación sea segura o esté lista para producción.
