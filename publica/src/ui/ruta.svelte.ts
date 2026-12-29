/* Rutas en el fragmento: funcionan en cualquier alojamiento y no llegan al servidor. */
const leer = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
let partes = $state.raw(leer());
addEventListener('hashchange', () => {
  partes = leer();
  scrollTo(0, 0);
});
export const ruta = { get partes() { return partes; } };
export function ir(destino: string, reemplazar = false): void {
  if (!reemplazar) { location.hash = destino; return; }
  history.replaceState(null, '', `#${destino}`);
  partes = leer();
  scrollTo(0, 0);
}
