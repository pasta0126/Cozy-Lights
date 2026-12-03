# 003 — Bulb styles and ornaments · Design

**Status:** Approved (2026-12-03)
**Requirements:** [requirements.md](requirements.md) (approved)

## 1. Artwork pipeline

The source sheets (`assets/bulbs/*.png`, `assets/ornaments/*.png`, 1774×887) are not used by the app directly. A dev-only script, `tools/prepare-artwork.py` (Python 3 + Pillow, NumPy, SciPy), cuts them up and writes the files the app loads into `src/art/`, plus a generated manifest `src/art/manifest.js`. The output is committed, so building the app never needs Python (R3.1).

For each sheet the script:
1. Splits it into objects: largest opaque components (alpha ≥ 128), one per slot, left to right. Off/on pairs for bulbs; 3–4 variants for ornaments.
2. Crops each object to its bounding box (plus 2 px) and scales it so its height is **160 px** (bulbs) or **200 px** (ornaments): about 3× the largest size on screen at 2× display scale, so the runtime only scales down.
3. Writes PNGs (optimized). Expected total: well under 1 MB.

### Bulbs: one shared socket (R3.2)

The sockets in the sources differ (`star.png` narrower and dome-shaped, `bell-light.png` wider). The script **replaces every socket with the C9 one**:
- socket pixels = green (hue 90°–160°, saturation > 0.25); the glass is everything below the socket's last row;
- `socket.png` = the C9 socket, once; every style keeps only its glass, cut just below its own socket;
- per style: `<style>-off.png` and `<style>-on.png` (glass only, neutral gray, tinted at runtime), aligned so both share the same box.

### Ornaments: two layers when tinted (R2.6)

- Fixed-color ornaments (candy canes, gingerbread, holly, trees, Tió, caganer): one file, `<type>-<n>.png`.
- Tinted ones (baubles, bells, snowflakes): `<type>-<n>-tint.png` (neutral pixels: saturation < 0.12) and `<type>-<n>-fixed.png` (the rest: gold, bows, holly), same box.
- **Hanging point:** the topmost opaque pixels of the object (their mean x). This works for loops, ribbons and the off-center candy-cane hooks.
- The caganer sheet is taller than the rest; scaling every ornament to the same height evens it out.

### Manifest

```js
export const BULB_ART = { socket: { file, w, h }, styles: { classic: { off, on, w, h }, … } };
export const ORNAMENT_ART = { bauble: [{ file, tint?, fixed?, w, h, hangX }, …], … };
```

Sizes are in source pixels; the runtime only uses their ratios.

## 2. Settings, ids and events

As in 006 §1: Rust stores an id and sends it; `config.js` gives it meaning.

| Setting | `settings.json` key | Ids | Meaning in `config.js` |
|---------|--------------------|-----|------------------------|
| Bulb Style | `bulbStyle` | `classic` (default), `globe`, `star`, `bell`, `mix` | `BULB_STYLES[id]` = list of art styles (`mix` = all four, in that order). Since 1.3.1 the art of `star` is `star-faceted.png`. |
| Ornaments | `ornaments` | `none` (default), `classic`, `sweets`, `woodland`, `catalan`, `all` | `ORNAMENT_SETS[id]` = `{ types, specials }` |

- Two new `choice_enum!`s in `settings.rs`; the existing test that compares Rust ids with `config.js` covers them.
- Both fields, plus `ornamentSeed` (§4), join `garland:appearance` and `window.__COZY__` (004 §4). In `main.js`: `bulbStyle` → new sprites + relayout; `ornaments` → relayout (new cable layer).

## 3. Image bulb renderer

`ImageBulbRenderer` in `bulbs.js` keeps the `BulbRenderer` contract (001 §4, 006 §3), with one addition: `draw(ctx, colorIndex, brightness, styleIndex = 0)`.

**Size.** Every style has the height of today's bulb (`bulbHeight`, R1.4). The socket is drawn `socketHeight` tall at its image ratio. The glass is `glassHeight` tall at its own ratio, with its width capped at `2 × glassWidth` (the Globe and the stars are the widest; the cap only shrinks them if they would be wider). The sprite box is `maxGlassWidth + 2·glow` wide, so `frameDepth` and the vertical budget (001 §3) do not change.

