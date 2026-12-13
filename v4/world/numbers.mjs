// A number kept between two bounds; a number moved toward a target by at
// most `step`, never past it.
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const approach = (v, target, step) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step));
