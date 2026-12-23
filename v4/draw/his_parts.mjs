// The husband drawn part by part for the cover order (docs/depth-order.md):
// each part his figure paints on its own (each thigh and shin, upper arm
// and forearm, his torso, his head) an object with its own hull pieces
// (world/hulls.mjs robotHull, as solid: his hands are on what they touch, so his
// hull stops short of them), all owned by him, so two parts meeting at a
// joint take no order between them.
//
//   hisParts(cam, h, t) -> [{ name, owner, pieces, draw(ctx) }]   h his stored numbers, t the frame's time

import { figure } from "./figures.mjs";
import { robotPose } from "../world/robot_pose.mjs";
import { robotHull } from "../world/hulls.mjs";
import { SCALE } from "../actors/husband/size.mjs";

// Which hull pieces each of his drawn parts is (world/hulls.mjs robotHull names them).
const HIS_PIECES = { "left thigh": /^left thigh$/, "left shin": /^left (shin|foot)$/, "right thigh": /^right thigh$/, "right shin": /^right (shin|foot)$/, "left upper arm": /^left upper arm$/, "left forearm": /^left forearm$/, "right upper arm": /^right upper arm$/, "right forearm": /^right forearm$/, torso: /^torso$/, head: /^head$/ };

export function hisParts(cam, h, t) {
  const fig = figure(cam, "husband", h, t), hull = robotHull(h, robotPose("husband", h, SCALE), SCALE, false);
  const mine = [...fig.parts].sort((p, q) => q.d - p.d);
  return mine.map((p) => ({ name: `husband's ${p.name}`, owner: "husband", pieces: hull.filter((b) => HIS_PIECES[p.name].test(b.name)), draw: p.draw }));
}
