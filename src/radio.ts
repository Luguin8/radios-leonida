import TrackPlayer, { Event, PlayerCommand, RepeatMode } from '@rntp/player';

import { freezeClock, radioNow, resumeClock, skipClock } from './clock';
import { DEMOS } from './demos';
import { fileUri, getEntry, getState, saveDuration, saveState } from './library';
import { STATIONS } from './stations';
import { livePosition, loopDistance, neighbor, offsetFor } from './sync';

const MAX_DRIFT_SECONDS = 2;

let currentId: string | null = null;
// Cada cambio de radio invalida al anterior (por si se aprieta varias veces seguidas).
let generation = 0;

const activeId = () =>
  currentId ?? TrackPlayer.getActiveMediaItem()?.mediaId ?? getState().station ?? null;
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Si la radio tiene algo para reproducir. */
export const hasAudio = (id: string) => Boolean(getEntry(id).audio) || id in DEMOS;

/** Qué suena en una radio: el audio cargado o, si no hay, el de prueba. */
export function getSource(id: string) {
  const { audio, duration } = getEntry(id);
  if (audio) return { url: fileUri(audio), duration, offset: offsetFor(id), label: undefined };
  const demo = DEMOS[id];
  // Sin desfase: así se nota a oído que las dos pruebas avanzan juntas.
  return demo ? { ...demo, offset: 0 } : null;
}

/** Pide la duración al reproductor y la guarda. Devuelve null si todavía no la sabe. */
function measure(id: string): number | null {
  const { duration } = TrackPlayer.getProgress();
  if (TrackPlayer.getActiveMediaItem()?.mediaId !== id || !(duration > 0)) return null;
  saveDuration(id, duration);
  return duration;
}

/** La primera vez que suena un archivo hay que esperar a que el reproductor sepa cuánto dura. */
async function waitForDuration(id: string, token: number): Promise<number | null> {
  // Máximo ~4 s: Android da 5 s a los botones remotos con la pantalla apagada.
  for (let attempt = 0; attempt < 40 && token === generation; attempt++) {
    const duration = measure(id);
    if (duration) return duration;
    await sleep(100);
  }
  return null;
}

/** Sintoniza una radio en el punto que está "al aire". */
export async function tune(id: string): Promise<void> {
  const station = STATIONS.find((s) => s.id === id);
  const source = getSource(id);
  if (!station || !source) return;

  const token = ++generation;
  currentId = id;
  resumeClock();
  saveState({ station: id });
  const { image } = getEntry(id);
  const item = {
    mediaId: id,
    url: source.url,
    title: station.name,
    artist: source.label ?? station.genre,
    ...(image ? { artworkUrl: fileUri(image) } : {}),
  };

  // El mismo item tres veces: Android solo habilita "siguiente" y "anterior"
  // si hay algo a cada lado. El cambio de radio real lo hace step().
  TrackPlayer.setMediaItems([item, item, item], 1);
  TrackPlayer.setRepeatMode(RepeatMode.One);

  if (source.duration) {
    TrackPlayer.seekTo(livePosition(source.duration, source.offset, radioNow()));
    TrackPlayer.setVolume(1);
    TrackPlayer.play();
    return;
  }

  TrackPlayer.setVolume(0); // en silencio hasta saltar al punto correcto
  TrackPlayer.play();
  const measured = await waitForDuration(id, token);
  if (token !== generation) return;
  if (measured) TrackPlayer.seekTo(livePosition(measured, source.offset, radioNow()));
  TrackPlayer.setVolume(1);
}

/** Siguiente o anterior, salteando las radios sin audio cargado. */
export function step(direction: 1 | -1): Promise<void> {
  const loaded = STATIONS.map((s) => s.id).filter(hasAudio);
  const target = neighbor(loaded, activeId(), direction);
  return target ? tune(target) : Promise.resolve();
}

/** Salta al punto que marca el reloj de la radio, si quedó corrida. */
function seekToLive(): void {
  const id = activeId();
  const source = id ? getSource(id) : null;
  if (!id || !source) return;
  // Si la sintonía no llegó a medir el archivo, se mide ahora.
  const duration = source.duration ?? measure(id);
  if (!duration) return;
  const target = livePosition(duration, source.offset, radioNow());
  if (loopDistance(TrackPlayer.getProgress().position, target, duration) > MAX_DRIFT_SECONDS) {
    TrackPlayer.seekTo(target);
  }
}

/** Antes de sonar: vuelve al vivo, o sigue donde quedó tras una pausa total. */
export function resync(): void {
  resumeClock();
  seekToLive();
}

/** Pausa total: apaga y deja todas las radios detenidas en este punto. */
export function pauseAll(): void {
  freezeClock();
  TrackPlayer.pause();
}

/** Adelanta todas las radios. */
export function skip(seconds: number): void {
  skipClock(seconds);
  seekToLive();
}

export function togglePlay(): Promise<void> {
  if (TrackPlayer.isPlaying()) {
    TrackPlayer.pause();
    return Promise.resolve();
  }
  const id = activeId();
  if (!id) return step(1);
  // Si el reproductor se cerró, no queda item cargado: se sintoniza de nuevo.
  if (TrackPlayer.getActiveMediaItem()?.mediaId !== id) return tune(id);
  resync();
  TrackPlayer.play();
  return Promise.resolve();
}

/** Se ejecuta una sola vez al arrancar, fuera de la interfaz. */
export function playbackSession(): void {
  TrackPlayer.registerRemoteHandlers({
    next: () => step(1),
    previous: () => step(-1),
    play: (command) => {
      // Recién abierta la app no hay nada cargado: se sintoniza la última radio.
      if (!TrackPlayer.getActiveMediaItem()) {
        const id = activeId();
        return id ? tune(id) : step(1);
      }
      resync();
      command.performDefault();
    },
  });
  TrackPlayer.setupPlayer({ android: { wakeMode: 'local', taskRemovedBehavior: 'stop' } });
  TrackPlayer.setCommands({
    capabilities: [PlayerCommand.PlayPause, PlayerCommand.Next, PlayerCommand.Previous],
  });
  TrackPlayer.addEventListener(Event.IsPlayingChanged, ({ playing }) => {
    // El aviso puede llegar tarde, cuando ya se apretó pausa total.
    if (playing && TrackPlayer.isPlaying()) resync();
  });
}
