#!/usr/bin/env python3
"""Prepares the bulb and ornament artwork for the app (spec 003, design §1).

Reads the source sheets in assets/bulbs/ and assets/ornaments/, cuts every
bulb and ornament out, and writes the files the app loads into src/art/ plus a
generated manifest (src/art/manifest.js). The output is committed, so building
the app never needs Python.

Dev-only requirements: Python 3, Pillow, NumPy, SciPy.

    python3 tools/prepare-artwork.py [--preview DIR]

--preview writes a contact sheet of every output on a dark background.
"""

import argparse
import json
import shutil
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
BULB_SRC = ROOT / 'assets' / 'bulbs'
ORN_SRC = ROOT / 'assets' / 'ornaments'
OUT = ROOT / 'src' / 'art'

# Bulb styles: id -> source sheet (left = off, right = on).
BULB_STYLES = {
    'classic': 'c9.png',
    'globe': 'g40.png',
    'star': 'star-faceted.png',  # since 1.3.1; strawberry.png and star.png were dropped
    'bell': 'bell-light.png',
}
# The socket every style shares (R3.2) comes from this style.
SOCKET_FROM = 'classic'

# Ornament types: id -> (source sheet, variants in the row, tinted by the theme).
ORNAMENTS = {
    'bauble': ('baubles.png', 4, True),
    'bell': ('bells.png', 3, True),
    'snowflake': ('snowflakes.png', 4, True),
    'candy-cane': ('candy-canes.png', 3, False),
    'gingerbread': ('gingerbread.png', 3, False),
    'holly': ('holly.png', 3, False),
    'tree': ('trees.png', 3, False),
    'tio': ('tio.png', 3, False),
    'caganer': ('caganer.png', 3, False),
}

SNOW_HEIGHT = 64     # falling snowflakes (010 design §2)
GLASS_HEIGHT = 112   # output height of a bulb's glass, px
SOCKET_HEIGHT = 40   # output height of the shared socket, px
ORNAMENT_HEIGHT = 160
SEAM = 2             # the glass starts this many px inside its own socket (design risk 2)
NEUTRAL_SAT = 0.12   # below this saturation a pixel is tinted (ornaments)
MIN_SPECK = 50       # opaque blobs smaller than this (px) are dropped


def load(path):
    return np.array(Image.open(path).convert('RGBA'))


def saturation(rgb):
    rgb = rgb.astype(np.float32)
    mx = rgb.max(-1)
    return np.where(mx > 0, (mx - rgb.min(-1)) / np.maximum(mx, 1), 0)


def hue(rgb):
    r, g, b = [rgb[..., i].astype(np.float32) for i in range(3)]
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    d = np.maximum(mx - mn, 1e-6)
    h = np.where(mx == r, (g - b) / d % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4))
    return h * 60


