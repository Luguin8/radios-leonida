import { Platform } from 'react-native';

/** Letra angosta y blanca, parecida a la del juego. */
export const condensed = {
  fontFamily: Platform.select({ ios: 'AvenirNextCondensed-Bold', default: 'sans-serif-condensed' }),
  fontWeight: '700',
  color: '#fff',
  textShadowColor: 'rgba(0,0,0,0.6)',
  textShadowRadius: 4,
} as const;
