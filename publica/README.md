# Copa Panas, versión pública

App para organizar torneos entre amigos: varios torneos por dispositivo, plantillas editables, grupos, liga o eliminación, y enlaces para compartir. Funciona sin conexión después de la primera carga.

Usa Svelte 5, TypeScript y Vite. La nube (Cloudflare Workers y D1) solo interviene al compartir un torneo.

En prueba en https://copa-panas.edok.workers.dev

## Desarrollo

Requiere Node 22 o posterior. Todos los comandos se ejecutan dentro de `publica/`.

```powershell
npm install
npm run dev      # app sin compartir, con recarga automática
npm run nube     # app compilada con el servidor de compartir, en local
npm test         # motor, datos y sincronización
npm run check    # tipos
```

## Desplegar por primera vez

Ya está hecho para la dirección de arriba: para publicar cambios, ver [Actualizar](#actualizar). Estos pasos sirven para montarla en otra cuenta.

Requiere una cuenta de Cloudflare. El plan gratuito alcanza para empezar.

1. Instalar y entrar a la cuenta. Se abre el navegador para autorizar:

   ```powershell
   npm install
   npx wrangler login
   ```

2. Crear la base de datos:

   ```powershell
   npx wrangler d1 create copa-panas
   ```

   Si pregunta si agrega la configuración, responder que no. Copiar el `database_id` que muestra y ponerlo en `wrangler.jsonc`, en lugar del que está. No es un dato secreto y va en el repositorio.

3. Crear las tablas:

   ```powershell
   npx wrangler d1 migrations apply copa-panas --remote
   ```

4. Compilar y publicar:

   ```powershell
   npm run build
   npx wrangler deploy
   ```

   La primera vez pide elegir un subdominio. Al terminar muestra la dirección, con la forma `https://copa-panas.<subdominio>.workers.dev`.

## Comprobar el despliegue

1. Crear un torneo en un teléfono y compartirlo desde Ajustes.
2. Abrir el enlace para seguir en otro teléfono, anotar un resultado en el primero y ver que llegue.
3. Activar el modo avión y anotar otro resultado. Al volver la conexión debe sincronizarse.

La lista completa está en `../specs/014-*/spec.md`.

## Actualizar

Repetir el paso 4. Si hay archivos nuevos en `worker/migraciones/`, hacer antes el paso 3.

Quien ya tenga la app abierta verá un aviso para actualizar. Para volver a la versión anterior: `npx wrangler rollback`.

## Dominio propio

En el panel de Cloudflare: Workers, `copa-panas`, Settings, Domains & Routes. Conviene decidirlo antes de difundir la app: los torneos se guardan en el navegador por dirección y no pasan solos de una a otra.

## Sin Cloudflare

La carpeta `dist/` funciona en cualquier alojamiento estático con HTTPS, en la raíz del dominio, sin la opción de compartir.

## Más información

- Diseño: [`DESIGN.md`](DESIGN.md)
- Especificaciones: [`../specs/hoja-de-ruta.md`](../specs/hoja-de-ruta.md)
