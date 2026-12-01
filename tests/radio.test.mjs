// Compila src/ y lo ejecuta contra un reproductor y un almacenamiento simulados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'radios-'));
for (const name of ['sync', 'stations', 'clock', 'radio']) {
  const source = fs.readFileSync(new URL(`../src/${name}.ts`, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  fs.writeFileSync(path.join(out, `${name}.js`), outputText);
}
fs.writeFileSync(path.join(out, 'library.js'), `
  exports.entries = {};
  exports.getEntry = (id) => exports.entries[id] ?? {};
  exports.fileUri = (name) => 'file:///docs/' + name;
  exports.saveDuration = (id, duration) => { exports.entries[id] = { ...exports.entries[id], duration }; };
  exports.radioState = { shift: 0, frozenAt: null };
  exports.getState = () => exports.radioState;
  exports.saveState = (changes) => { exports.radioState = { ...exports.radioState, ...changes }; };
`);
fs.mkdirSync(path.join(out, 'node_modules/@rntp/player'), { recursive: true });
fs.writeFileSync(path.join(out, 'node_modules/@rntp/player/index.js'), `
  exports.__esModule = true;
  const s = (exports.state = { queue: [], index: 0, position: 0, duration: 0, playing: false, volume: 1, fileDuration: 3600, handlers: null, listeners: {} });
  exports.default = {
    setMediaItems: (q, i) => { s.queue = q; s.index = i; s.position = 0; s.duration = 0; setTimeout(() => (s.duration = s.fileDuration), 150); },
    setRepeatMode: (m) => (s.repeat = m),
    seekTo: (p) => (s.position = p),
    play: () => (s.playing = true), pause: () => (s.playing = false), isPlaying: () => s.playing,
    setVolume: (v) => (s.volume = v),
    getProgress: () => ({ position: s.position, duration: s.duration }),
    getActiveMediaItem: () => s.queue[s.index] ?? null,
    registerRemoteHandlers: (h) => (s.handlers = h),
    setupPlayer: () => {}, setCommands: (c) => (s.commands = c),
    addEventListener: (e, f) => (s.listeners[e] = f),
  };
  exports.Event = { IsPlayingChanged: 'playing' };
  exports.PlayerCommand = { PlayPause: 'playPause', Next: 'next', Previous: 'previous' };
  exports.RepeatMode = { One: 'one' };
`);
fs.writeFileSync(path.join(out, 'demos.js'), `
  exports.DEMOS = {
    vcrr: { url: 1, duration: 200, label: 'hombre' },
    'dirty-south': { url: 2, duration: 200, label: 'mujer' },
  };
`);
const load = (name) => require(path.join(out, name));
const { state } = load('node_modules/@rntp/player/index.js');
const library = load('library.js');
const sync = load('sync.js');
const radio = load('radio.js');
radio.playbackSession();

const close = (a, b, d = 3600) => assert.ok(sync.loopDistance(a, b, d) < 1, `${a} vs ${b}`);
const live = (id) => sync.livePosition(3600, sync.offsetFor(id));
const reset = () => {
  library.entries = Object.fromEntries(['vcrr', 'honey', 'worldwide'].map((id) => [id, { audio: `${id}.m4a` }]));
  library.radioState = { shift: 0, frozenAt: null };
};

test('la posición en vivo avanza con el reloj y da la vuelta', () => {
  const start = sync.livePosition(3600, 50, 0);
  close(sync.livePosition(3600, 50, 90_000), start + 90);
  close(sync.livePosition(3600, 50, 3_600_000), start);
  assert.equal(sync.loopDistance(1, 3599, 3600), 2);
});

test('pruebas: hombre y mujer suenan en el mismo punto y siguen de largo', async (t) => {
  library.entries = {};
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000_000_000 });
  await radio.tune('vcrr');
  const first = state.position;
  assert.equal(state.queue[1].url, 1);
  t.mock.timers.tick(17_000);
  await state.handlers.next();
  assert.equal(state.queue[1].url, 2);
  close(state.position, (first + 17) % 200, 200);
  t.mock.timers.tick(9_000);
  await state.handlers.next();
  assert.equal(state.queue[1].url, 1);
  close(state.position, (first + 26) % 200, 200);
});

