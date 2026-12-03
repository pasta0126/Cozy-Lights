// Garland geometry (001 design §3, 004 design §2). Pure functions: no DOM
// access, so they can be tested with `node --test`.

import { bulbHeight } from './config.js';

/**
 * @typedef {{ x0: number, x1: number }} Arc
 * @typedef {{ x: number, y: number }} Anchor
 * @typedef {{ x: number, y: number, angle: number, colorIndex: number, styleIndex: number }} Bulb
 * @typedef {{ type: 'move' | 'line', x: number, y: number }
 *         | { type: 'quad', cx: number, cy: number, x: number, y: number }} PathCommand
 * @typedef {{ x: number, y: number, w: number, h: number }} Rect
 */

/**
 * Lays out the Top-mode garland across a strip of the given width (001).
 *
 * - n = max(1, round(W / arcWidth)) equal arcs, with anchors at both ends (R3.3).
 * - Each arc is the parabola y(t) = anchorY + 4·sag·t·(1−t), t ∈ [0,1] (R3.2).
 * - Bulbs sit at t_k = (k + 0.5) / bulbsPerArc, rotated by the cable slope (R3.4).
 * - Colors are assigned cyclically along the whole garland (R4.3).
 *
 * @param {number} width  strip width in logical px
 * @param {{ arcWidth: number, sag: number, anchorY: number, bulbsPerArc: number, palette: string[] }} config
 * @returns {{ arcs: Arc[], anchors: Anchor[], bulbs: Bulb[] }}
 */
export function layoutGarland(width, config) {
  const edge = layoutEdge(width, config, 0, 0);
  edge.bulbs.forEach((b, i) => (b.colorIndex = i % config.palette.length));
  assignStyles(edge.bulbs, config);
  return edge;
}

/**
 * Lays out one edge in local coordinates: x along the edge (0…length),
 * y toward the center of the screen. Festoons span [lead, length − lead];
 * from `start` to `lead` (and mirrored at the end) the cable runs straight.
 * colorIndex is left for the caller.
 */
export function layoutEdge(length, config, lead, start = 0) {
  const { arcWidth, anchorY, bulbsPerArc } = config;
  const inner = Math.max(1, length - 2 * lead);
  const n = Math.max(1, Math.round(inner / arcWidth));
  const a = inner / n;

  const anchors = [];
  for (let i = 0; i <= n; i++) anchors.push({ x: lead + i * a, y: anchorY });

  const arcs = [];
  const bulbs = [];
  for (let i = 0; i < n; i++) {
    const x0 = lead + i * a;
    arcs.push({ x0, x1: x0 + a });
    for (let k = 0; k < bulbsPerArc; k++) {
      const t = (k + 0.5) / bulbsPerArc;
      bulbs.push({
        x: x0 + t * a,
        y: cableY(t, config),
        angle: Math.atan(cableSlope(t, a, config)),
        colorIndex: 0,
        styleIndex: 0,
      });
    }
  }

  /** @type {PathCommand[]} */
  const cable = [{ type: 'move', x: start, y: anchorY }];
  if (lead > start) cable.push({ type: 'line', x: lead, y: anchorY });
  for (const arc of arcs) {
    const cp = arcControlPoint(arc, config);
    cable.push({ type: 'quad', cx: cp.x, cy: cp.y, x: arc.x1, y: anchorY });
  }
  if (length - start > arcs.at(-1).x1) cable.push({ type: 'line', x: length - start, y: anchorY });

  return { arcs, anchors, bulbs, cable };
}

/**
 * Lays out the Full-mode frame (004): every edge of a W × H area, clockwise
 * from the top-left corner, with festoons bowing toward the center, bulbs
 * pointing inward, and straight "corner leads" so bulbs of two edges never
 * overlap at a corner (004 R2.4, design §2).
 *
 * @returns {{ bulbs: Bulb[], cable: PathCommand[], corners: Anchor[], bands: Rect[], lead: number, topAnchors: Anchor[] }}
 */