**Sprites (`prepare`)**: for each style in use and each palette color, an *off* and an *on* canvas at device resolution, as today (001 R6: only `drawImage` per frame):
- *off* = glass-off tinted: draw the gray glass, `multiply` with the color, `destination-in` with the glass to keep its alpha; then the socket.
- *on* = halo (today's radial gradient × Glow factor, centered on the glass) + glass-on tinted the same way + the glass-on again with `screen` at `CONFIG.bulb.coreLight` (≈ 0.4), which brings back the hot white core; then the socket.
- Tinting constants live in `CONFIG.bulb`, to be tuned on the first build.

**Mix.** `layoutGarland` / `layoutFrame` give each bulb `styleIndex = i mod styles.length`, in garland order (frame order in Full mode).

**Fallback (R4.3).** Images load with `img.decode()`. IF any fails, the app logs a warning and uses the 1.2 `ProceduralBulbRenderer` (kept for this only) and no ornaments.

## 4. Ornament layout

A new pure module, `ornaments.js`: `layoutOrnaments(hooks, bulbs, config, art, bulbArt, specials)`, which returns `[{ x, y, drop, w, h, type, variant, colorIndex }]`.

**Hooks (R2.2, R2.3).**
- Top mode: the anchors between arcs, without the two at the screen ends (an ornament there would be cut in half).
- Full mode: the anchors of the top edge only. `layoutFrame` already computes them per edge; it now also returns those of edge 0.

**Size (R2.7).** Height = `1.3 × bulbHeight`; width from the image ratio, capped at `1.1 × height`.

**Drop.** Every ornament hangs on a thread (cable color, half the cable width) of length `drop`, the same for the whole garland (R2.2, 1.3.1):
- *needed* drop of an ornament = the smallest value (in 0.5 px steps) for which its box clears the glass/socket boxes of the nearest bulb on each side, rotated as drawn, + a 2 px margin. Near a hook the closest bulbs tilt toward it, so with many bulbs per arc this is about 1.5 bulb heights. The halo may overlap; it is light, not glass.
- `drop` = max(`CONFIG.ornament.minDrop` × bulb height (0.5), the largest needed drop of the garland).
- It depends only on config and ornament widths, so it is computed per layout, not per frame.
- IF `anchorY + drop + height` exceeds the band depth (`frameDepth`, which is also within the Top strip), THEN the ornament is scaled down until it fits. Tests check that this never makes it smaller than a bulb at any size × bulbs per arc.

**Sequence (R2.4).** The set's ornaments are listed round-robin by type, then by variant: e.g. Classic = bauble 1, bell 1, snowflake 1, bauble 2, bell 2, snowflake 2, … Hook *k* takes item `k mod list length`. Every set has at least two types, so no ornament repeats next to itself. Tinted ornaments take `colorIndex = k mod palette length`.

**Tió and caganer (R2.9).**
- Rust keeps `ornamentSeed`, a random 32-bit number (not saved) drawn at startup and every time the user picks **Catalan** or **All** in the tray, even if it was already checked. It is sent with the appearance (`garland:appearance`, `__COZY__`); a new seed triggers a relayout.
- From the seed and the hook count, a small seeded PRNG (mulberry32) picks two different hooks and a variant for each. The picks are remembered and reused on relayout while those hooks still exist; otherwise they are picked again.
- With one hook only, one of the two is chosen at random.
- With `catalan` every other hook stays empty. With `all` the other hooks follow the sequence above, without Tió and caganer.

## 5. Drawing

Ornaments do not change over time (R2.5), so they are drawn **into the cable layer** (`renderCable`), after the cable and hooks. Per-frame cost stays exactly as today (R4.2). Bulbs are drawn over it, so a halo may fall on an ornament, as real light would.

Ornament sprites are built once per layout from the art, scaled with `imageSmoothingQuality = 'high'`.

## 6. Tray

```
Pause Animation
Effect ▸ · Size ▸ · Edges ▸ · Show Lights ▸ · Colors ▸ · Bulb Style ▸ · Ornaments ▸ · Bulbs per Arc ▸ · Speed ▸ · Glow ▸
```

Two more `choice_menu` calls (006 §5).

## 7. Tests

- Manifest: every file listed exists and every style/type of `config.js` has art.
- Ids: Rust ↔ `config.js` (existing test, new enums).
- `layoutOrnaments`, at every size × bulbs per arc × set × both modes:
  - no ornament box overlaps a bulb box;
  - every ornament fits the band, at least bulb height;
  - only top-edge hooks are used, without the Top-mode end hooks;
  - no ornament matches its neighbor;
  - Catalan/All: exactly one Tió and one caganer, on different hooks, stable across relayout with the same seed.
- Mix: adjacent bulbs never share a style.
- Renderer: covered by the existing smoke test plus a manual look at every style (tasks).

## 8. Risks

1. **Tinting may look flat or too dark** (multiply on mid-gray). Mitigation: `coreLight` and an optional `offLift` in `CONFIG.bulb`, tuned on the first build against the 1.2 look.
2. **Socket transplant** may leave a seam where the glass met its own socket. Mitigation: the glass is cut 2 px into the socket and the socket is drawn on top.
3. **Saturation split** for tinted ornaments may misclassify gold highlights (near white) as tintable. Mitigation: the script writes a debug preview of both layers per ornament for review; thresholds are script options.
4. **Bundle size** grows by the PNGs. Mitigation: 160/200 px heights and optimized PNGs; WebP if it exceeds 1 MB.
