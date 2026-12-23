// His right arm at decorating (scene decorating): where his hand carries a
// ball, and where his elbow goes for where his hand is. Metres, in the world.
//
//   carry(b) -> [x, y, z]          before his chest (b: lifting_body.mjs bodyAt)
//   elbowOf(b, hand) -> [x, y, z]  his elbow's way out from his shoulder

import { add, mul } from "../../../world/vectors.mjs";

// Carrying a ball before his chest: from his right shoulder, forward, down and in, metres.
export const carry = (b) => add(b.shoulders[1], add(mul(b.forward, 0.32), add([0, -0.25, 0], mul(b.right, -0.12))));
// His elbow, by where his hand is: reaching high (above his shoulder's height, less a little), out to
// his right and a little up, over the tree's lower tiers, which stand out further than the branch he
// reaches for; reaching low (below his hips), out, back and down, into the box; else, carrying before
// his chest, tucked down at his side.
export const elbowOf = (b, hand) => {
  const S = b.shoulders[1][1];
  if (hand[1] > S - 0.15) return add(mul(b.right, 0.6), add(mul(b.forward, -0.35), [0, 0.25, 0]));
  if (hand[1] < b.hips[1]) return add(mul(b.right, 0.6), add(mul(b.forward, -0.35), [0, -0.3, 0]));
  return add(mul(b.right, 0.2), add(mul(b.forward, -0.5), [0, -0.5, 0]));
};
