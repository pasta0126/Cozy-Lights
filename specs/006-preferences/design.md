# 006 — Preferences · Design

**Status:** Approved (2026-12-03)
**Requirements:** [requirements.md](requirements.md) (approved)

## 1. Where each value lives

Rust only stores the choice (an id) and tells the WebViews; what each id **means** lives in `config.js`, next to the other visual parameters.

| Setting | `settings.json` key | Ids | Meaning in `config.js` |
|---------|--------------------|-----|------------------------|
| Colors | `theme` | `classic`, `warm-white`, `cool-white`, `red-green`, `blue-white` | `THEMES[id]` = palette |
| Bulbs per arc | `bulbsPerArc` | `3`–`6` | overrides `CONFIG.bulbsPerArc` |
| Speed | `speed` | `slow`, `normal`, `fast` | `SPEEDS[id]` = `{ hold, fade }` |
| Glow | `glow` | `soft`, `normal`, `strong` | `GLOWS[id]` = halo strength factor (0.55 / 1 / 1.5) |

- A test checks that the Rust ids and the `config.js` keys match (like the size factors, 001 §13).
- `appearanceConfig(CONFIG, { size, theme, bulbsPerArc, speed, glow })` replaces `scaledConfig` as the single place that builds the effective config; `scaledConfig` stays for size scaling.

## 2. Events

Shared with 004 §4: one event `garland:appearance` with every appearance field; `window.__COZY__` with the same fields plus `paused`. `main.js` recomputes what depends on what changed:
- theme or glow → new sprites (`renderer.prepare` with the palette and glow factor);
- bulbs per arc, size or mode → new layout (and new sprites for size);
- speed → a transition like pause/resume (001 §5): every bulb eases from its current brightness to the new rhythm over the new `fade` (R3.2).

## 3. Renderer

- `ProceduralBulbRenderer.prepare(palette, dpr, { glow })`: the halo's alpha stops are multiplied by the glow factor (clamped to 1). The halo radius does not change, so the vertical budget (001 §3) is unaffected.
- The `BulbRenderer` contract (001 §4) gains the optional third argument; the image renderer of phase 003 may ignore it.

## 4. Colors

- New palette entry **cool white** `#e6f0ff`.
- Single-color themes: the adjacency rule is skipped (R1.2); tests check it only for multi-color themes. Two-color themes alternate, so adjacent bulbs always differ.

## 5. Tray

Menu after 004 + 006:

```
[Download Cozy Lights X.Y.Z…]
Pause Animation
Size ▸ · Edges ▸ · Show Lights ▸ · Colors ▸ · Bulbs per Arc ▸ · Speed ▸ · Glow ▸
─────
Start at Login ✓
Check for Updates at Startup ✓
─────
Quit Cozy Lights
```

All submenus are built by one helper (`choice_submenu`) from a list of `(id, label)`, so each new setting is a few lines.
