import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';

import { importFolder, ImportResult } from './importFolder';
import { condensed } from './theme';

let running = false; // una sola carga a la vez, aunque haya dos botones

function summary({ found, added }: ImportResult) {
  if (added) return added === 1 ? 'Se agregó 1 archivo.' : `Se agregaron ${added} archivos.`;
  if (found) return 'Esas radios ya estaban cargadas.';
  return (
    'No encontré archivos con nombres de radios. Ponelos en una carpeta propia ' +
    '(por ejemplo, Descargas/Radios) y elegí esa carpeta.'
  );
}

export function ImportButton({ label }: { label: string }) {
  const [progress, setProgress] = useState<string | null>(null);

  async function run() {
    if (running) return;
    running = true;
    try {
      const result = await importFolder(setProgress);
      if (result) Alert.alert('Radios', summary(result));
    } catch (error) {
      Alert.alert('No se pudo cargar', error instanceof Error ? error.message : String(error));
    } finally {
      running = false;
      setProgress(null);
    }
  }

  return (
    <Pressable
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      accessibilityRole="button"
      disabled={progress !== null}
      onPress={run}
    >
      <Text style={styles.label}>{progress ?? label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'center',
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 18,
  },
  pressed: { opacity: 0.5 },
  label: { ...condensed, fontSize: 18, letterSpacing: 1 },
});
