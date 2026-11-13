/** Spacing between dot centres, in CSS pixels. Fixed so the pattern keeps its scale at any width. */
export const DOT_SPACING = 14;
/** Largest dot radius, in CSS pixels. */
export const DOT_MAX_RADIUS = 3.4;
/** Smallest dot radius, in CSS pixels. */
export const DOT_MIN_RADIUS = 0.4;
/** Wave speed in radians per second. */
export const WAVE_SPEED = 2.2;

/** Dot radius at a point and time: a slow diagonal wave between the min and max radius. */
export function dotRadius(x: number, y: number, seconds: number): number {
  const wave =
    (Math.sin(x * 0.012 + seconds * WAVE_SPEED) *
      Math.cos(y * 0.014 - seconds * WAVE_SPEED * 0.7) +
      1) /
    2;
  return DOT_MIN_RADIUS + (DOT_MAX_RADIUS - DOT_MIN_RADIUS) * wave;
}