test('un audio cargado reemplaza al de prueba', async () => {
  reset();
  await radio.tune('vcrr');
  assert.equal(state.queue[1].url, 'file:///docs/vcrr.m4a');
});

test('primera sintonía: mide la duración, salta al vivo y recupera el volumen', async () => {
  reset();
  await radio.tune('honey');
  assert.equal(library.entries.honey.duration, 3600);
  close(state.position, live('honey'));
  assert.equal(state.volume, 1);
  assert.equal(state.queue.length, 3);
  assert.equal(state.index, 1);
  assert.equal(state.repeat, 'one');
});

test('siguiente y anterior saltean radios vacías y dan la vuelta', async () => {
  reset();
  await radio.tune('vcrr');
  // dirty-south entra por su audio de prueba
  for (const [command, expected] of [['next', 'worldwide'], ['next', 'dirty-south'], ['next', 'honey'], ['next', 'vcrr'], ['previous', 'honey']]) {
    await state.handlers[command]();
    assert.equal(state.queue[1].mediaId, expected);
  }
  close(state.position, live('honey'));
});

test('apretar dos veces seguidas deja la última radio', async () => {
  reset();
  await radio.tune('dirty-south');
  await Promise.all([radio.step(1), radio.step(1)]);
  assert.equal(state.queue[1].mediaId, 'vcrr');
  assert.equal(library.entries.honey.duration, undefined);
  assert.equal(state.volume, 1);
  close(state.position, live('vcrr'));
});

test('reanudar vuelve al vivo', async () => {
  reset();
  await radio.tune('worldwide');
  state.position = (state.position + 600) % 3600;
  let performed = false;
  state.handlers.play({ performDefault: () => (performed = true) });
  close(state.position, live('worldwide'));
  assert.ok(performed);
});

test('después de una interrupción se resincroniza sola', () => {
  state.position = 0;
  state.listeners.playing({ playing: true });
  close(state.position, live('worldwide'));
});

test('si el archivo tardó en abrir, la duración se mide al empezar a sonar', async () => {
  reset();
  await radio.tune('honey');
  delete library.entries.honey.duration;
  state.position = 0;
  state.listeners.playing({ playing: true });
  assert.equal(library.entries.honey.duration, 3600);
  close(state.position, live('honey'));
});

const START = 1_000_000_000_000;

test('pausa total: todas las radios quedan detenidas y siguen desde ahí', async (t) => {
  reset();
  t.mock.timers.enable({ apis: ['Date'], now: START });
  await radio.tune('honey');
  const stopped = state.position;
  radio.pauseAll();
  assert.equal(state.playing, false);

  t.mock.timers.tick(7_700_000);
  state.position = 0;
  await radio.togglePlay();
  assert.equal(state.playing, true);
  close(state.position, stopped);

  // las que no estaban sonando tampoco avanzaron
  radio.pauseAll();
  t.mock.timers.tick(100_000);
  await radio.tune('vcrr');
  close(state.position, sync.livePosition(3600, sync.offsetFor('vcrr'), START));
});

test('pausa total: el botón de los auriculares sigue donde quedó', async (t) => {
  reset();
  t.mock.timers.enable({ apis: ['Date'], now: START });
  await radio.tune('honey');
  const stopped = state.position;
  radio.pauseAll();
  // un aviso atrasado de "está sonando" no la deshace
  state.listeners.playing({ playing: true });
  assert.notEqual(library.radioState.frozenAt, null);

  t.mock.timers.tick(500_000);
  state.position = 0;
  state.handlers.play({ performDefault: () => (state.playing = true) });
  close(state.position, stopped);
  assert.equal(library.radioState.frozenAt, null);
});

test('adelantar mueve la radio, también en pausa total', async (t) => {
  reset();
  t.mock.timers.enable({ apis: ['Date'], now: START });
  await radio.tune('honey');
  const before = state.position;
  radio.skip(300);
  close(state.position, (before + 300) % 3600);

  radio.pauseAll();
  radio.skip(30);
  assert.equal(state.playing, false);
  close(state.position, (before + 330) % 3600);
});

