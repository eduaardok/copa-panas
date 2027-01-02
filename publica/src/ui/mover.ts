/* Movimiento con propósito (spec 016): el marcador y el sorteo.
   Usa la API del navegador: se interrumpe sin saltos y no bloquea el toque. */
const SALIDA = 'cubic-bezier(.23,1,.32,1)';
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** El número entra desde abajo al sumar y desde arriba al restar. */
export function rodar(el: HTMLElement | null | undefined, sentido: number): void {
  if (!el || quieto()) return;
  el.animate([{ transform: `translateY(${sentido > 0 ? 45 : -45}%)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 170, easing: SALIDA });
}

/** Lo sorteado aparece uno tras otro. El total no pasa de un segundo, sean 4 o 64. */
export function repartir(elementos: Iterable<HTMLElement>): void {
  const todos = [...elementos];
  const pausa = Math.min(60, 640 / Math.max(1, todos.length));
  const desde = quieto() ? { opacity: 0 } : { transform: 'translateX(-18px) skewX(-10deg)', opacity: 0 };
  const hasta = quieto() ? { opacity: 1 } : { transform: 'none', opacity: 1 };
  todos.forEach((el, i) => el.animate([desde, hasta], { duration: 280, delay: i * pausa, easing: SALIDA, fill: 'backwards' }));
}
