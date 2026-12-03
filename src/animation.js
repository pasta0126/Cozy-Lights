// Even/odd alternating cross-fade (design §5). Pure functions of time: no
// per-bulb state and no DOM access, so they can be tested with `node --test`.

/** Smooth 0→1 easing, flat at both ends. */
export function ease(x) {
  const c = Math.min(1, Math.max(0, x));
  return (1 - Math.cos(Math.PI * c)) / 2;
}

/** Length of a full cycle (even lit → odd lit → even lit), in ms. */
export function cycleLength({ hold, fade }) {
  return 2 * (hold + fade);
}

/**
 * How lit the even group is at time t, in [0,1].
 * Even hold (1) → fade down → odd hold (0) → fade up.
 */
export function phase(t, cfg) {
  const { hold, fade } = cfg;
  const u = mod(t, cycleLength(cfg));
  if (u < hold) return 1;
  if (u < hold + fade) return 1 - ease((u - hold) / fade);
  if (u < 2 * hold + fade) return 0;
  return ease((u - 2 * hold - fade) / fade);
}

/** Brightness of bulb `index` at time t, in [dim, 1] (R4.1, R4.2). */
export function brightness(index, t, cfg) {
  const p = phase(t, cfg);
  return cfg.dim + (1 - cfg.dim) * (index % 2 === 0 ? p : 1 - p);
}

/** Whether nothing changes at time t (one of the two holds). */
export function isHolding(t, cfg) {
  const { hold, fade } = cfg;
  const u = mod(t, cycleLength(cfg));
  return u < hold || (u >= hold + fade && u < 2 * hold + fade);
}

/** When the next fade starts. Returns t itself if a fade is in progress. */
export function nextChangeAt(t, cfg) {
  const { hold, fade } = cfg;
  const u = mod(t, cycleLength(cfg));
  const start = t - u;
  if (u < hold) return start + hold;
  if (u >= hold + fade && u < 2 * hold + fade) return start + 2 * hold + fade;
  return t;
}

/**
 * Brightness during a pause/resume transition that started at `start`:
 * eases from `from` (the brightness when the transition began) to `to`.
 */
export function transition(from, to, t, start, cfg) {
  return from + (to - from) * ease((t - start) / cfg.fade);
}

/** Whether a transition that started at `start` is complete. */
export function isSettled(t, start, cfg) {
  return t - start >= cfg.fade;
}

function mod(a, n) {
  return ((a % n) + n) % n;
}
