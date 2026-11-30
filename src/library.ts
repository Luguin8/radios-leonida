import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { useSyncExternalStore } from 'react';

export type Entry = { audio?: string; image?: string; duration?: number };
type Library = Record<string, Entry>;
export type Kind = 'audio' | 'image';

const AUDIO_EXTENSIONS = ['mp3', 'm4a', 'mp4', 'ogg', 'opus', 'flac', 'wav'];
const dataFile = new File(Paths.document, 'radios.json');
const listeners = new Set<() => void>();
let library: Library = load();

function load(): Library {
  try {
    return dataFile.exists ? JSON.parse(dataFile.textSync()) : {};
  } catch (error) {
    console.warn('No se pudo leer radios.json', error);
    return {};
  }
}

function update(id: string, changes: Partial<Entry>) {
  library = { ...library, [id]: { ...library[id], ...changes } };
  if (!dataFile.exists) dataFile.create();
  dataFile.write(JSON.stringify(library));
  listeners.forEach((listener) => listener());
}

export const getEntry = (id: string): Entry => library[id] ?? {};

/** URI completa de un archivo guardado dentro de la app. */
export const fileUri = (name: string) => new File(Paths.document, name).uri;

export const saveDuration = (id: string, duration: number) => update(id, { duration });

export function useLibrary(): Library {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => library
  );
}

/**
 * Abre el selector de archivos y guarda una copia dentro de la app.
 * Devuelve false si se canceló.
 */
export async function importFile(id: string, kind: Kind): Promise<boolean> {
  const result = await DocumentPicker.getDocumentAsync({
    type: `${kind}/*`,
    copyToCacheDirectory: true,
  });
  if (result.canceled) return false;

  const asset = result.assets[0];
  const extension = asset.name.split('.').pop()?.toLowerCase() ?? '';
  const source = new File(asset.uri);

  if (kind === 'audio' && !AUDIO_EXTENSIONS.includes(extension)) {
    source.delete();
    throw new Error(`Formato no soportado (.${extension}). Usá M4A o MP3.`);
  }

  // Nombre propio: evita espacios y caracteres raros en la ruta.
  const name = `${id}-${kind}-${Date.now()}.${extension}`;
  await source.move(new File(Paths.document, name));

  const previous = getEntry(id)[kind];
  update(id, kind === 'audio' ? { audio: name, duration: undefined } : { image: name });
  if (previous) {
    const old = new File(Paths.document, previous);
    if (old.exists) old.delete();
  }
  return true;
}
