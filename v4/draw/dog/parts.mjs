// The dog's drawn parts beyond his skeleton (actors/dog/skeleton.mjs), in
// metres.
//
//   HEAD   his head, from the neck's pivot (turned straight ahead, level),
//          [forward, up, side, radius]: the skull, the muzzle, the nose, the
//          eye (on his right; mirrored for the left), and the ear hanging
//          down its side, an outline of points [forward, up, side] on his
//          right (mirrored for the left)
//   LEG, TAIL   how thick his legs and tail are, root to tip

export const HEAD = {
  skull: [0.09, 0.08, 0, 0.095], muzzle: [[0.19, 0.05, 0, 0.058], [0.245, 0.04, 0, 0.045]], nose: [0.29, 0.045, 0, 0.022],
  eye: [0.155, 0.11, 0.05, 0.018],
  ear: [[0.1, 0.15, 0.07], [0.04, 0.15, 0.085], [0.02, 0.03, 0.115], [0.06, -0.03, 0.11], [0.1, 0.06, 0.1]],
};
// Leg widths (metres), root to paw; the tail's.
export const LEG = [0.075, 0.055, 0.042, 0.036], TAIL = [0.045, 0.035, 0.026, 0.018];
