#!/usr/bin/env python3
"""Draw the app icons: an ink tile on faint squared paper with three pen-colour bars
(blue = AI, green = Consulting, red = PM) and a highlighter stroke.
Run: python3 scripts/make_icons.py   (needs Pillow)"""
import pathlib
from PIL import Image, ImageDraw

OUT = pathlib.Path(__file__).resolve().parent.parent / "icons"
INK = (29, 36, 48, 255)
BLUE, GREEN, RED = (127, 155, 255, 255), (63, 194, 143, 255), (255, 122, 110, 255)
HL = (255, 228, 92, 255)


def draw(size: int, maskable: bool) -> Image.Image:
    s = 1024
    img = Image.new("RGBA", (s, s), INK)
    d = ImageDraw.Draw(img)
    radius = 0 if maskable else 230
    # faint squared paper (solid colour = ink blended 7% toward white)
    grid = (45, 52, 64, 255)
    for x in range(32, s, 64):
        d.line([(x, 0), (x, s)], fill=grid, width=3)
        d.line([(0, x), (s, x)], fill=grid, width=3)
    scale = 0.72 if maskable else 1.0
    cx = s / 2

    def bar(x_off, top, colour):
        w = 118 * scale
        x0 = cx + x_off * scale - w / 2
        y1 = cx + 250 * scale
        y0 = cx + (top - 512) * scale
        d.rounded_rectangle([x0, y0, x0 + w, y1], radius=w / 2, fill=colour)

    bar(-230, 560, BLUE)
    bar(0, 380, GREEN)
    bar(230, 210, RED)
    # highlighter stroke under the bars
    y = cx + 330 * scale
    d.rounded_rectangle([cx - 330 * scale, y, cx + 330 * scale, y + 54 * scale], radius=27 * scale, fill=HL)
    if radius:
        mask = Image.new("L", (s, s), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, s - 1, s - 1], radius=radius, fill=255)
        img.putalpha(mask)
    return img.resize((size, size), Image.LANCZOS)


RES = pathlib.Path(__file__).resolve().parent.parent / "android/app/src/main/res"
DENSITIES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}


def layers(size: int) -> tuple[Image.Image, Image.Image, Image.Image]:
    """Adaptive-icon layers on a 108dp canvas: grid background, bars foreground, monochrome mask.
    The artwork is scaled to sit inside the 66dp safe circle that every launcher mask keeps."""
    s = 1024
    bg = Image.new("RGBA", (s, s), INK)
    d = ImageDraw.Draw(bg)
    for x in range(14, s, 28):
        d.line([(x, 0), (x, s)], fill=(45, 52, 64, 255), width=2)
        d.line([(0, x), (s, x)], fill=(45, 52, 64, 255), width=2)
    fg = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    mono = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    k, cx, cy = 0.6, s / 2, s / 2 - 41 * 0.6  # lift so the artwork's centre sits on the canvas centre
    for img, colours in ((fg, (BLUE, GREEN, RED, HL)), (mono, ((255, 255, 255, 255),) * 4)):
        dd = ImageDraw.Draw(img)
        for (x_off, top), colour in zip(((-230, 560), (0, 380), (230, 210)), colours):
            w = 118 * k
            x0 = cx + x_off * k - w / 2
            dd.rounded_rectangle([x0, cy + (top - 512) * k, x0 + w, cy + 250 * k], radius=w / 2, fill=colour)
        y = cy + 330 * k
        dd.rounded_rectangle([cx - 330 * k, y, cx + 330 * k, y + 54 * k], radius=27 * k, fill=colours[3])
    return tuple(im.resize((size, size), Image.LANCZOS) for im in (bg, fg, mono))


def android_icons() -> None:
    for name, scale in DENSITIES.items():
        out = RES / f"mipmap-{name}"
        out.mkdir(parents=True, exist_ok=True)
        legacy = round(48 * scale)
        draw(legacy, False).save(out / "ic_launcher.png")
        rnd = draw(1024, True)  # mask at full size, then shrink, for a smooth edge
        mask = Image.new("L", (1024, 1024), 0)
        ImageDraw.Draw(mask).ellipse([0, 0, 1023, 1023], fill=255)
        rnd.putalpha(mask)
        rnd.resize((legacy, legacy), Image.LANCZOS).save(out / "ic_launcher_round.png")
        bg, fg, mono = layers(round(108 * scale))
        bg.save(out / "ic_launcher_background.png")
        fg.save(out / "ic_launcher_foreground.png")
        mono.save(out / "ic_launcher_monochrome.png")
    print("Android launcher icons written to", RES)


def main():
    OUT.mkdir(exist_ok=True)
    draw(192, False).save(OUT / "icon-192.png")
    draw(512, False).save(OUT / "icon-512.png")
    draw(512, True).save(OUT / "icon-maskable-512.png")
    draw(180, False).save(OUT / "apple-touch-icon.png")
    print("icons written to", OUT)
    android_icons()


if __name__ == "__main__":
    main()
