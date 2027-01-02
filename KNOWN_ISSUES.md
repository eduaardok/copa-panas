# Problemas conocidos

Fallos confirmados en el código que todavía no se corrigen. No es una lista de ideas.

## App actual: el reparto manual de grupos depende del ratón

**Dónde**: `configurarDragDrop` en `app.js`.

**Qué pasa**: armar los grupos a mano usa el arrastrar y soltar del navegador. No se puede hacer con
teclado y en pantallas táctiles no está garantizado: en iPhone no se ha comprobado.

**Mientras tanto**: el sorteo funciona en todos los dispositivos, y la versión pública reparte con
listas desplegables, que sí funcionan con teclado y al tacto.
