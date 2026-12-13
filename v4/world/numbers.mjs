// A number kept between two bounds; a number moved toward a target by at
// most `step`, never past it.
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// Smoothstep: 0 to 1 as k goes 0 to 1, easing in and out.
export const smoothstep = (k) => k * k * (3 - 2 * k);
export const approach = (v, target, step) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step));
