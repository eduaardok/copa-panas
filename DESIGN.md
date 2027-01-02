# Sistema visual de la app actual

La app actual y la versión pública comparten identidad desde la spec 016. El sistema completo (idea, color, letra, forma y movimiento) está en [`publica/DESIGN.md`](publica/DESIGN.md).

Diferencias de la app actual:

- Los valores están en `styles.css`. Si cambia uno, cambia también en `publica/src/ui/estilos.css`; `tests/estilos.test.mjs` lo comprueba.
- Los iconos son SVG propios, en una lista al inicio de `index.html`. Los que comparte con la versión pública usan el mismo dibujo.
- La letra Saira llega de Google Fonts, porque la app debe abrir sin compilar.
- El acomodo suelto (márgenes, filas, anchos) son clases cortas al final de `styles.css`, en pasos de 4 px.
- Los colores de cada competición salen de `paletaCSS` en `competiciones.js`.
- Si cambia un archivo que se guarda para uso sin conexión, se corre `node tests/huella.mjs`.