test('rueda: las radios sin audio se saltean en el sentido del giro', () => {
  const available = [true, false, false, true, false];
  assert.equal(sync.nearest(available, 1, 1), 3);
  assert.equal(sync.nearest(available, 2, -1), 0);
  assert.equal(sync.nearest(available, 4, 1), 0); // da la vuelta
  assert.equal(sync.nearest(available, 2, 0), 3);
  assert.equal(sync.nearest([false, false], 0, 0), null);
  assert.equal(sync.wheelDelta(21, 0, 22), 1);
  assert.equal(sync.wheelDelta(0, 21, 22), -1);
});

test('auriculares sin nada cargado: play sintoniza la última radio', async () => {
  reset();
  state.queue = [];
  state.playing = false;
  library.radioState = { shift: 0, frozenAt: Date.now() - 60_000, station: 'honey' };
  // como recién abierta: módulo nuevo, sin radio actual en memoria
  delete require.cache[require.resolve(path.join(out, 'radio.js'))];
  load('radio').playbackSession();
  await state.handlers.play({ performDefault: () => assert.fail('no hay nada que reanudar') });
  assert.equal(state.queue[1].mediaId, 'honey');
  assert.equal(state.playing, true);
  assert.equal(library.radioState.frozenAt, null);
});

// ---- carga de archivos ----
const compile = (name) => {
  const source = fs.readFileSync(new URL(`../src/${name}.ts`, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  fs.writeFileSync(path.join(out, `${name}.js`), outputText);
};
compile('match');
compile('importFolder');
const { stationOf, kindOf } = load('match');
const ids = load('stations').STATIONS.map((s) => s.id);

test('reconoce la radio por el nombre del archivo', () => {
  for (const [name, id] of [
    ['flashfm.mp3', 'flash'],
    ['GTA 6_ COCOTEO FM – RADIO COMPLETA [BUsU9OE23mM].mp3', 'cocoteo'],
    ['GTA 6_ LA OLA FM – RADIO COMPLETA.mp3', 'la-ola'],
    ['Dirty South Classics - GTA VI Full Radio (Trina).mp3', 'dirty-south'],
    ['GTA 6 - Emotion 98.3 ｜ Full Radio Station.mp3', 'emotion'],
    ['GTA 6： VICE CITY FM – RADIO COMPLETA.mp3', 'vice-city'],
    ['WorldWide FM Radio - GTA VI Soundtrack.mp3', 'worldwide'],
    ['Afro Bank FM.m4a', 'afrobank'],
    ['vcrr.png', 'vcrr'],
    ['una canción cualquiera.mp3', null],
    ['Flash FM y Honey FM.mp3', null],
  ]) {
    assert.equal(stationOf(name, ids), id, name);
  }
  assert.equal(kindOf('a.MP3'), 'audio');
  assert.equal(kindOf('a.webp'), 'image');
  assert.equal(kindOf('mp3'), null);
});

fs.mkdirSync(path.join(out, 'node_modules/expo-file-system'), { recursive: true });
fs.writeFileSync(path.join(out, 'node_modules/expo-file-system/legacy.js'), `
  const tree = (exports.tree = {});
  exports.StorageAccessFramework = {
    requestDirectoryPermissionsAsync: async () => ({ granted: true, directoryUri: 'root' }),
    readDirectoryAsync: async (uri) => { if (!tree[uri]) throw new Error('no es carpeta'); return tree[uri]; },
  };
`);

test('carga desde carpeta: solo agrega lo que falta, sin reemplazar', async () => {
  const { tree } = load('node_modules/expo-file-system/legacy.js');
  const doc = (file) => `content://x/tree/primary%3ARadios/document/primary%3ARadios%2F${encodeURIComponent(file)}`;
  Object.assign(tree, {
    root: [doc('Honey FM.mp3'), doc('flashfm.mp3'), doc('notas.txt'), doc('Logos')],
    [doc('Logos')]: [doc('Logos/honey.png'), doc('Logos/flash.png')],
  });
  library.entries = { honey: { audio: 'ya-estaba.mp3' } };
  const added = [];
  library.addFile = async (id, kind, from, extension) => {
    added.push(`${id} ${kind} ${extension}`);
    library.entries[id] = { ...library.entries[id], [kind]: 'nuevo' };
  };
  const result = await load('importFolder').importFolder(() => {});
  assert.deepEqual(result, { found: 4, added: 3 });
  assert.deepEqual(added.sort(), ['flash audio mp3', 'flash image png', 'honey image png']);
  assert.equal(library.entries.honey.audio, 'ya-estaba.mp3');
});
