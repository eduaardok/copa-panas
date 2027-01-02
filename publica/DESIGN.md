---
name: Copa Panas
description: Torneos entre amigos con cara de camiseta de fútbol, en amarillo y negro.
colors:
  marca: "#fac21e"
  marca-viva: "#ffd24d"
  tinta: "#0c0c0c"
  tinta-2: "#4a3900"
  oscuro-alto: "#1b1b1b"
  oscuro-mas-alto: "#2b2b2b"
  oscuro-texto: "#ffffff"
  oscuro-texto-2: "#b9b9b9"
  oscuro-linea: "#3b3b3b"
  oscuro-linea-control: "#8c8c8c"
  oscuro-verde: "#4dcc88"
  oscuro-rojo: "#ff7382"
  oscuro-rojo-tenue: "#341317"
  claro-fondo: "#ffffff"
  claro-alto: "#f2f2f2"
  claro-mas-alto: "#e3e3e3"
  claro-texto-2: "#525252"
  claro-linea: "#d0d0d0"
  claro-linea-control: "#767676"
  claro-verde: "#006b33"
  claro-rojo: "#b00f22"
  claro-rojo-tenue: "#fde8ea"
typography:
  titulo:
    fontFamily: "Saira"
    fontWeight: 900
    fontStyle: italic
  texto:
    fontFamily: "Saira"
    fontSize: "1rem"
    fontWeight: 400
  chico:
    fontFamily: "Saira"
    fontSize: ".875rem"
rounded:
  base: "4px"
---

# Sistema visual: Camiseta

Definido por la spec 016. Vale para las dos versiones: los valores viven en `publica/src/ui/estilos.css` y, para la app actual, en `styles.css` de la raíz. Una prueba (`tests/estilos.test.mjs`) avisa si dejan de coincidir.

## Idea

La app se viste como una camiseta: amarillo y negro lisos, cortes inclinados y números grandes de dorsal. La inclinación es siempre la misma, 10 grados, y sale de la letra del logo.

## Color

- **Amarillo y negro son de la app** y no cambian con el torneo. Oscuro: negro con amarillo. Claro: blanco con amarillo y negro.
- **El campeón**: copa, nombre y su camino en filas que ganan peso hasta la final. En una liga, el podio.
- **Los colores del torneo** solo aparecen en el escudo, en las dos franjas de la cabecera y en la pantalla del campeón.
- El amarillo nunca es texto sobre blanco: ahí es fondo, con texto negro encima.
- Verde es ganador y rojo es borrar o error. Siempre van con un icono o una palabra.
- Todo texto llega a 4,5:1 y todo borde de control a 3:1.

## Letra

Una sola familia, Saira. Negra, cursiva y algo estrecha (clase `.titulo`) para títulos, números y acción principal; normal para leer. Mínimo 14 px en textos y 16 px en campos. Frases con mayúscula inicial, nunca todo en mayúsculas.

## Forma y espacio

- Inclinados: botones, opciones, puestos y franjas. Rectos: tablas, filas, campos de texto y ventanas.
- La inclinación se dibuja en una capa `::before`, para que ni el texto ni el contorno de foco se deformen o se corten.
- Esquinas de 4 px. Sin sombras: las superficies se separan con tono o con una línea.
- **Pestañas** (grupos y rondas): texto con subrayado inclinado. El botón inclinado es para acciones y opciones, y el relleno amarillo marca la principal.
- Listas con líneas, no tarjetas. Amplio en inicio y campeón; compacto en tablas y partidos.
- `.bloque` es la zona amarilla con base inclinada. Una por pantalla, arriba.

## Botones

| Tipo | Aspecto | Uso |
|---|---|---|
| Principal | Amarillo lleno | Una acción principal por pantalla o por partido pendiente |
| Normal | Borde | Acción secundaria |
| Peligro | Borde rojo con icono | Borrar |

Todo control mide al menos 44 px. La opción elegida lleva una marca además del color.

## Movimiento

Solo `transform` y `opacity`. Hay tres momentos: el marcador que rueda al guardar, el sorteo que se reparte y la entrada del campeón. Lo demás es respuesta al toque (140 ms) y entrada de ventanas (220 ms). Con movimiento reducido no hay desplazamientos.

## Anchos

Referencias: 320, 390, 768 y 1280 px, sin desplazamiento lateral. En el celular la navegación va abajo; en escritorio sube a la cabecera, y partidos y tabla se ven a la vez.

## Qué evitar

- Emojis, degradados, brillos, sombras y fondos translúcidos.
- Usar los colores del torneo en botones o textos.
- Otra inclinación distinta de 10 grados, o inclinar texto largo.
- Recortar nombres de jugadores: bajan de línea.
