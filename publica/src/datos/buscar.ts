/* Búsqueda de equipos para el campo de preparación (spec 018). */

export const sinTildes = (texto: string): string =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Cuántas letras hay que cambiar, poner o quitar para que `a` sea el comienzo de `b`. */
function erroresAlComienzo(a: string, b: string): number {
  let fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let k = 1; k <= b.length; k++) {
      nueva[k] = Math.min(fila[k]! + 1, nueva[k - 1]! + 1, fila[k - 1]! + (a[i - 1] === b[k - 1] ? 0 : 1));
    }
    fila = nueva;
  }
  return Math.min(...fila);
}

/** Equipos que coinciden con lo escrito, del más parecido al menos parecido. */
export function buscarEquipos(equipos: string[], escrito: string): string[] {
  const q = sinTildes(escrito);
  if (!q) return equipos;
  // Con pocas letras no se perdonan errores: casi todo se parecería
  const perdona = q.length < 4 ? 0 : q.length < 7 ? 1 : 2;
  const puntaje = (equipo: string): number => {
    const e = sinTildes(equipo);
    if (e.startsWith(q)) return 0;
    if (e.split(/\s+/).some(palabra => palabra.startsWith(q))) return 1;
    if (e.includes(q)) return 2;
    const errores = erroresAlComienzo(q, e);
    return errores <= perdona ? 2 + errores : Infinity;
  };
  return equipos.map(equipo => ({ equipo, p: puntaje(equipo) })).filter(x => x.p < Infinity)
    .sort((a, b) => a.p - b.p).map(x => x.equipo);
}
