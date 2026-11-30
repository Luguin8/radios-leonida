import { useActiveMediaItem, useIsPlaying } from '@rntp/player';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { fileUri, getEntry, importFile, Kind, useLibrary } from './src/library';
import { getSource, step, togglePlay, tune } from './src/radio';
import { Station, STATIONS } from './src/stations';

export default function App() {
  const library = useLibrary();
  const activeId = useActiveMediaItem()?.mediaId;
  const playing = useIsPlaying();
  const [busy, setBusy] = useState(false);

  async function load(id: string, kind: Kind) {
    setBusy(true);
    try {
      const imported = await importFile(id, kind);
      // Un audio nuevo se sintoniza; una imagen nueva recarga la radio actual.
      if (imported && (kind === 'audio' || id === activeId)) await tune(id);
    } catch (error) {
      Alert.alert('No se pudo cargar', error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  function openMenu(station: Station) {
    Alert.alert(station.name, station.genre, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Elegir imagen', onPress: () => load(station.id, 'image') },
      {
        text: getEntry(station.id).audio ? 'Cambiar audio' : 'Cargar audio',
        onPress: () => load(station.id, 'audio'),
      },
    ]);
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style="light" />
        <ScrollView contentContainerStyle={styles.grid}>
          {STATIONS.map((station) => {
            const { image } = library[station.id] ?? {};
            const source = getSource(station.id);
            const active = station.id === activeId;
            return (
              <Pressable
                key={station.id}
                style={[
                  styles.tile,
                  { backgroundColor: station.color },
                  !source && styles.empty,
                  active && styles.active,
                ]}
                onPress={() => (source ? tune(station.id) : load(station.id, 'audio'))}
                onLongPress={() => openMenu(station)}
              >
                <ImageBackground
                  source={image ? { uri: fileUri(image) } : undefined}
                  style={styles.fill}
                >
                  <View style={image ? styles.caption : undefined}>
                    <Text style={styles.name}>{station.name}</Text>
                    <Text style={styles.genre}>{source ? (source.label ?? station.genre) : 'Tocá para cargar audio'}</Text>
                  </View>
                </ImageBackground>
              </Pressable>
            );
          })}
          <Text style={styles.hint}>Mantené apretada una radio para cambiar su audio o imagen.</Text>
        </ScrollView>
        <View style={styles.controls}>
          <Control label="⏮" onPress={() => step(-1)} />
          <Control label={playing ? '⏸' : '▶'} onPress={togglePlay} />
          <Control label="⏭" onPress={() => step(1)} />
        </View>
        {busy && (
          <View style={styles.overlay}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.name}>Cargando…</Text>
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Control({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.control} onPress={onPress}>
      <Text style={styles.controlText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0b0b0f' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', padding: 12 },
  tile: {
    width: '48.5%',
    height: 112,
    marginBottom: 10,
    borderRadius: 14,
    borderWidth: 4,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  empty: { opacity: 0.45 },
  active: { borderColor: '#fff' },
  fill: { flex: 1, justifyContent: 'flex-end' },
  caption: { backgroundColor: 'rgba(0,0,0,0.6)' },
  name: { color: '#fff', fontSize: 17, fontWeight: '700', paddingHorizontal: 8 },
  genre: { color: '#e5e5e5', fontSize: 12, paddingHorizontal: 8, paddingBottom: 6 },
  hint: { color: '#777', width: '100%', textAlign: 'center', paddingVertical: 8 },
  controls: { flexDirection: 'row', gap: 10, padding: 12 },
  control: {
    flex: 1,
    height: 84,
    borderRadius: 16,
    backgroundColor: '#23232b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlText: { color: '#fff', fontSize: 34 },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
});
