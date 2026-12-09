#!/usr/bin/env python3
"""Generates the MSIX logos and the Store tile from the app icon (spec 008, design §6).

Source: src-tauri/icons/icon.png (512x512, transparent background).
Outputs (committed, so builds never run this):
  packaging/msix/Assets/*.png           logos the package manifest names
  packaging/store-listing/app-tile-icon-300x300.png

Dev-only requirement: Pillow.

    python3 packaging/generate-store-images.py
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ICON = Image.open(ROOT / 'src-tauri' / 'icons' / 'icon.png').convert('RGBA')
ICON = ICON.crop(ICON.getbbox())
ASSETS = ROOT / 'packaging' / 'msix' / 'Assets'
LISTING = ROOT / 'packaging' / 'store-listing'


def tile(w, h, fill):
    """Transparent w x h image with the icon centered, `fill` of the shorter side."""
    scale = 4  # supersample, then shrink for smooth edges
    img = Image.new('RGBA', (w * scale, h * scale), (0, 0, 0, 0))
    box = int(min(w, h) * scale * fill)
    icon = ICON.copy()
    icon.thumbnail((box, box), Image.LANCZOS)
    img.alpha_composite(icon, ((img.width - icon.width) // 2, (img.height - icon.height) // 2))
    return img.resize((w, h), Image.LANCZOS)


def main():
    ASSETS.mkdir(parents=True, exist_ok=True)
    logos = {
        'StoreLogo.png': (50, 50, 0.9),
        'Square44x44Logo.png': (44, 44, 0.9),
        'Square71x71Logo.png': (71, 71, 0.7),
        'Square150x150Logo.png': (150, 150, 0.66),
        'Square310x310Logo.png': (310, 310, 0.66),
        'Wide310x150Logo.png': (310, 150, 0.66),
        'SplashScreen.png': (620, 300, 0.66),
    }
    for name, (w, h, fill) in logos.items():
        tile(w, h, fill).save(ASSETS / name)
    tile(300, 300, 0.9).save(LISTING / 'app-tile-icon-300x300.png')
    print(f'{len(logos)} logos in {ASSETS.relative_to(ROOT)}, tile in {LISTING.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
