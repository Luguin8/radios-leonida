/**
 * A qué radio pertenece un archivo, según su nombre.
 * Lo usan la app y tools/cargar_radios.mjs, así que no importa nada.
 */
export const EXTENSIONS = {
  audio: ['mp3', 'm4a', 'mp4', 'ogg', 'opus', 'flac', 'wav'],
  image: ['png', 'jpg', 'jpeg', 'webp'],
};
export type Kind = keyof typeof EXTENSIONS;

// Otras formas de escribir algunos nombres.
const ALIASES: Record<string, string[]> = {
  afrobank: ['afro-bank'],
  circoloco: ['circo-loco'],
  worldwide: ['world-wide'],
};

export const extensionOf = (name: string) => name.slice(name.lastIndexOf('.') + 1).toLowerCase();

export function kindOf(name: string): Kind | null {
  const extension = extensionOf(name);
  if (!name.includes('.')) return null;
  if (EXTENSIONS.audio.includes(extension)) return 'audio';
  return EXTENSIONS.image.includes(extension) ? 'image' : null;
}

/** La radio que aparece nombrada en el archivo, como palabras sueltas y con o sin "FM". */
export function stationOf(name: string, ids: string[]): string | null {
  const base = name.slice(0, name.lastIndexOf('.')).toLowerCase();
  if (ids.includes(base)) return base;
  const found = ids.filter((id) =>
    [id, ...(ALIASES[id] ?? [])].some((alias) => {
      const words = alias.split('-').join('[^a-z0-9]*');
      return new RegExp(`(^|[^a-z0-9])${words}([^a-z0-9]*fm)?([^a-z0-9]|$)`).test(base);
    }),
  );
  return found.length === 1 ? found[0] : null;
}
