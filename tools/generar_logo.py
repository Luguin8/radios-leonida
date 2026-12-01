"""Genera los íconos de la app (una radio minimalista sobre un atardecer): python generar_logo.py assets"""
import pathlib
import sys

from PIL import Image, ImageDraw

SIZE, SCALE = 1024, 4  # se dibuja 4 veces más grande para suavizar los bordes
SUNSET = [(0.0, (43, 10, 74)), (0.45, (190, 38, 130)), (0.72, (255, 82, 142)), (1.0, (255, 170, 84))]


def sunset(size=SIZE):
    column = Image.new('RGB', (1, size))
    for y in range(size):
        t = y / (size - 1)
        for (a, low), (b, high) in zip(SUNSET, SUNSET[1:]):
            if a <= t <= b:
                mix = (t - a) / (b - a)
                column.putpixel((0, y), tuple(round(l + (h - l) * mix) for l, h in zip(low, high)))
                break
    return column.resize((size, size))


def radio(width):
    """Silueta de la radio (máscara) centrada. `width` es el ancho del cuerpo sobre 1024."""
    mask = Image.new('L', (SIZE * SCALE, SIZE * SCALE), 0)
    draw = ImageDraw.Draw(mask)
    unit = width * SCALE / 100  # el cuerpo mide 100 x 66 unidades y la antena sube 30
    left = (SIZE * SCALE - 100 * unit) / 2
    top = (SIZE * SCALE - 96 * unit) / 2 + 30 * unit

    def box(x0, y0, x1, y1):
        return [left + x0 * unit, top + y0 * unit, left + x1 * unit, top + y1 * unit]

    def stroke(x0, y0, x1, y1, thick):
        draw.line(box(x0, y0, x1, y1), fill=255, width=round(thick * unit))
        for x, y in ((x0, y0), (x1, y1)):
            draw.ellipse(box(x - thick / 2, y - thick / 2, x + thick / 2, y + thick / 2), fill=255)

    stroke(22, 3, 76, -27, 5.5)  # antena
    draw.rounded_rectangle(box(0, 0, 100, 66), radius=13 * unit, fill=255)
    draw.ellipse(box(10, 13, 50, 53), fill=0)  # parlante
    draw.ellipse(box(22, 25, 38, 41), fill=255)
    for y in (17, 29):  # dial
        draw.rounded_rectangle(box(60, y, 89, y + 6), radius=3 * unit, fill=0)
    draw.ellipse(box(67.5, 42, 81.5, 56), fill=0)  # perilla
    return mask.resize((SIZE, SIZE), Image.LANCZOS)


def painted(mask, fill):
    image = fill.convert('RGBA')
    image.putalpha(mask)
    return image


out = pathlib.Path(sys.argv[1])
white = Image.new('RGB', (SIZE, SIZE), 'white')
adaptive = radio(420)  # Android recorta los bordes: el dibujo va bien adentro

icon = sunset()
icon.paste(white, mask=radio(660))
icon.save(out / 'icon.png')
# En el ícono adaptable solo se ve el centro: el atardecer completo va ahí.
background = Image.new('RGB', (SIZE, SIZE), SUNSET[0][1])
background.paste(SUNSET[-1][1], (0, SIZE // 2, SIZE, SIZE))
background.paste(sunset(682).resize((SIZE, 682)), (0, 171))
background.save(out / 'android-icon-background.png')
painted(adaptive, white).save(out / 'android-icon-foreground.png')
painted(adaptive, white).save(out / 'android-icon-monochrome.png')
painted(radio(560), sunset().crop((0, 240, SIZE, 790)).resize((SIZE, SIZE))).save(out / 'splash-icon.png')
icon.resize((48, 48), Image.LANCZOS).save(out / 'favicon.png')
