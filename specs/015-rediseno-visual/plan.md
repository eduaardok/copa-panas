# Plan: 015-rediseno-visual

**Spec**: [spec.md](spec.md) | Base técnica: [plan de la 009](../009-base-version-publica/plan.md)

## Enfoque
Cambian la interfaz y dos datos: los colores derivados y la paleta de una plantilla. El motor, el
esquema, la nube y el almacenamiento no cambian. No se agregan dependencias.

| Parte | Decisión |
|---|---|
| Colores | `variablesDeEstilo` agrega `--acento` y `--sobre-acento`; el texto en color destacado desaparece. La placa del marcador es fija por tema. |
| Clasificados | `clasificarian(t)` en `datos/torneo.ts`; la usan `definirClasificados` y la tabla, para que no puedan diferir. |
| Deshacer | El aviso puede llevar una acción. Se restaura el torneo previo solo si no hubo cambios posteriores. |
| Pasos | Estado local de `Preparacion`; bajo 1024 px se muestra un paso. Los datos ya se guardan al escribir. |
| Llave | `Cruce.svelte` muestra el cruce completo; las líneas son CSS sobre filas de igual altura. |
| Foco | `scroll-padding` global del alto de las barras. |

## Anchos
- **Móvil (<640)**: una columna, pasos, una ronda a la vez, barra inferior.
- **Tablet (640-1023)**: igual, con listas de dos columnas donde ayudan.
- **Escritorio (>=1024)**: preparación en dos columnas, partidos junto a la tabla, llave completa y navegación en la cabecera.

## Revisión de la constitución
- **II**: el motor no cambia. **V**: borrar un resultado ahora se deshace; las confirmaciones de D8 siguen.
- **VI**: animaciones con `transform` y `opacity`, movimiento reducido, sin emojis, tres anchos definidos.
- **D8 y D10**: sin cambios. **VII**: sin entradas nuevas de datos externos.
- `DESIGN.md` cambia con esta spec, como exige `CLAUDE.md`.

## Verificación
Pruebas de `clasificarian`, paletas y legibilidad; flujos completos en navegador; medición de contraste,
tamaños, foco y desborde en los dos temas; alto contraste y texto al 200 %.
