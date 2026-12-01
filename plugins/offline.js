const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const MANIFEST = `<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">
  <uses-permission android:name="android.permission.INTERNET" tools:node="remove" />
</manifest>
`;

/**
 * La versión publicada no pide permiso de internet: la app es sin conexión.
 * La de desarrollo lo conserva para la recarga en caliente.
 */
module.exports = (config) =>
  withDangerousMod(config, [
    'android',
    (mod) => {
      const folder = path.join(mod.modRequest.platformProjectRoot, 'app/src/release');
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(path.join(folder, 'AndroidManifest.xml'), MANIFEST);
      return mod;
    },
  ]);
