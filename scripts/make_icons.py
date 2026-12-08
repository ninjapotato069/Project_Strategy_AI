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


def main():
    OUT.mkdir(exist_ok=True)
    draw(192, False).save(OUT / "icon-192.png")
    draw(512, False).save(OUT / "icon-512.png")
    draw(512, True).save(OUT / "icon-maskable-512.png")
    draw(180, False).save(OUT / "apple-touch-icon.png")
    print("icons written to", OUT)


if __name__ == "__main__":
    main()
