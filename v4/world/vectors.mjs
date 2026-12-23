// Vectors as plain arrays of numbers ([x, z] or [x, y, z]), any length.
//
//   add(a, b), sub(a, b), mul(a, k), mid(a, b) -> vector
//   dot(a, b), len(a) -> number
//   unit(a) -> a scaled to length 1 (a must not be zero)
//   dot3(a, b), sub3(a, b)   the same for [x, y, z] only, unrolled: for the hot
//                            loops (world/boxes.mjs, draw/cover_order.mjs)

export const add = (a, b) => a.map((v, i) => v + b[i]);
export const sub = (a, b) => a.map((v, i) => v - b[i]);
export const mul = (a, k) => a.map((v) => v * k);
export const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
export const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
export const len = (a) => Math.hypot(...a);
export const unit = (a) => mul(a, 1 / len(a));
export const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
