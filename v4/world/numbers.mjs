// Small number helpers.
//
//   clamp(v, lo, hi) -> v kept between lo and hi
//   smoothstep(k) -> 0 to 1 as k goes 0 to 1, easing in and out
//   approach(v, target, step) -> v moved toward target by at most step, never past it
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// A k outside 0..1 is not clamped.
export const smoothstep = (k) => k * k * (3 - 2 * k);
export const approach = (v, target, step) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step));
