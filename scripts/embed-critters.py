#!/usr/bin/env python3
"""Embed the Chocobo and Moogle sprite sheets as palette-indexed strings.

Pixels are copied 1:1, never resized or quantized. The sheets (ripped by
Crasher TN, see ATTRIBUTION.md) are not in this repository, so pass their paths
if they are not in the default upload folder:

    python3 scripts/embed-critters.py [--chocobo PNG] [--moogle PNG] [--check PNG]

--check also draws every packed frame on a dark and a light background.
"""
import argparse
import json
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "office", "themes", "guild", "critterSheets.generated.ts")
UPLOADS = os.path.expanduser(
    "~/.gemini/antigravity-cli/brain/a25ffb0e-b406-4581-bc34-52bb8ada7003/.user_uploaded")
ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
CLEAR = (0, 0, 0, 0)

CHOCOBO_KEY = (0, 156, 0)
CHOCOBO_CELL = 64
CHOCOBO_TOP = 512
# Walk cycles, as (column, row) cells below CHOCOBO_TOP.
CHOCOBO_CYCLES = {
    "front": [(0, 0), (1, 0), (2, 0)],
    "back": [(3, 0), (4, 0), (5, 0)],
    "left": [(6, 0), (7, 0), (0, 1)],
}
# Loose heads that share one cell position with the head of front_1. The normal
# head proves the alignment; the other two replace it.
HEAD_NORMAL = (341, 579)
HEADS = {"chirp": (341, 643), "sleep": (405, 643)}
HEAD_SIZE = (22, 32)
HEAD_ON_FRONT_1 = (85, 515)

MOOGLE_KEY = (0, 120, 0)
MOOGLE_CELL = 48
MOOGLE_BLOCK = 256
TONES = ["white", "orange", "lavender", "sage"]
# Poses in a group share one canvas; the others are trimmed on their own.
MOOGLE_GROUPS = [
    {"front_0": (0, 0), "front_1": (1, 0), "front_2": (2, 0)},
    {"back_0": (3, 0), "back_1": (4, 0), "back_2": (5, 0)},
    {"left_0": (6, 0), "left_1": (7, 0), "left_2": (8, 0)},
    {"sit": (9, 0)},
    {"fly_0": (0, 4), "fly_1": (1, 4)},
    {"sleep": (3, 2)},
    {"cheer": (4, 2)},
    {"sparkle": (7, 2)},
    {"wave": (9, 2)},
    {"tent": (9, 3)},
]


def pixels(im):
    raw, n = im.tobytes(), len(im.getbands())
    return [tuple(raw[i:i + n]) for i in range(0, len(raw), n)]


def crop_keyed(sheet, x, y, w, h, key):
    """Crop a cell and clear the exact key color, including enclosed gaps.

    Clearing by exact match is safe because no sprite uses the key as a body
    color: check_silhouettes() compares the result between the Moogle tones.
    """
    im = sheet.crop((x, y, x + w, y + h)).convert("RGBA")
    im.putdata([CLEAR if p[:3] == key else p for p in pixels(im)])
    assert im.getbbox(), f"empty cell at {x},{y}"
    return im


def align(cells):
    """Put the cells on one tight canvas with their feet on its last row.

    Horizontal cell positions are kept: the sheets hold the head still there
    while feathers and wings swing, so centering each frame would shake it.
    """
    boxes = [c.getbbox() for c in cells]
    left = min(b[0] for b in boxes)
    right = max(b[2] for b in boxes)
    height = max(b[3] - b[1] for b in boxes)
    out = []
    for cell, (_, top, _, bottom) in zip(cells, boxes):
        im = Image.new("RGBA", (right - left, height), CLEAR)
        im.paste(cell.crop((left, top, right, bottom)), (0, height - (bottom - top)))
        out.append(im)
    return out


def chocobo_frames(sheet):
    def cell(col, row):
        s = CHOCOBO_CELL
        return crop_keyed(sheet, col * s, CHOCOBO_TOP + row * s, s, s, CHOCOBO_KEY)

    def head(pos):
        return crop_keyed(sheet, *pos, *HEAD_SIZE, CHOCOBO_KEY)

    cells = {f"{name}_{i}": cell(*at)
             for name, cycle in CHOCOBO_CYCLES.items() for i, at in enumerate(cycle)}

    base = cells["front_1"]
    at = (HEAD_ON_FRONT_1[0] - CHOCOBO_CELL, HEAD_ON_FRONT_1[1] - CHOCOBO_TOP)
    normal = head(HEAD_NORMAL)
    grafted = base.copy()
    grafted.paste(normal, at, normal)
    assert grafted.tobytes() == base.tobytes(), "the loose head no longer matches front_1"
    for name, pos in HEADS.items():
        im = head(pos)
        assert im.getchannel("A").tobytes() == normal.getchannel("A").tobytes(), name
        cells[name] = base.copy()
        cells[name].paste(im, at, im)

    frames = {}
    for names in (["front_0", "front_1", "front_2", "chirp", "sleep"],
                  ["back_0", "back_1", "back_2"], ["left_0", "left_1", "left_2"]):
        frames.update(zip(names, align([cells[n] for n in names])))
    return frames


def moogle_frames(sheet, tone):
    s = MOOGLE_CELL
    top = TONES.index(tone) * MOOGLE_BLOCK
    frames = {}
    for group in MOOGLE_GROUPS:
        cells = [crop_keyed(sheet, c * s, top + r * s, s, s, MOOGLE_KEY) for c, r in group.values()]
        frames.update(zip(group, align(cells)))
    return frames