export function layoutFrame(W, H, config) {
  const { anchorY, palette } = config;
  const lead = frameLead(config);
  const depth = frameDepth(config);
  const r90 = Math.PI / 2;
  // Local (u, v) → screen (x, y), and the bulb rotation, per edge (004 design §2).
  const edges = [
    { length: W, rot: 0, map: (u, v) => [u, v] },
    { length: H, rot: r90, map: (u, v) => [W - v, u] },
    { length: W, rot: 2 * r90, map: (u, v) => [W - u, H - v] },
    { length: H, rot: 3 * r90, map: (u, v) => [v, H - u] },
  ];

  const bulbs = [];
  /** @type {PathCommand[]} */
  const cable = [];
  /** Hooks of the top edge, where ornaments hang (003 R2.3). */
  let topAnchors = [];
  for (const [i, e] of edges.entries()) {
    // Leads shrink on edges too short for two leads and one arc (004 risk 3).
    const edgeLead = Math.min(lead, Math.max(anchorY, (e.length - config.arcWidth / 2) / 2));
    const local = layoutEdge(e.length, config, edgeLead, anchorY);
    if (i === 0) topAnchors = local.anchors;
    for (const b of local.bulbs) {
      const [x, y] = e.map(b.x, b.y);
      bulbs.push({ x, y, angle: b.angle + e.rot, colorIndex: 0, styleIndex: 0 });
    }
    for (const c of local.cable) {
      if (c.type === 'move' && i > 0) continue; // continuous: each edge starts where the last ended
      const [x, y] = e.map(c.x, c.y);
      if (c.type === 'quad') {
        const [cx, cy] = e.map(c.cx, c.cy);
        cable.push({ type: 'quad', cx, cy, x, y });
      } else {
        cable.push({ type: c.type, x, y });
      }
    }
  }

  assignFrameColors(bulbs, palette.length);
  assignStyles(bulbs, config);

  const corners = [
    { x: anchorY, y: anchorY },
    { x: W - anchorY, y: anchorY },
    { x: W - anchorY, y: H - anchorY },
    { x: anchorY, y: H - anchorY },
  ];
  const bands = [
    { x: 0, y: 0, w: W, h: depth },
    { x: 0, y: H - depth, w: W, h: depth },
    { x: 0, y: depth, w: depth, h: H - 2 * depth },
    { x: W - depth, y: depth, w: depth, h: H - 2 * depth },
  ].filter((r) => r.w > 0 && r.h > 0);
  return { bulbs, cable, corners, bands, lead, topAnchors };
}

/** Straight cable from each corner before the festoons start (004 design §2). */
export function frameLead(config) {
  return frameDepth(config);
}

/** Depth of the band each edge needs, including the glow. */
export function frameDepth(config) {
  return config.anchorY + config.sag + bulbHeight(config.bulb) + config.bulb.glow;
}

/**
 * Cyclic colors around a closed frame. If the last bulb would match the first,
 * it takes a color different from both neighbors when the palette allows it.
 */
function assignFrameColors(bulbs, paletteSize) {
  bulbs.forEach((b, i) => (b.colorIndex = i % paletteSize));
  const n = bulbs.length;
  if (n < 3 || paletteSize < 3) return;
  const first = bulbs[0].colorIndex;
  const prev = bulbs[n - 2].colorIndex;
  if (bulbs[n - 1].colorIndex === first) {
    for (let c = 0; c < paletteSize; c++) {
      if (c !== first && c !== prev) {
        bulbs[n - 1].colorIndex = c;
        break;
      }
    }
  }
}

/** Bulb styles in garland order: one style, or Mix repeating (003 R1.1, design §3). */
function assignStyles(bulbs, config) {
  const n = config.bulbStyles?.length ?? 1;
  bulbs.forEach((b, i) => (b.styleIndex = i % n));
}

/** Cable height at parameter t ∈ [0,1] of an arc. */
export function cableY(t, { anchorY, sag }) {
  return anchorY + 4 * sag * t * (1 - t);
}

/** Cable slope dy/dx at parameter t of an arc of width a. */
export function cableSlope(t, a, { sag }) {
  return (4 * sag * (1 - 2 * t)) / a;
}

/**
 * Control point of the quadratic Bézier that is exactly this arc's parabola:
 * a parabola from (x0, anchorY) to (x1, anchorY) with depth `sag` is a
 * quadratic Bézier whose control point is at the middle, 2·sag below the anchors.
 */
export function arcControlPoint(arc, { anchorY, sag }) {
  return { x: (arc.x0 + arc.x1) / 2, y: anchorY + 2 * sag };
}
