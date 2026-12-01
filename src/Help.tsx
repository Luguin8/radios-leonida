/** Botón chico de información y la ficha que explica los controles. */
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ImportButton } from './ImportButton';
import { condensed } from './theme';

const CONTROLS = [
  ['TURN OFF / TURN ON', 'Apaga y prende. Las radios siguen al aire: al volver entrás por donde van.'],
  ['PAUSE ALL / RESUME', 'Pausa total: todas las radios quedan detenidas y siguen desde ese punto, aunque cierres la app.'],
  ['L1 / R1', 'Radio anterior y siguiente.'],
  ['RUEDA DE ARRIBA', 'Giralá con el dedo o tocá un logo. No tiene principio ni fin.'],
  ['IMAGEN GRANDE', 'Deslizá a la izquierda o a la derecha para cambiar de radio.'],
  ['BARRA DE ABAJO', 'Arrastrala para ir directo a cualquier radio.'],
  ['ADELANTAR', 'Mantené apretado el nombre de la radio: +30 s, +5 min o +30 min. Adelanta todas.'],
  ['LOGOS APAGADOS', 'Esas radios no tienen audio y se saltean.'],
  [
    'AGREGAR RADIOS',
    'Elegí una carpeta con audios y logos que nombren a cada radio. Solo suma los que faltan: nunca cambia ni borra.',
  ],
  [
    'AURICULARES Y PANTALLA BLOQUEADA',
    'Play y pausa prenden y apagan. Siguiente y anterior cambian de radio (en muchos auriculares: doble y triple toque).',
  ],
];

export function Help({ style }: { style?: StyleProp<ViewStyle> }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Pressable
        style={[styles.button, style]}
        hitSlop={14}
        accessibilityRole="button"
        accessibilityLabel="Información"
        onPress={() => setOpen(true)}
      >
        <Text style={styles.letter}>i</Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={close}
        supportedOrientations={['portrait', 'landscape']}
      >
        <SafeAreaView style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} />
          <View style={styles.panel}>
            <ScrollView contentContainerStyle={styles.list}>
              {CONTROLS.map(([title, text]) => (
                <View key={title}>
                  <Text style={styles.title}>{title}</Text>
                  <Text style={styles.text}>{text}</Text>
                </View>
              ))}
              <ImportButton label="AGREGAR RADIOS" />
            </ScrollView>
            <Pressable style={styles.close} onPress={close}>
              <Text style={styles.title}>CERRAR</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    top: 12,
    zIndex: 1,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.8,
  },
  letter: { ...condensed, fontSize: 14, lineHeight: 18 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', padding: 24 },
  panel: { maxHeight: '100%', alignSelf: 'center', width: '100%', maxWidth: 480, backgroundColor: '#16161c' },
  list: { padding: 20, gap: 14 },
  title: { ...condensed, fontSize: 18, letterSpacing: 1 },
  text: { ...condensed, fontWeight: '400', color: '#d0d0d0', fontSize: 16 },
  close: { alignItems: 'center', padding: 16, borderTopWidth: 1, borderTopColor: '#33333c' },
});