def slots(img, count):
    """Splits a sheet into `count` objects, left to right.

    Every opaque blob goes to the slot (equal column) that holds its center, so
    an object that pokes into the next column stays whole; specks are dropped.
    """
    h, w = img.shape[:2]
    lab, n = ndi.label(img[..., 3] >= 8)
    sizes = np.bincount(lab.ravel())
    centers = ndi.center_of_mass(np.ones_like(lab), lab, range(1, n + 1))
    out = [np.zeros_like(img) for _ in range(count)]
    for i, (cy, cx) in enumerate(centers, start=1):
        if sizes[i] < MIN_SPECK:
            continue
        k = min(count - 1, int(cx * count / w))
        m = lab == i
        out[k][m] = img[m]
    # Faint pixels around the objects (alpha < 8) follow their nearest slot.
    faint = (img[..., 3] > 0) & (lab == 0)
    for k in range(count):
        cols = slice(w * k // count, w * (k + 1) // count)
        out[k][:, cols][faint[:, cols]] = img[:, cols][faint[:, cols]]
    return out


def bbox(alpha, threshold=8):
    ys, xs = np.nonzero(alpha >= threshold)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def to_image(arr, height):
    im = Image.fromarray(arr)
    w = max(1, round(arr.shape[1] * height / arr.shape[0]))
    return im.resize((w, height), Image.LANCZOS)


def socket_mask(part):
    """Green, saturated, opaque pixels: the socket."""
    return (part[..., 3] >= 128) & (saturation(part[..., :3]) > 0.25) & \
        (hue(part[..., :3]) >= 80) & (hue(part[..., :3]) <= 170)


def split_bulb(part):
    """Returns (socket box, socket bottom y, socket center x) of one bulb."""
    m = socket_mask(part)
    rows = m.sum(1)
    solid = np.nonzero(rows > rows.max() * 0.3)[0]
    top, bottom = solid.min(), solid.max() + 1
    cols = np.nonzero(m[top:bottom].any(0))[0]
    left, right = cols.min(), cols.max() + 1
    return (left, top, right, bottom), bottom, (left + right) / 2


def prepare_bulbs(written):
    styles = {}
    socket = None
    for style, sheet in BULB_STYLES.items():
        off, on = slots(load(BULB_SRC / sheet), 2)
        cut = []
        for part in (off, on):
            (sl, st, sr, sb), bottom, cx = split_bulb(part)
            glass = part.copy()
            glass[: bottom - SEAM] = 0
            glass[socket_mask(glass)] = 0
            cut.append((glass, bottom, cx))
            if style == SOCKET_FROM and socket is None:
                sock = part[st:sb, sl:sr].copy()
                sock[~socket_mask(sock) & (sock[..., 3] < 8)] = 0
                socket = sock
        # Same box for off and on, relative to the socket bottom/center.
        half = 0
        depth = 0
        for glass, bottom, cx in cut:
            x0, y0, x1, y1 = bbox(glass[..., 3])
            half = max(half, cx - x0, x1 - cx)
            depth = max(depth, y1 - (bottom - SEAM))
        half = int(np.ceil(half)) + 2
        boxes = []
        for (glass, bottom, cx), state in zip(cut, ('off', 'on')):
            x0 = int(round(cx)) - half
            y0 = bottom - SEAM
            crop = np.zeros((depth, 2 * half, 4), np.uint8)
            src = glass[y0:y0 + depth, max(0, x0):x0 + 2 * half]
            crop[: src.shape[0], max(0, -x0): max(0, -x0) + src.shape[1]] = src
            im = to_image(crop, GLASS_HEIGHT)
            name = f'bulb-{style}-{state}.png'
            im.save(OUT / name, optimize=True)
            written.append(name)
            boxes.append(im.size)
        styles[style] = {'off': f'art/bulb-{style}-off.png', 'on': f'art/bulb-{style}-on.png',
                         'w': boxes[0][0], 'h': boxes[0][1], 'seam': round(SEAM * GLASS_HEIGHT / depth, 2)}
    im = to_image(socket, SOCKET_HEIGHT)
    im.save(OUT / 'bulb-socket.png', optimize=True)
    written.append('bulb-socket.png')
    return {'socket': {'file': 'art/bulb-socket.png', 'w': im.size[0], 'h': im.size[1]}, 'styles': styles}


def prepare_ornaments(written):
    result = {}
    for kind, (sheet, count, tinted) in ORNAMENTS.items():
        variants = []
        for n, part in enumerate(slots(load(ORN_SRC / sheet), count), start=1):
            x0, y0, x1, y1 = bbox(part[..., 3])
            obj = part[y0:y1, x0:x1]
            # Hanging point: mean x of the topmost opaque rows.
            top_rows = obj[:4, :, 3] >= 128
            xs = np.nonzero(top_rows.any(0))[0]
            hang_x = float(xs.mean()) / obj.shape[1] if len(xs) else 0.5
            entry = {'hangX': round(hang_x, 3)}
            if tinted:
                neutral = saturation(obj[..., :3]) < NEUTRAL_SAT
                # Almost nothing colored (snowflakes): everything is tinted.
                opaque = obj[..., 3] >= 128
                if (opaque & ~neutral).sum() < 0.02 * opaque.sum():
                    neutral[:] = True
                tint = obj.copy()
                tint[~neutral] = 0
                fixed = obj.copy()
                fixed[neutral] = 0
                for layer, arr in (('tint', tint), ('fixed', fixed)):
                    if not (arr[..., 3] > 0).any():
                        continue
                    im = to_image(arr, ORNAMENT_HEIGHT)
                    name = f'orn-{kind}-{n}-{layer}.png'
                    im.save(OUT / name, optimize=True)
                    written.append(name)
                    entry[layer] = f'art/{name}'
            else:
                im = to_image(obj, ORNAMENT_HEIGHT)
                name = f'orn-{kind}-{n}.png'
                im.save(OUT / name, optimize=True)
                written.append(name)
                entry['fixed'] = f'art/{name}'
            entry['w'], entry['h'] = im.size
            variants.append(entry)
        result[kind] = variants
    return result


def prepare_snow(written):
    """The four snowflakes without their hanging ring, white (010 design §2)."""
    result = []
    for n, part in enumerate(slots(load(ORN_SRC / 'snowflakes.png'), 4), start=1):
        x0, y0, x1, y1 = bbox(part[..., 3])
        obj = part[y0:y1, x0:x1].copy()
        a = obj[..., 3].astype(np.float64)
        bottom = obj.shape[0]
        top = 0
        # The flake is as tall above its center as below: drop what sits above.
        for _ in range(5):
            w = a[top:]
            cy = top + (w.sum(1) * np.arange(w.shape[0])).sum() / w.sum()
            top = max(0, int(round(2 * cy - bottom)) - 2)
        obj[:top] = 0
        # What is left of the ring sits on a narrow neck above the top arm: if
        # the top fifth widens again above its narrowest row, cut there.
        widths = (obj[..., 3] >= 64).sum(1)
        head = np.arange(top, top + int(0.2 * (bottom - top)))
        filled = head[widths[head] > 0]
        if len(filled):
            waist = filled[np.argmin(widths[filled])]
            if widths[top:waist].max(initial=0) > 1.5 * widths[waist]:
                obj[:waist] = 0
        obj[..., :3] = 255 - (255 - obj[..., :3]) // 3   # lighter: white with soft shading
        x0, y0, x1, y1 = bbox(obj[..., 3], 16)
        im = to_image(obj[y0:y1, x0:x1], SNOW_HEIGHT)
        name = f'snow-{n}.png'
        im.save(OUT / name, optimize=True)
        written.append(name)
        result.append({'file': f'art/{name}', 'w': im.size[0], 'h': im.size[1]})
    return result


def preview(path):
    files = sorted(OUT.glob('*.png'))
    ims = [Image.open(f).convert('RGBA') for f in files]
    cell = 220
    cols = 10
    sheet = Image.new('RGBA', (cols * cell, ((len(ims) + cols - 1) // cols) * cell), (20, 24, 32, 255))
    for i, im in enumerate(ims):
        im.thumbnail((cell - 20, cell - 20))
        sheet.alpha_composite(im, (i % cols * cell + 10, i // cols * cell + 10))
    sheet.convert('RGB').save(path)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--preview', type=Path, help='write a contact sheet of the output to this file')
    args = ap.parse_args()

    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    written = []
    bulbs = prepare_bulbs(written)
    ornaments = prepare_ornaments(written)
    snow = prepare_snow(written)
    js = (
        '// Generated by tools/prepare-artwork.py (spec 003, design §1). Do not edit.\n'
        '// Sizes are in source pixels; only their ratios matter.\n\n'
        f'export const BULB_ART = {json.dumps(bulbs, indent=2)};\n\n'
        f'export const ORNAMENT_ART = {json.dumps(ornaments, indent=2)};\n\n'
        f'export const SNOW_ART = {json.dumps(snow, indent=2)};\n'
    )
    (OUT / 'manifest.js').write_text(js)
    total = sum((OUT / f).stat().st_size for f in written)
    print(f'{len(written)} images, {total / 1024:.0f} KiB in {OUT.relative_to(ROOT)}')
    if args.preview:
        preview(args.preview)


if __name__ == '__main__':
    main()
