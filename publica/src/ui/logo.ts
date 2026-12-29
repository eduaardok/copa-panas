import { LIMITES } from '../datos/esquema';

/** Reduce una imagen hasta que quepa en el límite. Acepta un archivo o un data URL. */
export async function reducirLogo(origen: File | string): Promise<string> {
  const url = typeof origen === 'string' ? origen : URL.createObjectURL(origen);
  try {
    const img = new Image();
    await new Promise<void>((bien, mal) => {
      img.onload = () => bien();
      img.onerror = () => mal(new Error('imagen'));
      img.src = url;
    });
    for (const lado of [256, 192, 128, 96, 64]) {
      const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
      const lienzo = document.createElement('canvas');
      lienzo.width = Math.max(1, Math.round(img.naturalWidth * escala));
      lienzo.height = Math.max(1, Math.round(img.naturalHeight * escala));
      lienzo.getContext('2d')!.drawImage(img, 0, 0, lienzo.width, lienzo.height);
      const datos = lienzo.toDataURL('image/webp', 0.85); // Safari antiguo devuelve PNG
      if (datos.length <= LIMITES.logo) return datos;
    }
    throw new Error('tamaño');
  } finally {
    if (typeof origen !== 'string') URL.revokeObjectURL(url);
  }
}
