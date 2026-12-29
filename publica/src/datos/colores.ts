import type { Estilo } from './esquema';

/* Los colores elegidos por el usuario se ajustan para que el texto siempre se lea. */

export const FONDOS = { oscuro: ['#07090f', '#121826', '#1f293c'], claro: ['#ffffff', '#eef2f8', '#dde5f1'] } as const;
export type Tema = keyof typeof FONDOS;
type RGB = [number, number, number];

export const aRGB = (hex: string): RGB => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const aHex = (c: RGB) => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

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
function mezclarColor(hex: string, hacia: string, parte: number): string {
  const [a, b] = [aRGB(hex), aRGB(hacia)];
  return aHex(a.map((v, i) => v + (b[i]! - v) * parte) as RGB);
}
/** Acerca el color al blanco o al negro lo mínimo para cumplir el contraste con todos los fondos. */
export function legibleSobre(hex: string, fondos: readonly string[], tema: Tema, minimo = 4.5): string {
  const hacia = tema === 'oscuro' ? '#ffffff' : '#000000';
  for (let parte = 0; parte < 1; parte += 0.04) {
    const c = mezclarColor(hex, hacia, parte);
    if (fondos.every(f => contraste(c, f) >= minimo)) return c;
  }
  return hacia;
}
/** Blanco o negro puro: uno de los dos siempre alcanza 4,5:1. */
export const textoSobre = (hex: string) => (contraste('#ffffff', hex) >= 4.5 ? '#ffffff' : '#000000');
const tenue = (hex: string, alfa: number) => `rgba(${aRGB(hex).join(',')},${alfa})`;

/** Combinaciones listas para quien no quiere elegir color por color. */
export const PALETAS: { nombre: string; colores: Pick<Estilo, 'primario' | 'secundario' | 'acento'> }[] = [
  { nombre: 'Azul', colores: { primario: '#0052c8', secundario: '#e0182d', acento: '#fac21e' } },
  { nombre: 'Verde', colores: { primario: '#00713a', secundario: '#0052c8', acento: '#fac21e' } },
  { nombre: 'Violeta', colores: { primario: '#6b2fb3', secundario: '#0b1220', acento: '#fac21e' } },
  { nombre: 'Naranja', colores: { primario: '#b84300', secundario: '#0b1220', acento: '#ffd23f' } },
  { nombre: 'Turquesa', colores: { primario: '#0b6e75', secundario: '#e0182d', acento: '#ffd23f' } },
  { nombre: 'Noche y plata', colores: { primario: '#27324a', secundario: '#2746b8', acento: '#c0c4cc' } }
];

/** Variables CSS que dependen de la personalización. */
export function variablesDeEstilo(estilo: Estilo, tema: Tema): Record<string, string> {
  const primarioTexto = legibleSobre(estilo.primario, FONDOS[tema], tema);
  return {
    '--primario': estilo.primario,
    '--sobre-primario': textoSobre(estilo.primario),
    '--primario-texto': primarioTexto,
    '--primario-tenue': tenue(primarioTexto, 0.1),
    '--secundario': estilo.secundario,
    '--acento': estilo.acento,
    '--sobre-acento': textoSobre(estilo.acento),
    '--franja': `linear-gradient(90deg, ${estilo.secundario} 50%, ${estilo.acento} 50%)`
  };
}
