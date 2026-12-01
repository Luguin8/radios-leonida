import { useIsPlaying } from '@rntp/player';
import { StatusBar } from 'expo-status-bar';
import { memo, useEffect, useRef, useState } from 'react';
import {
  Animated,
  GestureResponderEvent,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { Help } from './src/Help';
import { ImportButton } from './src/ImportButton';
import { Entry, fileUri, useLibrary, useRadioState } from './src/library';
import { getSource, hasAudio, pauseAll, skip, togglePlay, tune } from './src/radio';
import { STATIONS } from './src/stations';
import { nearest } from './src/sync';
import { condensed } from './src/theme';
import { Logo, VISIBLE, Wheel } from './src/Wheel';

const SKIPS = [
  { label: '+30 S', seconds: 30 },
  { label: '+5 MIN', seconds: 300 },
  { label: '+30 MIN', seconds: 1800 },
];
const SIDE_WIDTH = 170; // columnas a los costados de la rueda en horizontal
const SWIPE = 50; // arrastre mínimo para cambiar de radio en el centro

export default function App() {
  const library = useLibrary();
  const playing = useIsPlaying();
  const [showSkips, setShowSkips] = useState(false);
  const [preview, setPreview] = useState<number | null>(null); // radio que se está eligiendo
  const [area, setArea] = useState({ width: 0, height: 0 });
  const radio = useRadioState();
  const { width, height } = useWindowDimensions();
  const barWidth = useRef(1);
  const swipeFrom = useRef(0);
  // Cuánto se arrastró el cuadro grande; animado para no redibujar toda la pantalla.
  const pull = useRef(new Animated.Value(0)).current;

  // El botón cambia al tocarlo, sin esperar la confirmación del reproductor.
  const [expected, setExpected] = useState<boolean | null>(null);
  useEffect(() => setExpected(null), [playing]);
  const on = expected ?? playing;

  const frozen = radio.frozenAt !== null;
  const available = STATIONS.map((s) => hasAudio(s.id));
  // La radio elegida se guarda al instante, sin esperar al reproductor.
  const saved = radio.station && hasAudio(radio.station) ? radio.station : undefined;
  const shownId = saved ?? STATIONS[available.indexOf(true)]?.id;
  // Mientras no haya ningún audio propio se ofrece cargarlos.
  const firstUse = !STATIONS.some((s) => library[s.id]?.audio);
  const tuned = Math.max(0, STATIONS.findIndex((s) => s.id === shownId));
  const index = preview ?? tuned;
  const station = STATIONS[index];
  const source = getSource(station.id);
  const image = library[station.id]?.image;

  const landscape = width > height;
  const room = width - 56 - (landscape ? SIDE_WIDTH * 2 + 48 : 0);
  const tile = Math.floor(Math.min(room / VISIBLE, landscape ? 80 : 120));
  const big = Math.max(0, Math.floor(Math.min(area.width - 48, area.height)));

  function select(target: number) {
    const { id } = STATIONS[target];
    setPreview(null);
    // Elegir la radio actual estando apagada la vuelve a encender.
    if (id !== radio.station || !playing) tune(id);
  }

  /** Radio siguiente o anterior con audio. */
  function move(direction: 1 | -1) {
    const target = nearest(available, index + direction, direction);
    if (target !== null) select(target);
  }

  /** Radio con audio más cercana al punto de la barra que se está tocando. */
  const indexAt = (event: GestureResponderEvent) => {
    const touched = (event.nativeEvent.locationX / barWidth.current) * STATIONS.length - 0.5;
    const [closest] = available
      .flatMap((loaded, i) => (loaded ? [i] : []))
      .sort((a, b) => Math.abs(a - touched) - Math.abs(b - touched));
    return closest ?? index;
  };

  const turnOn = () => {
    setExpected(true);
    return saved ? togglePlay() : tune(station.id);
  };
  const turnOff = () => {
    setExpected(false);
    return togglePlay();
  };
  const freeze = () => {
    setExpected(false);
    pauseAll();
  };

  const actions = (
    <View style={[styles.actions, landscape && styles.actionsColumn]}>
      <Action
        icon="cross"
        label={on ? 'TURN OFF' : 'TURN ON'}
        onPress={on ? turnOff : turnOn}
      />
      <Action
        icon={frozen ? 'play' : 'pause'}
        label={frozen ? 'RESUME' : 'PAUSE ALL'}
        onPress={frozen ? turnOn : freeze}
      />
    </View>
  );

  const info = (
    <View style={styles.info}>
      {/* Adelanto oculto: aparece al mantener apretado el nombre. */}
      <Pressable style={styles.info} onLongPress={() => setShowSkips(!showSkips)}>
        <Text style={styles.name}>{station.name.toUpperCase()}</Text>
        <Text style={styles.detail}>{station.genre.toUpperCase()}</Text>
        <Text style={styles.detail}>
          {!source ? 'SIN AUDIO' : frozen ? 'PAUSA TOTAL' : (source.label?.toUpperCase() ?? ' ')}
        </Text>
      </Pressable>
      {showSkips && (
        <View style={[styles.row, styles.skips]}>
          {SKIPS.map(({ label, seconds }) => (
            <Pressable
              key={label}
              style={({ pressed }) => [styles.skip, pressed && styles.pressed]}
              onPress={() => skip(seconds)}
            >
              <Text style={styles.detail}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );

  // Cuadro grande de la radio. Deslizando el dedo se pasa a la anterior o la siguiente.
  const cover = (
    <View
      style={styles.coverArea}
      onLayout={(event) => setArea(event.nativeEvent.layout)}
      onStartShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(event) => (swipeFrom.current = event.nativeEvent.pageX)}
      onResponderMove={(event) => pull.setValue(event.nativeEvent.pageX - swipeFrom.current)}
      onResponderRelease={(event) => {
        const distance = event.nativeEvent.pageX - swipeFrom.current;
        pull.setValue(0);
        if (Math.abs(distance) > SWIPE) move(distance < 0 ? 1 : -1);
      }}
      onResponderTerminate={() => pull.setValue(0)}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.cover,
          { width: big, height: big, backgroundColor: station.color, transform: [{ translateX: pull }] },
        ]}
      >
        <View style={[styles.fill, styles.centered, !source && styles.empty]}>
          <Preloaded library={library} available={available} current={index} />
          {!image && <Logo station={station} textSize={Math.max(1, Math.floor(big / 6))} />}
        </View>
      </Animated.View>
    </View>
  );

  return (
    <SafeAreaProvider>
      <View style={[styles.screen, { backgroundColor: STATIONS[tuned].color }]}>
        {/* El fondo sigue a la radio sintonizada, no a la que pasa mientras se elige. */}
        <Preloaded library={library} available={available} current={tuned} blur={30} />
        <View style={styles.shade} />
        <StatusBar style="light" />
        <SafeAreaView style={styles.fill}>
          <View style={[styles.hud, landscape && styles.hudLandscape]}>
            <Help style={landscape ? { left: 16 } : { right: 16 }} />
            {!landscape && <Text style={styles.label}>RADIO</Text>}

            <View style={styles.row}>
              {landscape && (
                <View style={[styles.side, styles.sideLeft]}>
                  <Text style={styles.label}>RADIO</Text>
                </View>
              )}
              <Chevron direction={-1} onPress={() => move(-1)} />
              <Wheel
                index={index}
                tile={tile}
                available={available}
                images={STATIONS.map((s) => library[s.id]?.image)}
                onPreview={setPreview}
                onSelect={select}
              />
              <Chevron direction={1} onPress={() => move(1)} />
              {landscape && <View style={styles.side}>{actions}</View>}
            </View>

            {landscape ? (
              <View style={styles.middle}>
                {cover}
                <View style={styles.middleInfo}>{info}</View>
              </View>
            ) : (
              <>
                {info}
                {cover}
              </>
            )}

            <View style={[styles.row, styles.bar]}>
              <Bumper label="L1" onPress={() => move(-1)} />
              {/* Barra deslizable: se arrastra para recorrer las radios. */}
              <View
                style={styles.slider}
                onLayout={(event) => (barWidth.current = event.nativeEvent.layout.width)}
                onStartShouldSetResponder={() => true}
                onResponderTerminationRequest={() => false}
                onResponderGrant={(event) => setPreview(indexAt(event))}
                onResponderMove={(event) => setPreview(indexAt(event))}
                onResponderRelease={(event) => select(indexAt(event))}
                onResponderTerminate={() => setPreview(null)}
              >
                <View style={styles.track} pointerEvents="none">
                  <View
                    style={[
                      styles.thumb,
                      { left: `${(index / STATIONS.length) * 100}%`, width: `${100 / STATIONS.length}%` },
                    ]}
                  />
                </View>
              </View>
              <Bumper label="R1" onPress={() => move(1)} />
            </View>

            {firstUse && <ImportButton label="CARGAR MIS RADIOS" />}

            {!landscape && actions}
          </View>
        </SafeAreaView>
      </View>
    </SafeAreaProvider>
  );
}

type PreloadedProps = {
  library: Record<string, Entry>;
  available: boolean[];
  current: number;
  blur?: number;
};

/**
 * Las imágenes de todas las radios con audio, cargadas desde el principio: cambiar
 * de radio solo muestra la que ya estaba lista.
 */
const Preloaded = memo(
  function Preloaded({ library, available, current, blur }: PreloadedProps) {
    return STATIONS.map((station, i) => {
      const image = library[station.id]?.image;
      if (!image || !(available[i] || i === current)) return null;
      return (
        <Image
          key={station.id}
          source={{ uri: fileUri(image) }}
          blurRadius={blur}
          fadeDuration={0}
          style={[StyleSheet.absoluteFill, styles.picture, i !== current && styles.hidden]}
        />
      );
    });
  },
  (a, b) => a.library === b.library && a.current === b.current && a.available.join() === b.available.join(),
);

/** Botón redondo como los del control, con su texto al lado. */
function Action(props: { icon: 'cross' | 'pause' | 'play'; label: string; onPress: () => void }) {
  const { icon, label, onPress } = props;
  return (
    <Pressable
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      hitSlop={8}
      accessibilityRole="button"
      onPressIn={onPress} // al apoyar el dedo, sin esperar a que se levante
    >
      <View style={styles.circle}>
        {icon === 'cross' && (
          <>
            <View style={[styles.crossLine, { transform: [{ rotate: '45deg' }] }]} />
            <View style={[styles.crossLine, { transform: [{ rotate: '-45deg' }] }]} />
          </>
        )}
        {icon === 'pause' && (
          <View style={styles.pauseIcon}>
            <View style={styles.pauseBar} />
            <View style={styles.pauseBar} />
          </View>
        )}
        {icon === 'play' && <View style={styles.playIcon} />}
      </View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

function Chevron({ direction, onPress }: { direction: 1 | -1; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.chevron, pressed && styles.pressed]}
      hitSlop={12}
      accessibilityLabel={direction === 1 ? 'Siguiente' : 'Anterior'}
      onPressIn={onPress}
    >
      <View style={[styles.arrow, { transform: [{ rotate: direction === 1 ? '45deg' : '-135deg' }] }]} />
    </Pressable>
  );
}

function Bumper({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.bumper, pressed && styles.pressed]}
      hitSlop={12}
      accessibilityRole="button"
      onPressIn={onPress}
    >
      <Text style={styles.bumperText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(5,6,8,0.82)' },
  fill: { flex: 1, width: '100%' },
  centered: { alignItems: 'center', justifyContent: 'center' },
  hud: { flex: 1, alignItems: 'center', paddingTop: 12, paddingBottom: 12, gap: 12 },
  hudLandscape: { paddingTop: 4, paddingBottom: 10, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  label: { ...condensed, fontSize: 20, letterSpacing: 1 },
  empty: { opacity: 0.25 },
  picture: { width: '100%', height: '100%' },
  hidden: { opacity: 0 },
  chevron: { width: 24, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' },
  arrow: { width: 10, height: 10, borderTopWidth: 2, borderRightWidth: 2, borderColor: '#fff' },
  middle: { flex: 1, flexDirection: 'row', alignSelf: 'stretch' },
  middleInfo: { flex: 1, justifyContent: 'center' },
  coverArea: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  cover: { borderWidth: 4, borderColor: '#fff', overflow: 'hidden' },
  bar: { alignSelf: 'stretch', paddingHorizontal: 24, gap: 16 },
  bumper: {
    width: 56,
    height: 40,
    borderRadius: 8,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.5 },
  bumperText: { ...condensed, color: '#111', fontSize: 20, textShadowRadius: 0 },
  slider: { flex: 1, height: 44, justifyContent: 'center' },
  track: { height: 6, backgroundColor: 'rgba(255,255,255,0.25)' },
  thumb: { position: 'absolute', top: -3, bottom: -3, backgroundColor: '#fff' },
  info: { alignItems: 'center', alignSelf: 'stretch', paddingHorizontal: 16, gap: 2 },
  name: { ...condensed, fontSize: 28, textAlign: 'center' },
  detail: { ...condensed, fontSize: 18, textAlign: 'center' },
  side: { width: SIDE_WIDTH, alignItems: 'flex-start' },
  sideLeft: { alignItems: 'flex-end', paddingRight: 8 },
  actions: { flexDirection: 'row', justifyContent: 'space-evenly', alignSelf: 'stretch' },
  actionsColumn: { flexDirection: 'column', alignSelf: 'auto', paddingLeft: 8 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  circle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossLine: { position: 'absolute', width: 22, height: 4, backgroundColor: '#111' },
  pauseIcon: { flexDirection: 'row', gap: 6 },
  pauseBar: { width: 5, height: 18, backgroundColor: '#111' },
  // Triángulo hecho con bordes.
  playIcon: {
    marginLeft: 5,
    borderTopWidth: 10,
    borderBottomWidth: 10,
    borderLeftWidth: 16,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: '#111',
  },
  skips: { gap: 10, marginTop: 8 },
  skip: { borderWidth: 2, borderColor: '#fff', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 14 },
});
