# Radios Leonida

Reproductor personal y offline para Android. Cada radio es un audio en bucle que
"sigue al aire" según el reloj: al cambiar, entrás por donde va.

Cómo cargar audios: [INSTRUCCIONES_RADIOS.md](INSTRUCCIONES_RADIOS.md)

## Generar el APK

- **GitHub Actions:** subí el proyecto a un repo en la rama `main`. El workflow `APK`
  publica `radios-leonida.apk` en la sección Releases.
- **EAS (cuenta de Expo):** `npm install` y `npm run apk`.

El APK usa la firma de prueba de Android: sirve para uso propio, no para publicar.

## Desarrollo

`npm run apk:dev` una vez y después `npm start`. No funciona en Expo Go.
`npm test` prueba la sincronización con un reproductor simulado.

- `src/stations.ts`: lista y orden de radios
- `src/sync.ts`: posición "en vivo"
- `src/radio.ts`: reproductor y botones remotos
- `src/library.ts`: archivos cargados
- `src/demos.ts`: audios de prueba

`@rntp/player` es gratuita solo para uso personal.
