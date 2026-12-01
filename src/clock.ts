/**
 * Reloj de la radio. Avanza igual que el real, salvo por la pausa total
 * (que lo detiene) y el adelanto manual. Se guarda en el celular, así que
 * sobrevive a cerrar la app. Vale para todas las radios a la vez.
 */
import { getState, saveState } from './library';

/** Hora que usan las radios para saber qué está "al aire", en milisegundos. */
export function radioNow(nowMs = Date.now()): number {
  const { shift, frozenAt } = getState();
  return (frozenAt ?? nowMs) - shift;
}

export function freezeClock(): void {
  if (getState().frozenAt === null) saveState({ frozenAt: Date.now() });
}

/** Sigue desde donde se había detenido. */
export function resumeClock(): void {
  const { shift, frozenAt } = getState();
  if (frozenAt !== null) saveState({ shift: shift + Date.now() - frozenAt, frozenAt: null });
}

export function skipClock(seconds: number): void {
  saveState({ shift: getState().shift - seconds * 1000 });
}
