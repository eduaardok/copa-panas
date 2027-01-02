import type { Estilo } from './esquema';

/* Colores de cada torneo: escudo, franjas y campeón. El texto encima siempre se lee. */

export type Tema = 'oscuro' | 'claro';
type RGB = [number, number, number];

export const aRGB = (hex: string): RGB => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as RGB;

function luminancia(hex: string): number {
  const [r, g, b] = aRGB(hex).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as RGB;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}
/** Blanco o negro puro: uno de los dos siempre alcanza 4,5:1. */
export const textoSobre = (hex: string) => (contraste('#ffffff', hex) >= 4.5 ? '#ffffff' : '#000000');

/** Combinaciones listas para quien no quiere elegir color por color. */
export const PALETAS: { nombre: string; colores: Pick<Estilo, 'primario' | 'secundario' | 'acento'> }[] = [
  { nombre: 'Azul', colores: { primario: '#0052c8', secundario: '#e0182d', acento: '#fac21e' } },
  { nombre: 'Verde', colores: { primario: '#00713a', secundario: '#0052c8', acento: '#fac21e' } },
  { nombre: 'Violeta', colores: { primario: '#6b2fb3', secundario: '#0b1220', acento: '#fac21e' } },
  { nombre: 'Naranja', colores: { primario: '#b84300', secundario: '#0b1220', acento: '#ffd23f' } },
  { nombre: 'Turquesa', colores: { primario: '#0b6e75', secundario: '#e0182d', acento: '#ffd23f' } },
  { nombre: 'Noche y plata', colores: { primario: '#27324a', secundario: '#2746b8', acento: '#c0c4cc' } }
];

/** Variables CSS que dependen del torneo. La marca no cambia: sus colores van en estilos.css. */
export function variablesDeEstilo(estilo: Estilo): Record<string, string> {
  return {
    '--primario': estilo.primario,
    '--sobre-primario': textoSobre(estilo.primario),
    '--secundario': estilo.secundario,
    '--acento': estilo.acento,
    '--sobre-acento': textoSobre(estilo.acento)
  };
}
