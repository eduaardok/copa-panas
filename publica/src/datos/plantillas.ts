import type { Config, Plantilla } from './esquema';

const BASE: Config = {
  formato: 'grupos_eliminacion', grupos: 'unico', eliminacion: 'unico', final: 'heredar', penales: true,
  puntos: { victoria: 3, empate: 1, derrota: 0 }, desempates: ['dg', 'gf', 'directo']
};

/* Mismo esquema que las plantillas creadas por el usuario (Principio IV).
   Nombres genéricos y sin marcas de terceros (D10); los clubes son ciudades. */
export const PLANTILLAS_INCLUIDAS: readonly Plantilla[] = [
  {
    id: 'copa-selecciones', nombre: 'Copa de selecciones', conEquipos: true, config: BASE,
    estilo: { primario: '#0052c8', secundario: '#e0182d', acento: '#fac21e', logo: '' },
    equipos: ['Argentina', 'Francia', 'Brasil', 'Inglaterra', 'Portugal', 'España', 'Alemania', 'Países Bajos', 'Bélgica', 'Italia',
      'Uruguay', 'Colombia', 'Croacia', 'Marruecos', 'Estados Unidos', 'México', 'Ecuador', 'Japón', 'Senegal', 'Suiza', 'Dinamarca', 'Corea del Sur', 'Chile', 'Perú']
  },
  {
    id: 'copa-clubes', nombre: 'Copa de clubes', conEquipos: true,
    config: { ...BASE, grupos: 'ida_vuelta', eliminacion: 'ida_vuelta', final: 'unico' },
    estilo: { primario: '#2746b8', secundario: '#8a93a3', acento: '#c0c4cc', logo: '' },
    equipos: ['Madrid', 'Barcelona', 'Múnich', 'Mánchester', 'Liverpool', 'Londres', 'París', 'Turín', 'Milán', 'Nápoles',
      'Dortmund', 'Ámsterdam', 'Oporto', 'Lisboa', 'Sevilla', 'Roma', 'Marsella', 'Glasgow', 'Bruselas', 'Estambul']
  },
  {
    id: 'liga-amigos', nombre: 'Liga de amigos', conEquipos: false, equipos: [],
    config: { ...BASE, formato: 'liga', desempates: ['directo', 'dg', 'gf'] },
    estilo: { primario: '#00713a', secundario: '#0052c8', acento: '#fac21e', logo: '' }
  },
  {
    id: 'eliminacion-rapida', nombre: 'Eliminación rápida', conEquipos: false, equipos: [],
    config: { ...BASE, formato: 'eliminacion' },
    estilo: { primario: '#b3122a', secundario: '#fac21e', acento: '#fac21e', logo: '' }
  }
];

/** Incluidas (con los cambios del usuario encima) y después las propias. */
export function combinarPlantillas(guardadas: Plantilla[]): Plantilla[] {
  const incluidas = new Set(PLANTILLAS_INCLUIDAS.map(p => p.id));
  return [
    ...PLANTILLAS_INCLUIDAS.map(p => guardadas.find(g => g.id === p.id) ?? p),
    ...guardadas.filter(g => !incluidas.has(g.id))
  ];
}
export const esIncluida = (id: string) => PLANTILLAS_INCLUIDAS.some(p => p.id === id);
