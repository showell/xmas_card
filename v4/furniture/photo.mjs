// The holiday photo on the living room's west wall (Steve 12-24: "a picture of the 'family'
// (husband, wife, and dog, but no cat) on vacation in a sunny place with palm trees"): a framed
// print hung flat on a wall, landscape, 2.5 times his torso each way ("roughly the dimensions of the
// husband's torso, but landscape"; then "about 2.5x bigger in both dimensions. I underestimated the
// size originally"). Its frame is a block (draw/block.mjs: its hull and its paint,
// one geometry); the picture (photo_art.mjs) is drawn on the frame's front face, every point of
// it a world point in that face's plane, projected through the camera, so it is true from every
// angle. Placed by house/furnishings.mjs (hangings). Metres; it faces `heading`, into the room.
//
//   SIZE                    across and tall (his torso as drawn, BIGGER times, the longer side across), its depth
//                           off the wall, the frame's border
//   TORSO                   his torso as drawn: { wide, tall }, metres
//   blocks(p) -> [block]    p { at [x, z], heading, y (its middle's height) }: the frame
//   pictureAt(p) -> (a, b) -> [x, y, z]   a point of the picture inside the frame, a across from
//                           its left (as one facing it sees it) and b up from its bottom, both 0 to 1
//   paint(ctx, cam, p)

import { block, lit, paintBlock } from "../draw/block.mjs";
import { faces } from "../draw/polygons.mjs";
import { rig } from "../world/robot_rig.mjs";
import { PHYSIQUE, STANDING_HIP } from "../actors/husband/lifting_body.mjs";
import { SCALE } from "../actors/husband/size.mjs";
import { paintPicture } from "./photo_art.mjs";

// His torso as his rig draws it, standing: its height (torso.height, his units) and its width.
const his = rig({ x: 0, z: 0, heading: 0 }, { physique: PHYSIQUE, hip: STANDING_HIP }, SCALE);
export const TORSO = { wide: (PHYSIQUE.width * SCALE) / 100, tall: (his.torso.height * SCALE) / 100 };
// (Steve 12-24: "about 2.5x bigger in both dimensions".)
const BIGGER = 2.5;
export const SIZE = { across: BIGGER * Math.max(TORSO.wide, TORSO.tall), tall: BIGGER * Math.min(TORSO.wide, TORSO.tall), depth: 0.025, border: 0.03 };
const FRAME = "#4a2f1c";

// Its own axes: across (to the left of one facing it, as he sees it: its own right), up, and
// forward (out of the wall, the way it faces).
const axes = (heading) => ({ across: [-Math.cos(heading), 0, Math.sin(heading)], up: [0, 1, 0], out: [Math.sin(heading), 0, Math.cos(heading)] });

export function blocks({ at, heading, y }) {
  const { across, up, out } = axes(heading);
  return [block("frame", { c: [at[0], y, at[1]], u: [across, up, out], h: [SIZE.across / 2, SIZE.tall / 2, SIZE.depth / 2] })];
}

// The picture lies in the frame's front face, inside its border.
export function pictureAt({ at, heading, y }) {
  const { across, out } = axes(heading), w = SIZE.across - 2 * SIZE.border, h = SIZE.tall - 2 * SIZE.border;
  const o = [at[0] + out[0] * (SIZE.depth / 2) - across[0] * (w / 2), y - h / 2, at[1] + out[2] * (SIZE.depth / 2) - across[2] * (w / 2)];
  return (a, b) => [o[0] + across[0] * w * a, o[1] + h * b, o[2] + across[2] * w * a];
}

export function paint(ctx, cam, p) {
  const [frame] = blocks(p), { out } = axes(p.heading), front = [p.at[0] + out[0] * (SIZE.depth / 2), p.y, p.at[1] + out[2] * (SIZE.depth / 2)];
  paintBlock(ctx, cam, frame, FRAME);
  // The picture shows only from in front of it.
  if (faces(cam, out, front)) paintPicture(ctx, cam, pictureAt(p), (SIZE.across - 2 * SIZE.border) / (SIZE.tall - 2 * SIZE.border), (hex) => lit(hex, out));
}
