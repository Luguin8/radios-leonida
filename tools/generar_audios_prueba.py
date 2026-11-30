"""Genera hombre.m4a y mujer.m4a: conteo del 1 al 100, un número cada 2 s."""
import subprocess, sys, tempfile, pathlib

SLOT, RATE = 2.0, 24000
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
U = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce',
     'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno',
     'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve']
T = {3: 'treinta', 4: 'cuarenta', 5: 'cincuenta', 6: 'sesenta', 7: 'setenta', 8: 'ochenta', 9: 'noventa'}
def word(n):
    if n < 30: return U[n]
    if n == 100: return 'cien'
    return T[n // 10] + (f' y {U[n % 10]}' if n % 10 else '')

voices = {
    'mujer': lambda text, wav: ['pico2wave', '-l', 'es-ES', '-w', wav, text],
    'hombre': lambda text, wav: ['espeak-ng', '-v', 'mb-es1', '-s', '140', '-w', wav, text],
}
for name, command in voices.items():
    with tempfile.TemporaryDirectory() as tmp:
        pcm = bytearray()
        for n in range(1, 101):
            raw = f'{tmp}/{n}.wav'
            subprocess.run(command(word(n), raw), check=True, capture_output=True)
            data = subprocess.run(['ffmpeg', '-v', 'error', '-i', raw, '-ac', '1', '-ar', str(RATE),
                                   '-f', 's16le', '-'], check=True, capture_output=True).stdout
            size = int(SLOT * RATE) * 2
            assert 2000 < len(data) < size, (name, n, len(data))
            pcm += data + bytes(size - len(data))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-',
                        '-af', 'loudnorm=I=-16:TP=-1.5', '-ar', str(RATE), '-c:a', 'aac', '-b:a', '64k',
                        '-movflags', '+faststart', str(out / f'{name}.m4a')], input=bytes(pcm), check=True)
