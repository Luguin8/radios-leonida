import { File, Paths } from 'expo-file-system';
import { useSyncExternalStore } from 'react';

// Audios y logos se copian desde la computadora (tools/cargar_radios.mjs).
export type Entry = { audio?: string; image?: string; duration?: number };
type Library = Record<string, Entry>;
/** Reloj de la radio (ver clock.ts) y última radio sintonizada. */
export type RadioState = { shift: number; frozenAt: number | null; station?: string };

const dataFile = new File(Paths.document, 'radios.json');
const stateFile = new File(Paths.document, 'estado.json');
const listeners = new Set<() => void>();
let library: Library = load(dataFile, {});
let state: RadioState = load(stateFile, { shift: 0, frozenAt: null });

function load<T>(file: File, fallback: T): T {
  try {
    return file.exists ? JSON.parse(file.textSync()) : fallback;
  } catch (error) {
    console.warn(`No se pudo leer ${file.name}`, error);
    return fallback;
  }
}

function save(file: File, data: unknown) {
  if (!file.exists) file.create();
  file.write(JSON.stringify(data));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function update(id: string, changes: Partial<Entry>) {
  library = { ...library, [id]: { ...library[id], ...changes } };
  save(dataFile, library);
}

export const getState = () => state;

export function saveState(changes: Partial<RadioState>) {
  state = { ...state, ...changes };
  save(stateFile, state);
}

export const useRadioState = () => useSyncExternalStore(subscribe, getState);

export const getEntry = (id: string): Entry => library[id] ?? {};

/** URI completa de un archivo guardado dentro de la app. */
export const fileUri = (name: string) => new File(Paths.document, name).uri;

export const saveDuration = (id: string, duration: number) => update(id, { duration });

export const useLibrary = () => useSyncExternalStore(subscribe, () => library);
