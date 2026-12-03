// Adjustable parameters for the garland (design §3). Every geometry and
// animation value is read from here: no magic numbers elsewhere (T2.1).

export const CONFIG = {
  /** Window height in logical px. Must match STRIP_HEIGHT_LOGICAL in placement.rs. (R3.6) */
  stripHeight: 100,
  /** Target width of each arc, in logical px. (R3.6) */
  arcWidth: 300,
  /** Cable sag at the middle of each arc, in logical px. (R3.6) */
  sag: 45,
  /** Y of the anchor points, in logical px. */
  anchorY: 3,
  /** Bulbs per arc. (R3.5) */
  bulbsPerArc: 4,
  /** Cable stroke width, in logical px. */
  cableWidth: 2,
  /** Cable color. */
  cableColor: '#1f3a1f',
  /** Frame-rate cap for the animation loop. (R6.1) */
  maxFps: 30,

  /** Bulb size, in logical px. The anchor point is the top center (socket). */
  bulb: {
    socketWidth: 7,
    socketHeight: 7,
    glassWidth: 13,
    glassHeight: 20,
    /** Extra room around the glass for the glow when lit. */
    glow: 14,
    socketColor: '#24402a',
  },

  /** Bulb colors, assigned cyclically along the garland. (R4.3) */
  palette: [
    '#ff3b30', // red
    '#34c759', // green
    '#2f7bff', // blue
    '#ffcc00', // yellow
    '#ffe2a8', // warm white
  ],
};

/** Total bulb height (socket + glass), in logical px. */
export function bulbHeight(bulb) {
  return bulb.socketHeight + bulb.glassHeight;
}
