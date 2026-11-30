# Cómo agregar tus radios

No hace falta tocar código ni volver a compilar: los audios se cargan desde la app.

## 1. Preparar cada archivo

Necesitás **un solo archivo por radio**. La app lo repite en bucle.

| | |
|---|---|
| Recomendado | M4A (AAC), 128 kbps |
| También sirve | MP3 de bitrate constante (CBR) |
| Evitar | MP3 de bitrate variable (el salto al "vivo" puede caer en otro punto) |
| No sirve | `.aac` suelto, `.wma` |

Peso a 128 kbps: 1 h = 58 MB, 3 h = 173 MB. Once radios de 3 h = 1,9 GB.

### Convertir (en la compu, con ffmpeg)

Si ya está en M4A o MP3 CBR, saltá este paso.

    ffmpeg -i original.wav -vn -c:a aac -b:a 128k -movflags +faststart vcrr.m4a

### Unir varias partes en un solo archivo

Creá `partes.txt` con las partes en orden:

    file 'parte1.m4a'
    file 'parte2.m4a'

Y ejecutá:

    ffmpeg -f concat -safe 0 -i partes.txt -vn -c:a aac -b:a 128k -movflags +faststart vcrr.m4a

## 2. Nombres sugeridos

| Radio en la app | Archivo |
|---|---|
| VCRR | `vcrr.m4a` |
| Dirty South Classics | `dirty-south.m4a` |
| Honey FM | `honey.m4a` |
| Cocoteo FM | `cocoteo.m4a` |
| Radio La Ola | `la-ola.m4a` |
| AfroBank FM | `afrobank.m4a` |
| V-Rock | `v-rock.m4a` |
| Flash FM | `flash.m4a` |
| Vice City FM | `vice-city.m4a` |
| Emotion 98.3 | `emotion.m4a` |
| Worldwide FM | `worldwide.m4a` |

El nombre es solo para que los encuentres: vos elegís a qué radio va cada uno.

## 3. Pasarlos al celular

Conectá el celular por USB (modo transferencia de archivos) y copialos a `Descargas`.

## 4. Cargarlos en la app

1. Radio apagada (gris): **tocala** y elegí el archivo.
2. Radio con audio de prueba (VCRR y Dirty South): **mantené apretada** → **Cargar audio**.
3. Para cambiar un audio ya cargado: mantené apretada → **Cambiar audio**.
4. Imagen (opcional): mantené apretada → **Elegir imagen**.

Esperá a que termine "Cargando…". La app guarda su propia copia, así que después podés
borrar el archivo de `Descargas`. Durante la carga necesitás espacio libre para esa copia.

## 5. Probar la sincronización (antes de cargar nada)

VCRR trae una voz de hombre y Dirty South una de mujer. Las dos cuentan del 1 al 100,
un número cada 2 segundos, y vuelven a empezar (200 s por vuelta).

1. Tocá **VCRR** y escuchá el número.
2. Apretá siguiente: la mujer tiene que seguir el conteo (mismo número o el que sigue).
3. Bloqueá la pantalla 5 minutos: tiene que seguir sonando.
4. Cambiá desde la pantalla bloqueada y desde los auriculares.
5. Pausá 30 s y reanudá: el conteo tiene que haber avanzado unos 15 números.

Hacé esta prueba antes de reemplazar esos dos audios. Para recuperarlos después hay
que borrar los datos de la app (se pierden también tus radios).

Con tus audios, cada radio arranca en un punto distinto, para que no estén todas
en el mismo minuto.

## 6. Problemas comunes

- **Se corta con la pantalla bloqueada:** Ajustes → Apps → Radios Leonida → Batería → Sin restricciones.
- **Los auriculares no cambian de radio:** suele ser doble toque = siguiente y triple = anterior, según el modelo.
- **Dejó de sonar al cerrar la app:** sacarla de "recientes" la detiene. Dejala en segundo plano.
- **Actualizar:** instalá el APK nuevo encima. Si desinstalás, se borran los audios cargados.
