# Cómo agregar los audios · How to add the audio files

[Español](#español) · [English](#english)

## Español

Los audios y los logos **no están en este repositorio ni en el APK**: los cargás vos en tu
celular. Usá solo archivos que tengas derecho a usar, para uso personal y respetando las
condiciones del sitio del que los bajes.

### 1. Descargar el audio

Necesitás [yt-dlp](https://github.com/yt-dlp/yt-dlp) y [ffmpeg](https://ffmpeg.org/)
(yt-dlp lo usa para convertir a MP3). En `cmd` de Windows, reemplazando `LINK`:

    yt-dlp --no-playlist --windows-filenames -x --audio-format mp3 --audio-quality 128K -P "%USERPROFILE%\Desktop\RADIOS GTA\YouTube MP3" -o "%(title)s.%(ext)s" "LINK"

| Opción | Para qué |
|---|---|
| `--no-playlist` | Baja solo ese video, aunque el enlace sea de una lista |
| `--windows-filenames` | Nombres de archivo válidos en Windows |
| `-x --audio-format mp3` | Se queda con el audio, en MP3 |
| `--audio-quality 128K` | Bitrate constante de 128 kbps |
| `-P` | Carpeta de destino |
| `-o "%(title)s.%(ext)s"` | Usa el título del video como nombre |

### 2. Preparar la carpeta

- **Un solo archivo por radio.** La app lo repite en bucle.
- El nombre tiene que nombrar a la radio (`GTA 6 - Honey FM.mp3` sirve). Si no se
  reconoce, usá los [nombres de la tabla](#nombres--file-names). Se revisan las subcarpetas.
- Formatos: MP3 de bitrate constante o M4A (AAC). También OGG, Opus, FLAC y WAV.
- Evitá el MP3 de bitrate variable: al volver a la radio podés caer unos segundos corrido.
  Para convertirlo:

      ffmpeg -i original.mp3 -vn -c:a libmp3lame -b:a 128k honey.mp3

- Para unir varias partes, anotalas en orden en `partes.txt` (`file 'parte1.mp3'`, una
  por línea) y ejecutá `ffmpeg -f concat -safe 0 -i partes.txt -c:a libmp3lame -b:a 128k honey.mp3`.
- Logos (opcional): imágenes cuadradas PNG, JPG o WebP con el nombre de la radio, por
  ejemplo en una subcarpeta `Logos`.

### 3. Cargarlos desde la app (lo más simple)

1. Copiá la carpeta al celular, por ejemplo a `Descargas/Radios`. Android no deja elegir
   la carpeta Descargas entera: tiene que ser una carpeta adentro.
2. En la app, tocá **CARGAR MIS RADIOS** (o el botón **i** → **AGREGAR RADIOS**).
3. Elegí la carpeta y aceptá el permiso. Se revisan hasta dos niveles de subcarpetas.

La app guarda su propia copia (necesitás ese espacio libre) y **solo agrega lo que falta**:
no cambia ni borra. Después podés borrar la carpeta. **Si desinstalás la app, se borra todo.**

### 4. Alternativa: copiar por USB desde la computadora

Sirve para **reemplazar** audios y no usa espacio extra. Hace falta Node 22.18 o superior,
JDK 17, el SDK de Android y el celular con **depuración USB** activada.

1. Instalá la versión de desarrollo (no borra nada): `npx expo run:android`
2. Copiá todo: `node tools/cargar_radios.mjs "C:/ruta/a/RADIOS GTA"`
3. Instalá encima el APK de [Releases](https://github.com/Luguin8/radios-leonida/releases):
   `adb install -r radios-leonida.apk`

El programa saltea lo que ya está, avisa si no entra y no crea copias intermedias.
Volver a cargar un archivo reemplaza el de esa radio. Calculá unos 58 MB por hora a
128 kbps. **Si desinstalás la app, se borra todo.**

## English

Audio files and logos are **not part of this repository or the APK**: you load them onto
your own phone. Only use files you have the right to use, for personal use, respecting the
terms of the site you download from.

### 1. Download the audio

You need [yt-dlp](https://github.com/yt-dlp/yt-dlp) and [ffmpeg](https://ffmpeg.org/)
(yt-dlp uses it to convert to MP3). In Windows `cmd`, replacing `LINK`:

    yt-dlp --no-playlist --windows-filenames -x --audio-format mp3 --audio-quality 128K -P "%USERPROFILE%\Desktop\RADIOS GTA\YouTube MP3" -o "%(title)s.%(ext)s" "LINK"

| Option | Purpose |
|---|---|
| `--no-playlist` | Downloads only that video, even if the link belongs to a playlist |
| `--windows-filenames` | File names that are valid on Windows |
| `-x --audio-format mp3` | Keeps only the audio, as MP3 |
| `--audio-quality 128K` | Constant 128 kbps bitrate |
| `-P` | Destination folder |
| `-o "%(title)s.%(ext)s"` | Uses the video title as the file name |

### 2. Prepare the folder

- **One file per station.** The app loops it.
- The file name must mention the station (`GTA 6 - Honey FM.mp3` works). If it is not
  recognized, use the [names in the table](#nombres--file-names). Subfolders are included.
- Formats: constant bitrate MP3 or M4A (AAC). OGG, Opus, FLAC and WAV also work.
- Avoid variable bitrate MP3: tuning back in may land a few seconds off. To convert:

      ffmpeg -i original.mp3 -vn -c:a libmp3lame -b:a 128k honey.mp3

- To join several parts, list them in order in `parts.txt` (`file 'part1.mp3'`, one per
  line) and run `ffmpeg -f concat -safe 0 -i parts.txt -c:a libmp3lame -b:a 128k honey.mp3`.
- Logos (optional): square PNG, JPG or WebP images named after the station, for example
  inside a `Logos` subfolder.

### 3. Load them from the app (easiest)

1. Copy the folder to the phone, for example to `Download/Radios`. Android does not allow
   picking the whole Download folder: use a folder inside it.
2. In the app, tap **CARGAR MIS RADIOS** (or the **i** button → **AGREGAR RADIOS**).
3. Pick the folder and allow access. Up to two levels of subfolders are searched.

The app keeps its own copy (you need that free space) and **only adds what is missing**: it
never replaces or deletes. You can remove the folder afterwards. **Uninstalling the app
erases everything.**

### 4. Alternative: copy over USB from the computer

Useful to **replace** files, and needs no extra space. You need Node 22.18 or newer, JDK 17,
the Android SDK and a phone with **USB debugging** enabled.

1. Install the development build (nothing is erased): `npx expo run:android`
2. Copy everything: `node tools/cargar_radios.mjs "C:/path/to/RADIOS GTA"`
3. Install the APK from [Releases](https://github.com/Luguin8/radios-leonida/releases) on top:
   `adb install -r radios-leonida.apk`

The script skips files that are already there, warns if they do not fit and makes no
intermediate copies. Loading a file again replaces that station's one. Expect about 58 MB
per hour at 128 kbps. **Uninstalling the app erases everything.**

## Nombres · File names

| Radio / Station | Audio | Logo |
|---|---|---|
| AfroBank FM | `afrobank.mp3` | `afrobank.png` |
| Back Country Radio | `back-country.mp3` | `back-country.png` |
| The Chamber 106.6 | `chamber.mp3` | `chamber.png` |
| CircoLoco Records Radio | `circoloco.mp3` | `circoloco.png` |
| Cocoteo FM | `cocoteo.mp3` | `cocoteo.png` |
| Dirty South Classics | `dirty-south.mp3` | `dirty-south.png` |
| Emotion 98.3 | `emotion.mp3` | `emotion.png` |
| Flash FM | `flash.mp3` | `flash.png` |
| Gloriana Blues Radio | `gloriana.mp3` | `gloriana.png` |
| Honey FM | `honey.mp3` | `honey.png` |
| Kaleidoscope FM | `kaleidoscope.mp3` | `kaleidoscope.png` |
| Leonida Jazz Radio | `leonida-jazz.mp3` | `leonida-jazz.png` |
| Radio La Ola | `la-ola.mp3` | `la-ola.png` |
| Radio On-U | `on-u.mp3` | `on-u.png` |
| Stockyard FM | `stockyard.mp3` | `stockyard.png` |
| Symphony FM | `symphony.mp3` | `symphony.png` |
| The Wipe | `the-wipe.mp3` | `the-wipe.png` |
| VCRR | `vcrr.mp3` | `vcrr.png` |
| Vice City FM | `vice-city.mp3` | `vice-city.png` |
| V-Rock | `v-rock.mp3` | `v-rock.png` |
| WKTT | `wktt.mp3` | `wktt.png` |
| Worldwide FM | `worldwide.mp3` | `worldwide.png` |
