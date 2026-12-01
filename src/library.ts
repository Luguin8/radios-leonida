import { File, Paths } from 'expo-file-system';
import { copyAsync } from 'expo-file-system/legacy';
import { useSyncExternalStore } from 'react';

// Audios y logos se cargan desde una carpeta (importFolder.ts) o desde la computadora
// (tools/cargar_radios.mjs).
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

const uris = new Map<string, string>();

/** URI completa de un archivo guardado dentro de la app. Se recuerda: se pide en cada redibujo. */
export function fileUri(name: string): string {
  let uri = uris.get(name);
  if (!uri) uris.set(name, (uri = new File(Paths.document, name).uri));
  return uri;
}

export const saveDuration = (id: string, duration: number) => update(id, { duration });

export const useLibrary = () => useSyncExternalStore(subscribe, () => library);

/** Guarda dentro de la app una copia de un audio o un logo. */
export async function addFile(id: string, kind: 'audio' | 'image', from: string, extension: string) {
  // Nombre propio: evita espacios y caracteres raros en la ruta.
  const name = `${id}-${kind}-${Date.now()}.${extension}`;
  const target = new File(Paths.document, name);
  try {
    await copyAsync({ from, to: target.uri });
  } catch (error) {
    if (target.exists) target.delete();
    throw error;
  }
  update(id, { [kind]: name });
}
