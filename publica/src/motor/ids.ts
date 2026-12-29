const LETRAS = 'abcdefghijklmnopqrstuvwxyz0123456789';

/** Identificador corto y único, válido como atributo y como clave. */
export function nuevoId(largo = 12): string {
  const bytes = crypto.getRandomValues(new Uint8Array(largo));
  return Array.from(bytes, b => LETRAS[b % LETRAS.length]).join('');
}

/** Mezcla uniforme (Fisher-Yates) sin modificar la lista recibida. */
export function mezclar<T>(lista: readonly T[]): T[] {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
