/** Carga desde una carpeta del celular las radios que faltan. Nunca reemplaza ni borra. */
import { StorageAccessFramework } from 'expo-file-system/legacy';

import { addFile, getEntry } from './library';
import { extensionOf, kindOf, stationOf } from './match';
import { STATIONS } from './stations';

const MAX_DEPTH = 2; // subcarpetas que se revisan

/** Nombre del archivo a partir de su dirección ("…/primary%3ARadios%2Fhoney.mp3"). */
const nameOf = (uri: string) => decodeURIComponent(uri).split(/[/:]/).pop() ?? '';

async function filesIn(folder: string, depth = 0): Promise<string[]> {
  const found: string[] = [];
  for (const uri of await StorageAccessFramework.readDirectoryAsync(folder)) {
    if (kindOf(nameOf(uri))) found.push(uri);
    // Lo que no es audio ni imagen puede ser una subcarpeta; si no se puede leer, no lo era.
    else if (depth < MAX_DEPTH) found.push(...(await filesIn(uri, depth + 1).catch(() => [])));
  }
  return found;
}

export type ImportResult = { found: number; added: number };

/** Devuelve null si se canceló la elección de carpeta. */
export async function importFolder(onProgress: (text: string) => void): Promise<ImportResult | null> {
  const access = await StorageAccessFramework.requestDirectoryPermissionsAsync();
  if (!access.granted) return null;

  onProgress('Buscando archivos…');
  const ids = STATIONS.map((s) => s.id);
  const files = (await filesIn(access.directoryUri)).flatMap((uri) => {
    const name = nameOf(uri);
    const id = stationOf(name, ids);
    const kind = kindOf(name);
    return id && kind ? [{ uri, name, id, kind }] : [];
  });

  let added = 0;
  for (const [position, file] of files.entries()) {
    if (getEntry(file.id)[file.kind]) continue; // ya cargado: se deja como está
    onProgress(`Cargando ${position + 1} de ${files.length}…`);
    await addFile(file.id, file.kind, file.uri, extensionOf(file.name));
    added++;
  }
  return { found: files.length, added };
}
