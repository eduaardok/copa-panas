# Copa Panas, versión pública

Svelte 5, TypeScript y Vite. La nube (Cloudflare Workers + D1) solo se usa al compartir.

## Desarrollo

```powershell
npm install
npm run dev      # app sin compartir
npm run nube     # app compilada con el servidor de compartir, en local
npm test         # motor, datos y sincronización
npm run check    # tipos
```

## Publicar por primera vez

Requiere una cuenta de Cloudflare; el plan gratuito alcanza para empezar.

1. `npx wrangler login`
2. `npx wrangler d1 create copa-panas` y copiar el `database_id` en `wrangler.jsonc`
3. `npx wrangler d1 migrations apply copa-panas --remote`
4. `npm run build`
5. `npx wrangler deploy`

Para actualizar, repetir los pasos 4 y 5, y el 3 si hay migraciones nuevas.

La app también funciona en cualquier alojamiento estático HTTPS en la raíz del dominio, sin la opción de compartir.
