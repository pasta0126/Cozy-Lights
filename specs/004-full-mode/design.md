# 004 — Full mode · Design

**Status:** Approved (2026-12-03)
**Requirements:** [requirements.md](requirements.md) (approved)

## 1. Window

- In Full mode each monitor's garland window covers the **whole work area** (was: a strip at its top). `placement::compute(monitor, size, mode)`: Top → height = strip height (as now); Full → height = `work_area.height`.
- Still one window per monitor, click-through, not focusable (001 §2). Switching mode re-runs `garlands::sync`, which resizes every window, then the WebViews are told (§4).
- A transparent window covering the work area does not count as full screen on Windows (it does not cover the taskbar).

## 2. Geometry (`garland.js`)

An edge is laid out in **local coordinates**: `u` along the edge (0…L), `v` toward the center (0 = the screen edge). The existing Top layout is the special case "top edge, no corner leads".

```
layoutEdge(L, config, lead) → { anchors, arcs, bulbs }   // local coordinates
```

- **Corner leads (R2.4):** in Full mode the festoons span `[lead, L − lead]`; from the corner to `lead` the cable runs straight along the edge at `v = anchorY`. `lead` = the depth of the band, glow included: `anchorY + sag + bulbHeight + glow` (about 62 px at Medium). *Changed during implementation:* `sag + bulbHeight` was not enough with 6 bulbs per arc (the test found bulbs 8 px apart at a corner). Arcs: `n = max(1, round((L − 2·lead) / arcWidth))`.
- **Why leads:** without them, the first bulb of the top edge and the first bulb of the left edge both lean toward the corner and cross (checked numerically: at Medium their axes intersect about 23 px from the corner). With the lead, the nearest bulbs of two edges are more than a bulb width apart; a test checks it for every size, bulbs-per-arc value and a range of screen sizes.
- **Edges and transforms (clockwise from the top-left corner):**

| Edge | Local `(u, v)` → screen `(x, y)` | Bulb rotation |
|------|-----------------------------------|---------------|
| Top | `(u, v)` | `angle` |
| Right | `(W − v, u)` | `angle + 90°` |
| Bottom | `(W − u, H − v)` | `angle + 180°` |
| Left | `(v, H − u)` | `angle + 270°` |

  Top and bottom have length `W`, right and left `H`. Each transform is a rotation plus a translation, so local +v (the bulb's "down") always points toward the center.
- `layoutFrame(W, H, config)` → `{ bulbs, cable, corners, bands }` in screen coordinates. The edges' cables meet at `(anchorY, anchorY)` from each corner, so the path is continuous; `cable` is a list of path commands (`move`, `line`, `quad` with transformed points: a quadratic Bézier stays a quadratic Bézier under rotation and translation).
- **Colors (R2.5):** assigned cyclically along the whole frame, clockwise. If the last bulb would match the first (the frame closes), it gets a color different from both neighbors. With a **two-color** theme and an odd number of bulbs that is impossible: the two bulbs where the frame closes (at the top-left corner, more than two leads apart) may match. The even/odd alternation follows the same global order.
- `layoutGarland(W, config)` (Top mode) keeps its current output, so 001's tests and look are unchanged (R2.6).

## 3. Drawing (`main.js`)

- Same pipeline: cached cable layer, sprites, capped loop that sleeps during holds.
- **Dirty bands (R3.2):** in Full mode a frame only clears and redraws the four edge **bands** (depth = `lead` + glow), never the empty middle of the screen. The cable layer is copied band by band (`drawImage` with source rectangles).

## 4. Settings and events

- `settings.rs`: `Mode` enum (`top` default, `full`), field `"mode"`.
- The WebView needs several settings now (mode here, and the 006 preferences). The `garland:size` event becomes **`garland:appearance`**, carrying every appearance setting at once: `{ size, mode, theme, bulbsPerArc, speed, glow }`. `window.__COZY__` carries the same fields plus `paused`.
- Tray: **Edges** submenu (*Top Only* / *All Edges*).

## 5. Risks

| # | Risk | Mitigation |
|---|------|------------|
| 1 | A large transparent canvas costs more to composite, per monitor | Dirty bands (§3); the loop still sleeps during holds; measured in the checklist |
| 2 | macOS: a window covering the work area could interfere with Mission Control or screenshots | It is click-through and at the same level as now; check in the checklist |
| 3 | Very small work areas (e.g. a portrait monitor at Large size): the two leads plus one arc do not fit | `n` is at least 1 and the arc shrinks to fit; a test covers 800 × 600 at Large |
