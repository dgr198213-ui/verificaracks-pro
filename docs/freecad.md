# Exportación a FreeCAD

La pantalla `/cargas-previstas` genera una macro de Python (`verificaracks-modulo.FCMacro`) que crea en FreeCAD
un **esquema de ejes paramétrico** de un módulo de estantería.

## Qué crea

| Objeto                  | Contenido                                                                                                                                                                                 |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hoja `Parametros`       | Vano, fondo, altura del montante, altura del primer larguero, paso vertical y niveles, cada uno con su alias (`span_mm`, `depth_mm`, `height_mm`, `first_beam_mm`, `pitch_mm`, `levels`). |
| Grupo `Esquema de ejes` | 4 montantes y 2 largueros por nivel, como líneas (`Part::Line`) cuyas coordenadas son expresiones enlazadas a la hoja, por ejemplo `<<Parametros>>.span_mm`.                              |
| Hoja `Cargas_previstas` | El peso previsto por módulo y nivel de la pantalla, con un total calculado con `sum()`.                                                                                                   |
| Página `Planos`         | Planta, alzado frontal y alzado lateral de TechDraw sobre el esquema de ejes, con plantilla A3 apaisada y escala automática.                                                              |

## Qué NO es

- **No tiene secciones ni espesores.** La aplicación no dispone de geometría de perfiles verificada y no se inventa.
- **No es un plano de fabricación ni una verificación estructural.**
- La hoja de cargas contiene **peso previsto, no capacidad admisible**. Así lo indica la propia hoja.

## Cómo usarla

1. En `/cargas-previstas`, rellenar las posiciones y los datos del módulo, y pulsar «Descargar macro de FreeCAD».
2. En FreeCAD: _Macro > Macros… > Crear_ o abrir el archivo, y ejecutarlo.
3. Para cambiar una dimensión, editar la celda correspondiente de la hoja `Parametros`: los montantes y largueros se
   actualizan. **El número de niveles se fija al generar la macro**; para cambiarlo hay que volver a descargarla.
4. Guardar con _Archivo > Guardar_.

## Seguridad

Una macro de FreeCAD ejecuta código Python con los permisos del usuario. La macro generada es de un solo propósito
y todo lo que escribe el usuario (nombres de módulo, niveles) viaja en un único literal de datos que se interpreta con
`json.loads`, nunca como código. Aun así, conviene abrirla y leerla antes de ejecutarla, y no ejecutar macros de origen
desconocido. Los textos de las celdas se escriben con apóstrofo inicial para que FreeCAD los trate como texto y no como
fórmula.

## Verificación

La macro se ha ejecutado con FreeCAD 1.0.2 en modo consola. Se comprobó:

- 4 montantes y 6 largueros para 3 niveles, con las cotas esperadas.
- Que cambiar `span_mm` y `pitch_mm` en la hoja desplaza los largueros (comportamiento paramétrico).
- Que el total de la hoja de cargas coincide con el de la aplicación.
- Que nombres con `=1+1`, comillas triples, saltos de línea y caracteres Unicode quedan como texto y no ejecutan código.
- Que se crea la página de TechDraw con sus tres vistas, que quedan al día, y que el documento se guarda.

**Sin verificar:** el dibujo de las vistas de TechDraw. En modo consola TechDraw no calcula las líneas visibles (ni siquiera
para una caja de control), así que no se ha podido comprobar que se vean las aristas. Hay que abrir el documento en
FreeCAD con interfaz y revisar la página `Planos`.

Para repetir la comprobación (el script no forma parte del CI porque requiere FreeCAD):

```
VERIFICARACKS_MACRO=verificaracks-modulo.FCMacro freecadcmd scripts/verify-freecad-macro.py
```

El resultado queda en `verify-freecad-macro.out`.

## Referencias

- Documentación de FreeCAD: [Spreadsheet Workbench](https://wiki.freecad.org/Spreadsheet_Workbench) (alias de celdas y
  expresiones `<<Hoja>>.alias`).
- Comportamiento comprobado directamente con FreeCAD 1.0.2 (expresiones sobre `Part::Line`, `TechDraw::DrawViewPart`).
