# Bulb source images

Source images for bulb types, generated as off/on pairs. Not used by the app yet.

## Naming

`<type>.png`, lowercase, with hyphens: `c9.png`, `g40.png`, `c7.png`, `strawberry.png`, …

## Format

- PNG with real alpha, transparent background.
- Two bulbs side by side: **left = off**, **right = on**, one centered in each half.
- Hanging down: socket (`#24402a`) at the top center, glass below.
- Neutral white/gray glass (tinted in code), no glow or halo outside the glass.

## Files

| File | Type | Size | Status |
|---|---|---|---|
| `c9.png` | C9 teardrop | 1774×887 | Used: style `classic` (and the shared socket) |
| `g40.png` | G40 globe | 1774×887 | Used: style `globe` |
| `strawberry-v1.png` | Faceted C9 (strawberry), 1st try | 1774×887 | Rejected: same silhouette as C9, facets too faint at small size |
| `strawberry.png` | Faceted strawberry | 1774×887 | Dropped in 1.3.1 (hard to read) |
| `star.png` | Puffy star | 1774×887 | Dropped in 1.3.1 (the faceted star stays). Socket narrower (145 vs 184 px) and dome-shaped; normalize when cropping |
| `star-faceted.png` | Faceted pointed star | 1774×887 | Used: style `star` |
| `bell-light.png` | Bell-shaped light bulb | 1774×887 | Used: style `bell`; socket a bit wider (201 vs 184 px) |

## Preparing the artwork for the app

The app does not load these sheets. `tools/prepare-artwork.py` cuts every bulb and ornament out of `assets/bulbs/` and `assets/ornaments/` and writes `src/art/` (images + generated `manifest.js`), which is committed (spec 003, design §1). Run it again after changing any sheet:

```sh
python3 -m venv .venv && .venv/bin/pip install pillow numpy scipy   # once
.venv/bin/python tools/prepare-artwork.py --preview /tmp/art.png
```
