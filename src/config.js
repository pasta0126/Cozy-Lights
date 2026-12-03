// Adjustable parameters for the garland (design §3). These are the Large values;
// see scaledConfig() for the other sizes (design §13). Every geometry and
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

  /** Even/odd alternating cross-fade (design §5, R4.1, R4.5). Times in ms. */
  animation: {
    /** How long one group stays fully lit. */
    hold: 2000,
    /** Cross-fade duration; also used for the pause/resume transition. */
    fade: 1000,
    /** Brightness of the unlit group, so it reads as off glass but not dead. */
    dim: 0.08,
  },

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

/** Garland sizes (R10.1). Must match `Size::factor()` in src-tauri/src/settings.rs. */
export const SIZES = { small: 0.5, medium: 0.7, large: 1 };

/** Default size (R10.3). */
export const DEFAULT_SIZE = 'medium';

/**
 * Returns a copy of `config` with every length scaled for `size` (design §13).
 * Bulbs per arc, frame rate, timings and colors are not scaled.
 */
export function scaledConfig(config, size) {
  const f = SIZES[size] ?? SIZES[DEFAULT_SIZE];
  const { bulb } = config;
  return {
    ...config,
    stripHeight: config.stripHeight * f,
    arcWidth: config.arcWidth * f,
    sag: config.sag * f,
    anchorY: config.anchorY * f,
    cableWidth: config.cableWidth * f,
    bulb: {
      ...bulb,
      socketWidth: bulb.socketWidth * f,
      socketHeight: bulb.socketHeight * f,
      glassWidth: bulb.glassWidth * f,
      glassHeight: bulb.glassHeight * f,
      glow: bulb.glow * f,
    },
  };
}

/** Total bulb height (socket + glass), in logical px. */
export function bulbHeight(bulb) {
  return bulb.socketHeight + bulb.glassHeight;
}
