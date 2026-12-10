"""Render KidKit install and launcher PNGs from the artwork in public/icon.svg."""
from pathlib import Path
from xml.etree import ElementTree

from PIL import Image, ImageDraw

source = Path("public/icon.svg")
namespace = {"svg": "http://www.w3.org/2000/svg"}
background = ElementTree.parse(source).find("svg:rect", namespace).attrib["fill"]
scale = 4


def scaled(points):
    return tuple(round(coordinate * scale) for coordinate in points)


def circle(draw, x, y, radius, color):
    draw.ellipse(scaled((x - radius, y - radius, x + radius, y + radius)), fill=color)


def stroke(draw, start, end, color):
    draw.line(scaled((*start, *end)), fill=color, width=17 * scale)
    for x, y in (start, end):
        circle(draw, x, y, 8.5, color)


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
    stroke(draw, (66, 61), (66, 131), "#fff1d2")
    stroke(draw, (81, 95), (117, 63), "#a9dbc0")
    stroke(draw, (81, 95), (117, 131), "#ffac85")
    circle(draw, 81, 95, 8.5, "#fff1d2")
    draw.polygon(scaled((137, 77, 140.5, 86.5, 150, 90, 140.5, 93.5, 137, 103, 133.5, 93.5, 124, 90, 133.5, 86.5)), fill="#ffda82")
    image.resize((size, size), Image.Resampling.LANCZOS).save(path)
