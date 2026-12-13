// The cat's drawn parts beyond his skeleton (actors/cat/skeleton.mjs): his
// head, from the neck's pivot (turned straight ahead, level): a round
// skull, a short muzzle, a small pink nose, almond eyes, and pointed ears
// standing up, which flick (`pose.flick`); and how thick his legs and tail
// are.

export const HEAD = {
  skull: [0.04, 0.035, 0, 0.05], muzzle: [[0.082, 0.012, 0, 0.026]], nose: [0.106, 0.02, 0, 0.008],
  eye: [0.072, 0.045, 0.024, 0.011],
};
// An ear on his `side` (-1 left, 1 right): front base, tip, back base; a
// flick turns its tip out a little.
export function ears(o, side) {
  const flick = o.pose.flick ?? 0.5;
  return [[0.05, 0.065, side * 0.022], [0.022, 0.11, side * (0.04 + 0.012 * flick)], [0.0, 0.066, side * 0.045]];
}
// Leg widths (metres), root to paw; the tail's.
export const LEG = [0.034, 0.027, 0.021, 0.019], TAIL = [0.026, 0.022, 0.018, 0.013];
