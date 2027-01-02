# Plan: Rediseño "Camiseta"

## Enfoque

- **Valores**: una sola tabla de tokens, escrita en `publica/src/ui/estilos.css` y en `styles.css`. Cambian los colores, la letra y las formas; los nombres de clase se conservan donde es posible.
- **Inclinación**: la dibuja una capa (`::before`) detrás del texto. Recortar el botón escondería el borde de foco.
- **Movimiento**: `publica/src/ui/mover.ts` concentra las animaciones del marcador y del sorteo con la API del navegador. Se interrumpen bien y respetan el movimiento reducido.
- **App actual**: se reescribe `styles.css` y se ajusta el marcado. `motor.js` y `validacion.js` no cambian.

## Dependencias

- Entra `@fontsource-variable/saira` (licencia OFL). Salen `@fontsource-variable/inter` y `@fontsource/bebas-neue`.

## Constitución

- Principio III: esta spec.
- Principio VI: movimiento con propósito, teclado, zoom y tres anchos.
- Transición de v1: la regla de "solo correcciones" se enmienda para admitir este cambio de aspecto, aprobado por el responsable el 2027-01-02.
