# Implementation Plan: Versión pública (specs 009 a 013)

**Date**: 2026-12-29. Las cinco specs comparten arquitectura, por eso comparten plan.

## Technical Context
Svelte 5, TypeScript y Vite. Vitest para pruebas. Cloudflare Workers + D1 para compartir. Fuentes incluidas en la app.
Dependencias en tiempo de ejecución: ninguna, salvo el propio Svelte. Las demás son de desarrollo.

## Capas
```text
publica/
  src/motor/     cálculo puro: calendario, posiciones, cuadro           (no importa nada de otras capas)
  src/datos/     esquema y validación, plantillas, colores, almacén     (puro, salvo almacen.ts)
  src/nube/      interfaz de la nube y sincronización                   (reemplazable, D7)
  src/ui/        componentes y pantallas Svelte
  worker/        API: guardar, leer, compartir                          (reutiliza src/datos/esquema)
```

## Decisions
- **Un registro por torneo** en `localStorage` (`cp3:torneo:<id>`). Alcanza para cientos de torneos y es síncrono.
- **Rutas en el fragmento (`#/`)**: funcionan en cualquier alojamiento estático y el navegador no envía el fragmento al servidor, así que el secreto de edición no aparece en registros.
- **Sincronización por revisión**: cada escritura indica la revisión de la que parte. Si no coincide, el servidor la rechaza y la app pregunta.
- **Consulta periódica con ETag** cada 15 s solo con la pantalla visible, en lugar de conexiones permanentes: es suficiente y más barata.
- **Validación compartida**: el worker importa el mismo `esquema.ts`.
- **Service worker propio** generado al compilar, con huella del contenido.

## Constitution Check
I, II, III, IV, V, VI y VII: cumplen por diseño; D1 a D10 cubiertos. D7 se confirma: Cloudflare Workers + D1.
