# Plan: App actual sin CDN de estilos e iconos

## Enfoque

- **Iconos**: una sola lista de `<symbol>` al inicio de `index.html`. El marcado y `app.js` la usan con `<use href="#ico-…">`, que funciona también con `file://`. Una prueba compara los dibujos compartidos con `publica/src/ui/piezas/Icono.svelte`.
- **Acomodo**: `styles.css` recibe un reinicio breve y solo las clases de Tailwind que la app usa de verdad. Van al final de la hoja, el mismo orden que tenían.
- **Comprobación**: se recorren todas las pantallas con la versión anterior y la nueva, y se comparan los estilos calculados de cada elemento.

## Dependencias

Salen Tailwind y Font Awesome. No entra ninguna. La letra Saira sigue llegando de Google Fonts.

## Constitución

- Principio III: esta spec.
- Principio VI: los iconos pasan a ser todos SVG, como en la versión pública.
