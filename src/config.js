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
    /** Image bulbs (003 design §3): how much of the gray glass's own light is
     *  screened back over the tint when lit (the hot core), and how much the
     *  dim glass is lifted toward its color so it does not look black. */
    coreLight: 0.4,
    offLift: 0.15,
    /** Widest glass, as a multiple of glassWidth (003 R1.4). */
    maxGlassWidth: 2,
  },

  /** Snowfall from the lights (010 design §3). Lengths in logical px. */
  snow: {
    /** Lowest point, as a share of the work-area height. Must match SNOW_DEPTH in placement.rs. */
    maxDepth: 0.3,
    /** New flakes per second per 1000 px of width. */
    rate: 2.5,
    /** Most flakes at once per window. */
    max: 80,
    /** Flake size range, as a multiple of the bulb height. */
    size: [0.2, 0.7],
    /** Sideways offset at birth, ± this × bulb height around the bulb. */
    jitter: 0.35,
    /** Below this size (× bulb height) a flake is a soft dot. */
    dotBelow: 0.28,
    /** Fall speed of the smallest and largest flakes, px/s (±20 % each). */
    speed: [12, 34],
    /** Sideways sway: amplitude (px) and angular speed (rad/s) ranges. */
    sway: [2, 7],
    swaySpeed: [0.6, 1.4],
    /** Spin speed range, degrees per second (either direction). */
    spin: [6, 30],
    /** Where each flake is gone, as a share of maxDepth. */
    end: [0.55, 1],
    /** Fade-in at birth, ms. */
    fadeIn: 400,
    /** Longest step simulated at once, ms. */
    maxStep: 100,
  },

  /** Ornaments (003 R2.7, design §4). */
  ornament: {
    /** Height as a multiple of the bulb height. */
    height: 1.3,
    /** Widest ornament, as a multiple of its height. */
    maxWidth: 1.1,
    /** Clearance from the bulbs, in logical px at Large. */
    margin: 2,
    /** Shortest thread, as a multiple of the bulb height (R2.2, 1.3.1). */
    minDrop: 0.5,
  },

  /** Bulb colors, assigned cyclically along the garland (001 R4.3). The Classic theme. */
  palette: ['#ff3b30', '#34c759', '#2f7bff', '#ffcc00', '#ffe2a8'],

  /** Strength of the halo around lit bulbs (006 R4). */
  glow: 1,
};

const RED = '#ff3b30';
const GREEN = '#34c759';
const BLUE = '#2f7bff';
const YELLOW = '#ffcc00';
const WARM_WHITE = '#ffe2a8';
const COOL_WHITE = '#e6f0ff';

/** Color themes (006 R1). Ids must match `Theme` in src-tauri/src/settings.rs. */
export const THEMES = {
  classic: [RED, GREEN, BLUE, YELLOW, WARM_WHITE],
  'warm-white': [WARM_WHITE],
  'cool-white': [COOL_WHITE],
  'red-green': [RED, GREEN],
  'blue-white': [BLUE, COOL_WHITE],
};

/** Bulbs per arc choices (006 R2). Must match `BulbsPerArc` in settings.rs. */
export const BULBS_PER_ARC = [3, 4, 5, 6];

/**
 * Animation speeds (006 R3, 005 R2.1). Ids must match `Speed` in settings.rs.
 * hold/fade (ms) are the Alternate timings; factor scales time for the other effects.
 */
export const SPEEDS = {
  slow: { hold: 4000, fade: 1500, factor: 0.5 },
  normal: { hold: 2000, fade: 1000, factor: 1 },
  fast: { hold: 1000, fade: 500, factor: 2 },
};

/** Light effects (005 R1). Ids must match `Effect` in settings.rs and EFFECTS in effects.js. */
export const EFFECT_NAMES = [
  'alternate', 'twinkle', 'chase', 'waves', 'breathe', 'breathe-flash', 'fill', 'steady', 'cycle', 'shuffle',
];

/** Duration of the blend when switching effects, pausing or changing speed (ms). */
export const SWITCH_FADE = 1000;

/** Halo strength factors (006 R4). Ids must match `Glow` in settings.rs. */
export const GLOWS = { soft: 0.55, normal: 1, strong: 1.5 };

/** Edge modes (004 R1). Ids must match `Mode` in settings.rs. */
export const MODES = ['top', 'full'];

