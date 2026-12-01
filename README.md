<p align="center">
  <img src="assets/icon.png" width="128" alt="Radios Leonida">
</p>

<h1 align="center">Radios Leonida</h1>

<p align="center">
  Radio personal y <b>sin conexión</b> para Android, con la interfaz de la radio de un juego.<br>
  <a href="https://github.com/Luguin8/radios-leonida/releases/latest/download/radios-leonida.apk"><b>Descargar el APK</b></a>
  · <a href="#english">English</a>
</p>

## Qué hace

- **Radio de verdad:** cada emisora es un audio en bucle que sigue al aire según el reloj.
  Al volver, o al cambiar de radio, entrás por donde va, aunque hayas cerrado la app.
- **Se maneja sin mirar:** cambia de radio desde la pantalla bloqueada y los auriculares.
- **Rueda de 22 radios** sin principio ni fin, cuadro grande deslizable, **L1 / R1** y barra.
- **Pausa total:** detiene todas las radios y después sigue desde ese punto.
- **Adelanto oculto:** +30 s, +5 min o +30 min manteniendo apretado el nombre.
- Vertical y horizontal. Sin cuentas ni anuncios, y **sin permiso de internet**.

## Instalar

1. En el celular, [descargá `radios-leonida.apk`](https://github.com/Luguin8/radios-leonida/releases/latest/download/radios-leonida.apk).
2. Abrilo y permití instalar apps de esa fuente. En Samsung puede hacer falta desactivar
   **Ajustes → Seguridad y privacidad → Bloqueador automático**.
3. Listo: no necesita computadora ni servidor.

**Actualizar:** instalá el APK nuevo encima. **No desinstales** la app: se borrarían los audios.

### Cargar tus radios

El APK **no incluye audios ni logos**. Recién instalado trae dos audios de prueba (un
conteo en VCRR y Dirty South Classics).

1. Poné tus audios (y logos, si querés) en una carpeta del celular, por ejemplo
   `Descargas/Radios`. Cada archivo tiene que nombrar a su radio: `Honey FM.mp3`, `honey.png`.
2. En la app, tocá **CARGAR MIS RADIOS** (o el botón **i** → **AGREGAR RADIOS**).
3. Elegí la carpeta y aceptá el permiso.

La app copia lo que falte y nunca cambia ni borra lo que ya cargaste. Después podés borrar
la carpeta. Nombres, formatos y otras formas de cargarlos: [AUDIOS.md](AUDIOS.md).

### Seguridad

- La app publicada no tiene permiso de internet y no recopila datos. Solo lee la carpeta
  que elegís.
- El APK se firma con la clave de prueba de React Native, que es pública. **Instalá
  únicamente los APK de las [releases de este repositorio](https://github.com/Luguin8/radios-leonida/releases)**:
  otro APK firmado con esa clave podría instalarse encima y leer los datos de la app.

## Controles

| Control | Qué hace |
|---|---|
| **TURN OFF / TURN ON** | Apaga y prende. Las radios siguen al aire. |
| **PAUSE ALL / RESUME** | Detiene todas las radios y sigue desde ese punto. |
| **L1 / R1**, flechas | Radio anterior y siguiente. |
| Rueda de arriba | Se gira con el dedo o se toca un logo. |
| Imagen grande | Deslizar a un lado cambia de radio. |
| Barra de abajo | Arrastrar recorre todas las radios. |
| Nombre (mantener apretado) | Adelantar. |
| Auriculares | Play/pausa, siguiente y anterior. |

Más detalles y problemas comunes: [INSTRUCCIONES_RADIOS.md](INSTRUCCIONES_RADIOS.md).
La app muestra esta ayuda en el botón **i**.

## Desarrollo

Expo SDK 55, React Native 0.83, TypeScript y [`@rntp/player`](https://rntp.dev) v5.
No funciona en Expo Go. Hace falta Node 22.18 o superior, JDK 17 y el SDK de Android.

```bash
npm ci
npm run typecheck
npm test                  # sincronización y controles, con un reproductor simulado
npx expo run:android      # versión de desarrollo en el celular
npm start                 # recarga en caliente
```

La versión de desarrollo es bastante más lenta que el APK publicado. Para medir la
fluidez usá `npx expo run:android --variant release`.

Cada push a `main` compila el APK en GitHub Actions y publica una
[release](https://github.com/Luguin8/radios-leonida/releases) con él.

| Archivo | Contenido |
|---|---|
| `App.tsx` | Pantalla principal |
| `src/Wheel.tsx` | Rueda de logos |
| `src/Help.tsx` | Ficha de controles |
| `src/stations.ts` | Lista y orden de radios |
| `src/radio.ts` | Reproductor y botones remotos |
| `src/sync.ts` | Posición "en vivo" y recorrido de la rueda |
| `src/clock.ts` | Reloj de la radio (pausa total y adelanto) |
| `src/library.ts` | Archivos y estado guardados |
| `src/importFolder.ts`, `src/ImportButton.tsx` | Carga desde una carpeta del celular |
| `src/match.ts` | Reconoce la radio por el nombre del archivo |
| `plugins/offline.js` | Quita el permiso de internet en la versión publicada |
| `src/demos.ts` | Audios de prueba |
| `tools/cargar_radios.mjs` | Copia audios y logos desde la computadora |
| `tools/generar_logo.py` | Dibuja los íconos |

## Aviso

Proyecto personal de un aficionado, sin relación con Rockstar Games ni Take-Two
Interactive. Los nombres de las radios pertenecen a sus dueños. El repositorio no incluye
música ni logos: cada persona es responsable de los archivos que carga.

## Licencia

El código es [MIT](LICENSE). No cubre la música, los logos ni los nombres de las radios.
La librería de audio, [`@rntp/player`](https://rntp.dev), tiene su propia licencia: es
gratuita solo para uso personal o educativo.

## English

Personal, **offline** radio app for Android with an in-game style radio interface (no
internet permission, no tracking). Each
station is a looping local audio file that stays "on air" following the clock, so tuning
back in lands wherever the broadcast is by now. Works from the lock screen and headset
buttons, has a 22-station wheel, a "pause all" that freezes every station and a hidden
fast-forward.

**Install:** download
[`radios-leonida.apk`](https://github.com/Luguin8/radios-leonida/releases/latest/download/radios-leonida.apk),
open it on your phone and allow installing from that source. Update by installing over it;
uninstalling erases your audio files.

**Audio files** are not included. Put yours (and optional logos) in a folder on the phone,
each file naming its station (`Honey FM.mp3`), then tap **CARGAR MIS RADIOS** (load my
radios) and pick that folder. See [AUDIOS.md](AUDIOS.md#english). The interface is in
Spanish, with in-game labels in English.

The APK is signed with React Native's public debug key: only install APKs from this
repository's releases. Code is MIT licensed; `@rntp/player` is free for personal use only.

Fan project, not affiliated with Rockstar Games or Take-Two Interactive.
