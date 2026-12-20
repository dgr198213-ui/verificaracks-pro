# VerificaRacks — trabajo actual

- [x] Crear persistencia, catálogo inicial y procedencia versionada.
- [x] Construir navegación, panel, búsqueda y catálogos con CRUD, filtros e importación/exportación.
- [x] Implementar configurador y motor APR preliminar con bloqueo por datos insuficientes.
- [x] Añadir resultados, informe imprimible, comparador y trazabilidad.
- [x] Verificar pruebas unitarias, navegación, formularios, filtros y descargas.

## Continuación como herramienta interna de oficina

- [ ] Fase 1: convertir el configurador APR en un recorrido progresivo con validación clara por campo y paso.
- [ ] Fase 2: vincular propiedades y conexiones a componentes y evidencias, validar relaciones en servidor y conservar siempre la marca ficticia.
- [ ] Fase 3: implantar acceso compartido con sesión cifrada y cerrar el acceso anónimo directo a los datos. Espera `SITE_PASSWORD`; no aplicar la migración hasta poder verificar el acceso completo.
- [ ] Verificar pruebas, navegación, validación, informes y compilación sin borrar datos existentes.

## Alcance pendiente declarado

- El motor APR es preliminar: no calcula estabilidad global del bastidor, placa base, anclajes ni losa, y nunca emite capacidad global.
- Las familias distintas de APR permanecen en modo documental hasta disponer de adaptadores propios y datos verificados.
- La biblioteca guarda URL o referencias de archivo; no incorpora todavía almacenamiento de documentos.
