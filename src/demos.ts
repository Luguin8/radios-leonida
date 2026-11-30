/**
 * Audios de prueba: voces que cuentan del 1 al 100, un número cada 2 s.
 * Suenan mientras la radio no tenga un audio propio cargado. Los dos van
 * alineados: al cambiar de uno a otro, el conteo tiene que seguir de largo.
 */
export const DEMOS: Record<string, { url: number; duration: number; label: string }> = {
  vcrr: { url: require('../assets/test/hombre.m4a'), duration: 200, label: 'Prueba: voz de hombre' },
  'dirty-south': { url: require('../assets/test/mujer.m4a'), duration: 200, label: 'Prueba: voz de mujer' },
};
