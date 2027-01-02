# Plan: Elegir el equipo de una lista

- `publica/src/datos/buscar.ts`: búsqueda pura y probada. Ordena primero lo que empieza igual, luego lo que contiene el texto y al final lo parecido.
- `publica/src/ui/piezas/CampoEquipo.svelte`: campo con lista, según el patrón "combobox" de WAI-ARIA. Reemplaza el `datalist`.
- Sin dependencias nuevas y sin cambios en los datos guardados.
- En 320, 390, 768 y 1280 px la lista no sale de la pantalla.
