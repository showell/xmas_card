// The armchair: a squat, padded chair, its seat between two arms and in
// front of its back, each a block standing on the floor (they touch, never
// overlap). The cat sits on its seat. Metres; it faces `heading`.
//
//   SIZE                         its width, depth, seat's height, arms' top and width, back's top and depth
//   SEAT                         the seat's height, metres
//   blocks(p) -> [block]         p { at [x, z], heading }: its seat, arms and back (draw/block.mjs)
//   paint(ctx, cam, p)
//   colourOf(name) -> hex           a block's colour, by its name (the painter orders them one by one)
//   pointOn(p, side, fwd) -> [x, z]   a point `side` to its right and `fwd` ahead of its middle
//   spots(p) -> { "on the armchair": [x, z], "before the armchair": [x, z] }   the front half of
//                                its seat, and the floor just in front of it (a cat jumps up from there)

import { block, upright, paintBlocks } from "../draw/block.mjs";

export const SIZE = { width: 0.96, depth: 0.9, seat: 0.44, armTop: 0.62, arm: 0.14, back: 0.98, backDepth: 0.18 };
export const SEAT = SIZE.seat;
const S = SIZE, COLOURS = { seat: "#8c3b3b", arm: "#7a3232", back: "#7a3232" };

// A point `side` to its right and `fwd` ahead of its middle.
export const pointOn = ({ at, heading }, side, fwd) => [at[0] + Math.cos(heading) * side + Math.sin(heading) * fwd, at[1] - Math.sin(heading) * side + Math.cos(heading) * fwd];

export function blocks(p) {
  const inner = S.width - 2 * S.arm, seatDepth = S.depth - S.backDepth;
  return [
    block("seat", upright(pointOn(p, 0, S.backDepth / 2), 0, p.heading, [inner, S.seat, seatDepth])),
    block("left arm", upright(pointOn(p, -(S.width - S.arm) / 2, 0), 0, p.heading, [S.arm, S.armTop, S.depth])),
    block("right arm", upright(pointOn(p, (S.width - S.arm) / 2, 0), 0, p.heading, [S.arm, S.armTop, S.depth])),
    block("back", upright(pointOn(p, 0, -(S.depth - S.backDepth) / 2), 0, p.heading, [inner, S.back, S.backDepth])),
  ];
}

export const colourOf = (n) => COLOURS[n.split(" ").pop()];
export const paint = (ctx, cam, p) => paintBlocks(ctx, cam, blocks(p), colourOf);
export const spots = (p) => ({ "on the armchair": pointOn(p, 0, S.backDepth / 2 + 0.1), "before the armchair": pointOn(p, 0, S.depth / 2 + 0.4) });
