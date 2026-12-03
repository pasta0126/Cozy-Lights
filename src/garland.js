// Garland geometry (design §3). Pure functions: no DOM access, so they can be
// tested with `node --test`.

/**
 * @typedef {{ x0: number, x1: number }} Arc
 * @typedef {{ x: number, y: number }} Anchor
 * @typedef {{ x: number, y: number, angle: number, colorIndex: number }} Bulb
 */

/**
 * Lays out the garland across a strip of the given width.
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
  const { arcWidth, sag, anchorY, bulbsPerArc, palette } = config;
  const n = Math.max(1, Math.round(width / arcWidth));
  const a = width / n;

  const anchors = [];
  for (let i = 0; i <= n; i++) anchors.push({ x: i * a, y: anchorY });

  const arcs = [];
  const bulbs = [];
  for (let i = 0; i < n; i++) {
    const x0 = i * a;
    arcs.push({ x0, x1: x0 + a });
    for (let k = 0; k < bulbsPerArc; k++) {
      const t = (k + 0.5) / bulbsPerArc;
      bulbs.push({
        x: x0 + t * a,
        y: cableY(t, config),
        angle: Math.atan(cableSlope(t, a, config)),
        colorIndex: bulbs.length % palette.length,
      });
    }
  }
  return { arcs, anchors, bulbs };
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
