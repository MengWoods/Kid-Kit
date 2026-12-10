"""Render the KidKit bloom at web and Android launcher sizes."""
from pathlib import Path
from xml.etree import ElementTree

from PIL import Image, ImageDraw

source = Path("public/icon.svg")
namespace = {"svg": "http://www.w3.org/2000/svg"}
background = ElementTree.parse(source).find("svg:rect", namespace).attrib["fill"]
scale = 4


def scaled(points):
    return tuple(round(coordinate * scale) for coordinate in points)


def ellipse(draw, x, y, rx, ry, color):
    draw.ellipse(scaled((x - rx, y - ry, x + rx, y + ry)), fill=color)


def bloom(draw):
    green = "#90d5a7"
    ink = "#24443a"
    note = "#ffb5a0"
    draw.rounded_rectangle(scaled((84, 112, 92, 158)), radius=4 * scale, fill=green)
    ellipse(draw, 70, 142, 19, 9, green)
    ellipse(draw, 107, 143, 20, 9, "#b9e6a1")
    vein = [(86 + 31 * t / 16, 147 + 10 * t / 16 - 14 * (t / 16) ** 2) for t in range(17)]
    draw.line([scaled(point) for point in vein], fill="#75bc90", width=3 * scale)
    for x, y, radius in [(87, 60, 20), (109, 72, 19), (110, 97, 19), (89, 110, 19), (66, 99, 19), (65, 74, 19)]:
        ellipse(draw, x, y, radius, radius, "#ffc85b")
    ellipse(draw, 87, 86, 27, 27, "#fff3cc")
    for x in (78, 96):
        ellipse(draw, x, 82, 3.5, 3.5, ink)
    draw.pieslice(scaled((77, 81, 97, 101)), 0, 180, fill=ink)
    for x in (71, 103):
        ellipse(draw, x, 91, 4.5, 2.5, "#f3a784")
    ellipse(draw, 143, 75, 7.5, 5.5, note)
    draw.polygon(scaled((146, 75, 146, 52, 160, 57, 160, 64, 152, 61, 152, 75)), fill=note)


for path, size, maskable in (
    ("public/icon-192.png", 192, False),
    ("public/icon-512.png", 512, False),
    ("public/maskable.png", 512, True),
    ("android/res/drawable/kidkit.png", 192, False),
):
    image = Image.new("RGBA", (192 * scale, 192 * scale), background if maskable else (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    if not maskable:
        draw.rounded_rectangle((0, 0, image.width - 1, image.height - 1), radius=40 * scale, fill=background)
    bloom(draw)
    image.resize((size, size), Image.Resampling.LANCZOS).save(path)
