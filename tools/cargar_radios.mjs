// Copia audios y logos desde la computadora a la app, por USB.
// Uso: node tools/cargar_radios.mjs <carpeta>   (incluye subcarpetas)
// La radio se reconoce por el nombre del archivo (vcrr.png, "GTA 6 - Honey FM.mp3"…).
// Necesita instalada la versión de desarrollo; después se puede instalar el APK
// encima sin perder nada. Ver AUDIOS.md.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PKG = 'com.luguin8.radiosleonida';
const KINDS = {
  audio: ['.mp3', '.m4a', '.mp4', '.ogg', '.opus', '.flac', '.wav'],
  image: ['.png', '.jpg', '.jpeg', '.webp'],
};
// Otras formas de escribir algunos nombres.
const ALIASES = { afrobank: ['afro-bank'], circoloco: ['circo-loco'], worldwide: ['world-wide'] };

const sdk = process.env.ANDROID_HOME ?? 'C:/Android/Sdk';
const local = path.join(sdk, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
const ADB = fs.existsSync(local) ? local : 'adb';
const adb = (args, options) => execFileSync(ADB, args, { encoding: 'utf8', ...options });
/** Ejecuta un comando dentro de la carpeta privada de la app. */
const inApp = (command, options) => adb(['exec-in', `run-as ${PKG} sh -c '${command}'`], options);
const read = (command) => adb(['shell', `run-as ${PKG} sh -c '${command}'`]).trim();
const sizeOf = (name) => Number(read(`stat -c %s files/${name} 2>/dev/null || echo -1`));
const mb = (bytes) => `${(bytes / 1e6).toFixed(1)} MB`;

const folder = process.argv[2];
if (!folder) throw new Error('Falta la carpeta: node tools/cargar_radios.mjs <carpeta>');

const stationsFile = new URL('../src/stations.ts', import.meta.url);
const ids = [...fs.readFileSync(stationsFile, 'utf8').matchAll(/id: '([^']+)'/g)].map((m) => m[1]);

/** La radio que aparece nombrada en el archivo, como palabras sueltas y con o sin "FM". */
function stationOf(file) {
  const name = path.parse(file).name.toLowerCase();
  if (ids.includes(name)) return name;
  const found = ids.filter((id) =>
    [id, ...(ALIASES[id] ?? [])].some((alias) => {
      const words = alias.split('-').join('[^a-z0-9]*');
      return new RegExp(`(^|[^a-z0-9])${words}([^a-z0-9]*fm)?([^a-z0-9]|$)`).test(name);
    }),
  );
  return found.length === 1 ? found[0] : null;
}

const matches = [];
for (const file of fs.readdirSync(folder, { recursive: true })) {
  const extension = path.extname(file).toLowerCase();
  const kind = Object.keys(KINDS).find((k) => KINDS[k].includes(extension));
  if (!kind) continue;
  const id = stationOf(file);
  const repeated = matches.find((m) => m.id === id && m.kind === kind);
  if (!id) console.log(`Se saltea ${file}: no reconozco la radio.`);
  else if (repeated) throw new Error(`Hay dos archivos para ${id}: ${repeated.file} y ${file}`);
  else matches.push({ file, id, kind, extension, size: fs.statSync(path.join(folder, file)).size });
}
if (matches.length === 0) throw new Error(`Nada para cargar. Radios: ${ids.join(', ')}`);

if (adb(['shell', `run-as ${PKG} id 2>&1 || true`]).includes('not debuggable')) {
  throw new Error('Instalá primero la versión de desarrollo (ver AUDIOS.md).');
}
adb(['shell', `am force-stop ${PKG}`]); // la app no tiene que estar escribiendo
adb(['shell', `run-as ${PKG} mkdir -p files`]);
const library = JSON.parse(read('cat files/radios.json 2>/dev/null || true') || '{}');
const save = () => inApp('cat > files/radios.json', { input: JSON.stringify(library) });

const pending = matches.filter(({ id, kind, size }) => !library[id]?.[kind] || sizeOf(library[id][kind]) !== size);
const needed = pending.reduce((total, m) => total + m.size, 0);
const free = Number(adb(['shell', 'df -k /data']).trim().split('\n').pop().split(/\s+/)[3]) * 1024;
if (needed > free) throw new Error(`No entra: hacen falta ${mb(needed)} y hay ${mb(free)} libres.`);

/** adb vuelve antes de que el celular termine de escribir: se espera el tamaño final. */
async function arrived(name, size) {
  for (let last = -1, still = 0; still < 10; ) {
    const copied = sizeOf(name);
    if (copied === size) return true;
    still = copied === last ? still + 1 : 0;
    last = copied;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return false;
}

for (const { file, id, kind, extension, size } of pending) {
  const name = `${id}-${kind}-${Date.now()}${extension}`;
  console.log(`${file} → ${id} (${mb(size)})`);
  const input = fs.openSync(path.join(folder, file), 'r');
  inApp(`cat > files/${name}`, { stdio: [input, 'pipe', 'inherit'] });
  fs.closeSync(input);
  if (!(await arrived(name, size))) {
    read(`rm -f files/${name}`);
    throw new Error(`Copia incompleta de ${file}. Volvé a ejecutar el programa.`);
  }

  const previous = library[id]?.[kind];
  // Un audio nuevo se vuelve a medir la primera vez que suena.
  library[id] = { ...library[id], [kind]: name, ...(kind === 'audio' ? { duration: undefined } : {}) };
  save();
  if (previous) read(`rm -f files/${previous}`);
}
console.log(`Listo: ${pending.length} archivos copiados, ${matches.length - pending.length} ya estaban.`);
