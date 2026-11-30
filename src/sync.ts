/**
 * La "emisión en vivo": cada radio es un archivo en bucle cuyo punto actual
 * depende solo del reloj. Así todas avanzan a la vez sin estar sonando.
 */

/** Desfase fijo por radio, para que no empiecen todas en el mismo minuto. */
export function offsetFor(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  }
  return (hash >>> 0) % 86400;
}

/** Segundo del archivo que "está al aire" en este momento. */
export function livePosition(duration: number, offset: number, nowMs = Date.now()): number {
  return (nowMs / 1000 + offset) % duration;
}

/** Distancia entre dos puntos de un bucle (el final y el principio están pegados). */
export function loopDistance(a: number, b: number, duration: number): number {
  const diff = Math.abs(a - b) % duration;
  return Math.min(diff, duration - diff);
}

/** Radio siguiente (+1) o anterior (-1), dando la vuelta en los extremos. */
export function neighbor(ids: string[], current: string | null, direction: 1 | -1): string | null {
  if (ids.length === 0) return null;
  const index = current ? ids.indexOf(current) : -1;
  if (index === -1) return direction === 1 ? ids[0] : ids[ids.length - 1];
  return ids[(index + direction + ids.length) % ids.length];
}
