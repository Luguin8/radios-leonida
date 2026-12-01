/** La rueda de logos de arriba: se gira con el dedo y no tiene principio ni fin. */
import { useEffect, useRef } from 'react';
import {
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { fileUri } from './library';
import { Station, STATIONS } from './stations';
import { nearest, wheelDelta } from './sync';
import { condensed } from './theme';

export const VISIBLE = 5; // logos a la vista, con la radio actual en el medio
const SIDE = (VISIBLE - 1) / 2;
const COUNT = STATIONS.length;
// Varias vueltas seguidas: siempre se vuelve a la del medio, que se ve igual.
const LAPS = 5;
const MIDDLE = COUNT * Math.floor(LAPS / 2);
const ITEMS = Array.from({ length: LAPS }, () => STATIONS).flat();

type Props = {
  index: number; // radio que va en el medio
  tile: number;
  available: boolean[];
  images: (string | undefined)[];
  /** Radio que pasa por el medio mientras se gira. */
  onPreview: (index: number) => void;
  onSelect: (index: number) => void;
};

export function Wheel({ index, tile, available, images, onPreview, onSelect }: Props) {
  const list = useRef<ScrollView>(null);
  const position = useRef(MIDDLE + index); // logo que está en el medio
  const spinning = useRef(false); // la está moviendo el dedo (o su impulso)
  const start = useRef(0);

  const scrollTo = (target: number, animated: boolean) =>
    list.current?.scrollTo({ x: (target - SIDE) * tile, animated });
  const centered = (event: NativeSyntheticEvent<NativeScrollEvent>) =>
    Math.round(event.nativeEvent.contentOffset.x / tile) + SIDE;

  /** Parte de la vuelta del medio y avanza `delta` lugares. */
  function turn(from: number, delta: number) {
    const base = MIDDLE + (from % COUNT);
    scrollTo(base, false);
    position.current = base + delta;
    scrollTo(position.current, true);
  }

  // Acompaña los cambios hechos desde afuera (botones, auriculares, barra).
  useEffect(() => {
    const current = position.current % COUNT;
    if (!spinning.current && current !== index) turn(position.current, wheelDelta(current, index, COUNT));
  }, [index]);

  /** Al frenar queda en una radio con audio, siguiendo el sentido del giro. */
  function stop(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (!spinning.current) return;
    spinning.current = false;
    const landed = centered(event);
    const current = landed % COUNT;
    const direction = Math.sign(landed - start.current) as -1 | 0 | 1;
    const target = nearest(available, current, direction);    if (target === null) return;
    let delta = wheelDelta(current, target, COUNT);
    if (direction === 1) delta = (target - current + COUNT) % COUNT;
    if (direction === -1) delta = -((current - target + COUNT) % COUNT);
    turn(landed, delta);
    onSelect(target);
  }

  return (
    <ScrollView
      ref={list}
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={tile}
      scrollEventThrottle={16}
      onContentSizeChange={() => scrollTo(position.current, false)}
      onScrollBeginDrag={(event) => {
        spinning.current = true;
        start.current = centered(event);
      }}
      onScroll={(event) => {
        if (!spinning.current) return;
        const passing = centered(event) % COUNT;
        if (available[passing]) onPreview(passing);
      }}
      onMomentumScrollEnd={stop}
      style={{ width: tile * VISIBLE, flexGrow: 0 }}
    >
      {ITEMS.map((station, place) => {
        const i = place % COUNT;
        return (
          <Pressable
            key={place}
            accessibilityLabel={station.name}
            accessibilityState={{ disabled: !available[i] }}
            style={{ width: tile, height: tile, padding: 3 }}
            onPress={() => available[i] && onSelect(i)}
          >
            <View
              style={[
                styles.logo,
                { backgroundColor: station.color },
                !available[i] && styles.disabled,
                i === index && styles.selected,
              ]}
            >
              <Logo station={station} image={images[i]} textSize={15} />
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** La imagen de la radio o, si no tiene, su nombre. */
export function Logo({ station, image, textSize }: { station: Station; image?: string; textSize: number }) {
  if (image) return <Image source={{ uri: fileUri(image) }} style={styles.picture} />;
  // Una palabra por línea, achicando la letra: así no se cortan.
  return (
    <Text
      style={[styles.text, { fontSize: textSize }]}
      numberOfLines={station.name.split(' ').length}
      adjustsFontSizeToFit
    >
      {station.name.toUpperCase().replaceAll(' ', '\n')}
    </Text>
  );
}

const styles = StyleSheet.create({
  logo: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  disabled: { opacity: 0.25 },
  selected: { borderColor: '#fff' },
  picture: { width: '100%', height: '100%' },
  text: { ...condensed, width: '100%', textAlign: 'center', paddingHorizontal: 3 },
});