/**
 * Bulb styles (003 R1). Ids must match `BulbStyle` in settings.rs; each lists
 * the artwork used along the garland (art ids in src/art/manifest.js).
 */
export const ART_STYLES = ['classic', 'globe', 'star', 'bell'];
export const BULB_STYLES = {
  ...Object.fromEntries(ART_STYLES.map((id) => [id, [id]])),
  mix: ART_STYLES,
};

/**
 * Ornament sets (003 R2.1). Ids must match `Ornaments` in settings.rs.
 * `types` fill the hooks in turn; `specials` appear once each (R2.9).
 */
export const ORNAMENT_SETS = {
  none: { types: [], specials: [] },
  classic: { types: ['bauble', 'bell', 'snowflake'], specials: [] },
  sweets: { types: ['candy-cane', 'gingerbread'], specials: [] },
  woodland: { types: ['tree', 'holly'], specials: [] },
  catalan: { types: [], specials: ['tio', 'caganer'] },
  all: {
    types: ['bauble', 'candy-cane', 'tree', 'bell', 'gingerbread', 'holly', 'snowflake'],
    specials: ['tio', 'caganer'],
  },
};

/** Ornaments that take the theme's colors (003 R2.6). */
export const TINTED_ORNAMENTS = ['bauble', 'bell', 'snowflake'];

/** The 1.0 look: what every missing or invalid choice falls back to (006 R5.2). */
export const DEFAULT_APPEARANCE = {
  size: 'medium',
  mode: 'top',
  theme: 'classic',
  bulbsPerArc: 4,
  speed: 'normal',
  glow: 'normal',
  effect: 'alternate',
  bulbStyle: 'classic',
  ornaments: 'none',
  ornamentSeed: 0,
  snow: false,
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
  const f = Object.hasOwn(SIZES, size) ? SIZES[size] : SIZES[DEFAULT_SIZE];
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

/**
 * The effective config for a set of appearance choices (006 design §1):
 * size scaling, edge mode, palette, bulbs per arc, timings and glow.
 * Unknown values fall back to DEFAULT_APPEARANCE.
 */
export function appearanceConfig(config, appearance = {}) {
  const a = normalizeAppearance(appearance);
  const scaled = scaledConfig(config, a.size);
  return {
    ...scaled,
    mode: a.mode,
    palette: THEMES[a.theme],
    bulbsPerArc: a.bulbsPerArc,
    animation: { ...config.animation, ...SPEEDS[a.speed] },
    glow: GLOWS[a.glow],
    effect: a.effect,
    bulbStyles: BULB_STYLES[a.bulbStyle],
    ornaments: ORNAMENT_SETS[a.ornaments],
    ornamentSeed: a.ornamentSeed,
    snowOn: a.snow,
  };
}

/** Replaces every unknown value with its default. */
export function normalizeAppearance(appearance = {}) {
  const d = DEFAULT_APPEARANCE;
  const pick = (value, valid, fallback) => (valid(value) ? value : fallback);
  return {
    size: pick(appearance.size, (v) => Object.hasOwn(SIZES, v), d.size),
    mode: pick(appearance.mode, (v) => MODES.includes(v), d.mode),
    theme: pick(appearance.theme, (v) => Object.hasOwn(THEMES, v), d.theme),
    bulbsPerArc: pick(appearance.bulbsPerArc, (v) => BULBS_PER_ARC.includes(v), d.bulbsPerArc),
    speed: pick(appearance.speed, (v) => Object.hasOwn(SPEEDS, v), d.speed),
    glow: pick(appearance.glow, (v) => Object.hasOwn(GLOWS, v), d.glow),
    effect: pick(appearance.effect, (v) => EFFECT_NAMES.includes(v), d.effect),
    bulbStyle: pick(appearance.bulbStyle, (v) => Object.hasOwn(BULB_STYLES, v), d.bulbStyle),
    ornaments: pick(appearance.ornaments, (v) => Object.hasOwn(ORNAMENT_SETS, v), d.ornaments),
    ornamentSeed: pick(appearance.ornamentSeed, (v) => Number.isInteger(v) && v >= 0, d.ornamentSeed),
    snow: pick(appearance.snow, (v) => typeof v === 'boolean', d.snow),
  };
}

/** Total bulb height (socket + glass), in logical px. */
export function bulbHeight(bulb) {
  return bulb.socketHeight + bulb.glassHeight;
}
