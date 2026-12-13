// Blending shapes: numbers, and arrays of them (nested), `k` of the way
// from a to b; and whole shapes (objects of them), key by key.
export const lerp = (a, b, k) => a + (b - a) * k;
export const blend = (a, b, k) => {
  if (typeof a === "number") return lerp(a, b, k);
  return a.map((v, i) => blend(v, b[i], k));
};
export const mix = (A, B, k) => Object.fromEntries(Object.keys(A).map((key) => [key, blend(A[key], B[key], k)]));