def check_silhouettes(moogles):
    """A key-colored body pixel in one tone would leave a hole the others lack."""
    for pose, white in moogles["white"].items():
        for tone in TONES[1:]:
            other = moogles[tone][pose]
            assert other.size == white.size, (tone, pose)
            holes = sum(a != b for a, b in zip(white.getchannel("A").tobytes(), other.getchannel("A").tobytes()))
            assert holes == 0, f"{tone} {pose}: {holes} pixels differ from white"
    print("Sanity: every tone, sage included, has the white Moogle's exact silhouette;"
          " 0 body pixels use the key color")


def pack(name, im):
    pal, px = {}, []
    for r, g, b, a in pixels(im):
        if a == 0:
            px.append(".")
            continue
        # Neither critter has a pure green pixel, so one here is background.
        assert not (r == 0 and b == 0 and g > 0), f"{name}: green residue {(r, g, b)}"
        index = pal.setdefault("#%02x%02x%02x" % (r, g, b), len(pal))
        assert index < len(ALPHABET), f"{name}: more than {len(ALPHABET)} colors"
        px.append(ALPHABET[index])
    return {"w": im.width, "h": im.height, "pal": list(pal), "px": "".join(px)}


def unpack(sprite):
    colors = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,) for c in sprite["pal"]]
    im = Image.new("RGBA", (sprite["w"], sprite["h"]))
    im.putdata([CLEAR if c == "." else colors[ALPHABET.index(c)] for c in sprite["px"]])
    return im


def draw_check(path, chocobo, moogle):
    zoom, cw, ch = 2, 136, 146
    rows = [("chocobo", chocobo)]
    for tone in TONES:
        items = list(moogle[tone].items())
        rows += [(tone, dict(items[:9])), (tone, dict(items[9:]))]
    width = cw * max(len(r) for _, r in rows)
    sheet = Image.new("RGB", (width, ch * len(rows) * 2))
    draw = ImageDraw.Draw(sheet)
    for half, (bg, ink) in enumerate((("#181028", "#ffffff"), ("#dfd0b4", "#000000"))):
        y0 = half * ch * len(rows)
        draw.rectangle((0, y0, width, y0 + ch * len(rows)), fill=bg)
        for r, (label, sprites) in enumerate(rows):
            for c, (name, sprite) in enumerate(sprites.items()):
                im = unpack(sprite)
                im = im.resize((im.width * zoom, im.height * zoom), Image.NEAREST)
                x, floor = c * cw, y0 + r * ch + ch - 2
                sheet.paste(im, (x + (cw - im.width) // 2, floor - im.height), im)
                draw.text((x + 2, y0 + r * ch), f"{label} {name}", fill=ink)
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    sheet.save(path)
    print(f"check sheet -> {path}")


HEADER = """\
// Generated by scripts/embed-critters.py from sprite sheets ripped by Crasher TN (see ATTRIBUTION.md).
// Do not edit by hand.

export type MoogleTone = "white" | "orange" | "lavender" | "sage";
export type ChocoboFrameKey =
  | "front_0" | "front_1" | "front_2"
  | "back_0" | "back_1" | "back_2"
  | "left_0" | "left_1" | "left_2"
  | "chirp" | "sleep";
export type MoogleFrameKey =
  | "front_0" | "front_1" | "front_2"
  | "back_0" | "back_1" | "back_2"
  | "left_0" | "left_1" | "left_2"
  | "sit" | "fly_0" | "fly_1"
  | "sleep" | "cheer" | "sparkle" | "wave" | "tent";
export interface PackedCritterSprite {
  w: number;
  h: number;
  pal: string[];
  px: string;
}

"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--chocobo", default=os.path.join(UPLOADS, "uploaded_media_0_1798119197220.png"))
    ap.add_argument("--moogle", default=os.path.join(UPLOADS, "uploaded_media_1_1798119197220.png"))
    ap.add_argument("--check", help="write a visual check sheet to this PNG")
    args = ap.parse_args()

    images = chocobo_frames(Image.open(args.chocobo).convert("RGB"))
    moogle_sheet = Image.open(args.moogle).convert("RGB")
    moogle_images = {tone: moogle_frames(moogle_sheet, tone) for tone in TONES}
    check_silhouettes(moogle_images)

    chocobo = {k: pack(f"chocobo {k}", im) for k, im in images.items()}
    moogle = {t: {k: pack(f"{t} {k}", im) for k, im in f.items()} for t, f in moogle_images.items()}
    for frames, source in [(chocobo, images)] + [(moogle[t], moogle_images[t]) for t in TONES]:
        for k, sprite in frames.items():
            assert unpack(sprite).tobytes() == source[k].tobytes(), k

    def dump(value):
        return json.dumps(value, separators=(",", ":"))

    with open(OUT, "w") as f:
        f.write(HEADER)
        f.write(f"export const CHOCOBO_FRAMES: Record<ChocoboFrameKey, PackedCritterSprite> = {dump(chocobo)};\n\n")
        f.write("export const MOOGLE_FRAMES: Record<MoogleTone, Record<MoogleFrameKey, PackedCritterSprite>> = "
                f"{dump(moogle)};\n")

    for label, frames in (("chocobo", chocobo), ("moogle (each tone)", moogle["white"])):
        print(label, " ".join(f"{k}={s['w']}x{s['h']}" for k, s in frames.items()))
    every = list(chocobo.values()) + [s for t in moogle.values() for s in t.values()]
    print(f"{len(chocobo)} chocobo + {len(every) - len(chocobo)} moogle frames,"
          f" max {max(len(s['pal']) for s in every)} colors -> {OUT} ({os.path.getsize(OUT)} bytes)")
    if args.check:
        draw_check(args.check, chocobo, moogle)


if __name__ == "__main__":
    main()
