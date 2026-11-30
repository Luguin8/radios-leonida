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
for (const name of ['sync', 'stations', 'radio']) {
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
  for (const [command, expected] of [['next', 'dirty-south'], ['next', 'honey'], ['next', 'worldwide'], ['next', 'vcrr'], ['previous', 'worldwide']]) {
    await state.handlers[command]();
    assert.equal(state.queue[1].mediaId, expected);
  }
  close(state.position, live('worldwide'));
});

test('apretar dos veces seguidas deja la última radio', async () => {
  reset();
  await radio.tune('dirty-south');
  await Promise.all([radio.step(1), radio.step(1)]);
  assert.equal(state.queue[1].mediaId, 'worldwide');
  assert.equal(library.entries.honey.duration, undefined);
  assert.equal(state.volume, 1);
  close(state.position, live('worldwide'));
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
