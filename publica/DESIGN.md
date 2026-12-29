# Sistema visual de la versión pública

Definido por la spec 015. La app actual (raíz del repositorio) sigue el `DESIGN.md` de la raíz.
Los valores viven en `src/ui/estilos.css` y `src/datos/colores.ts`; este documento explica para qué se usa cada uno.

## Idea

Marcador de cancha. Los resultados se leen como en un tablero: números claros sobre una placa oscura, igual en el tema claro y en el oscuro. Lo demás queda plano y sin adornos.

## Color

Cada torneo define tres colores. El usuario elige una de las seis paletas listas (`PALETAS`) o colores libres.

| Color | Dónde se usa |
|---|---|
| Principal | Cabecera, acción principal, opción elegida, clasificados |
| Destacado | Solo el campeón, el estado "Finalizado" y la franja de la cabecera |
| Secundario | Mitad de la franja, confeti |

- `variablesDeEstilo` calcula el color del texto sobre cada fondo. Todo texto llega a 4,5:1 con cualquier color elegido; hay una prueba que lo comprueba.
- La placa (`--placa`) es la única superficie oscura del tema claro. Se usa para marcadores, el partido que sigue y los avisos.
- Rojo significa borrar o error; verde, ganador. Siempre van con icono o texto, nunca solos.

## Letra

- Inter en 14, 16 y 20 px (`--t-chico`, `--t-base`, `--t-medio`), en `rem` para respetar el tamaño elegido en el navegador. Pesos 400 y 600.
- Bebas Neue (clase `.marcador`) solo para números, el nombre del torneo, el del campeón y títulos de hasta tres palabras.
- Los nombres de jugadores se muestran completos y bajan de línea. Solo se recortan dentro de un campo de texto y en la cabecera.

## Botones

| Tipo | Aspecto | Uso |
|---|---|---|
| `.primario` | Relleno | Una sola acción principal por pantalla |
| `.boton` | Borde | Acción secundaria |
| `.peligro` | Borde rojo e icono de basura | Borrar |
| `.claro` | Blanco | Acción sobre una placa o el póster |
| `.simple` | Sin borde | Mostrar más, cerrar |

Todo control mide al menos 44 px. La opción elegida lleva una marca además del color, visible también con alto contraste del sistema.

## Pantallas

- **Partidos**: el que sigue, los demás pendientes, posiciones y jugados. En escritorio, partidos a la izquierda y tabla a la derecha.
- **Llave**: una ronda a la vez en el celular; el cuadro completo con líneas desde 1024 px.
- **Preparación**: un paso a la vez en el celular; todo junto desde 1024 px.
- **Campeón**: ocupa la primera pantalla de la vista principal.

Anchos de referencia: 390, 768 y 1280 px. A 320 px no hay desplazamiento lateral.

## Movimiento

Solo `transform` y `opacity`. Las respuestas al toque duran 140 ms y la entrada del campeón 600 a 700 ms. Con movimiento reducido no hay desplazamientos.

## Qué evitar

- Emojis. Los iconos son SVG de `Icono.svelte` y cada uno tiene un solo significado.
- Sombras o brillos en reposo.
- El color destacado fuera del campeón y la franja.
- Un aviso encima de un diálogo.
