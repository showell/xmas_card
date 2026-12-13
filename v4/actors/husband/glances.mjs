// The husband's glances, as he works with the tree: his head turns (pose
// `headTurn`, `headTilt`) to what he would look at, holds a moment, and
// comes back. He glances at the dog as the tree comes clear of the truck
// (where is it, before he turns with 2.4 m of tree?), and the first time
// it gets up (it moved; he notices); down the road as he sets off with
// the tree (checking the street); and at the dog as he goes to set it
// down (is it clear?), if he can see it without turning round, and then
// back down the road.
// He never looks at the camera: the road he looks down is the street to
// the east, away from where the camera stands.
//
//   GLANCE                          how long a glance holds, seconds
//   looks(me, view, why) -> { headTurn, headTilt, twist } or {}   his head (and
//     shoulders) this frame, or nothing when he isn't glancing;
//     `why` starts a glance: "dog", "road" or "tree" (or nothing). Writes
//     `me.glance` ({ at, until }) and `me.sawDogUp`.
//   eyesOn(me, view, at) -> the same, looking at `at` all along ("tree": the
//     part of it nearest him)

import { wrap } from "../../world/ground.mjs";
import { LENGTH, pointAt } from "../../props/tree.mjs";
import { stationNearest } from "../../props/tree_carry.mjs";

export const GLANCE = 1.2;
// His eyes' height, metres; the most his head turns on his shoulders and tips, radians.
const EYES = 1.55, MOST_TURN = 1.2, MOST_TILT = 0.5;
// Glancing further round than his head turns, he turns his shoulders too, this far at most, radians.
const MOST_TWIST = 0.5;
// Further round than his head and shoulders turn by more than this, it is behind him, radians.
const BEHIND = 0.5;
// Down the road: this far east of him along the street's middle (z 0), at a car's height, metres.
const DOWN_THE_ROAD = 15;

function point(me, world, at) {
  if (at === "dog") { const d = world.actors.dog; return d ? [d.x, 0.4, d.z] : null; }
  if (at === "tree") return pointAt(world.tree, Math.max(0, Math.min(LENGTH, stationNearest(world.tree, [me.x, 0, me.z]))));
  return [me.x + DOWN_THE_ROAD, 1.0, 0];
}

export function looks(me, view, why, shoulders = true) {
  const dog = view.world.actors.dog;
  if (dog && !me.sawDogUp && dog.attention && dog.attention !== "lying") { me.sawDogUp = true; why = why ?? "dog"; }
  if (why) me.glance = { at: why, until: view.t + GLANCE };
  const g = me.glance, p = g && view.t < g.until ? point(me, view.world, g.at) : null;
  if (!p) return {};
  // Round to it from his hips: his head as far as it turns, his shoulders the rest.
  const dx = p[0] - me.x, dz = p[2] - me.z, round = wrap(Math.atan2(dx, dz) - me.heading);
  // Behind him, he doesn't crane round for it; a little past his reach, he
  // looks as far round as he turns.
  const most = shoulders ? MOST_TWIST : 0;
  if (Math.abs(round) > MOST_TURN + most + BEHIND) return {};
  // His shoulders turn only for what his head can't reach; else they stay as they are.
  const extra = Math.sign(round) * Math.min(most, Math.max(0, Math.abs(round) - MOST_TURN)), shoulders_ = extra !== 0 ? { twist: extra } : {};
  const turned = extra !== 0 ? extra : me.pose.twist ?? 0, head = round - turned;
  const tilt = Math.atan2(EYES - p[1], Math.hypot(dx, dz)) - (me.pose.lean ?? 0) / 2;
  return { headTurn: Math.sign(head) * Math.min(MOST_TURN, Math.abs(head)), ...shoulders_, headTilt: Math.max(-MOST_TILT, Math.min(MOST_TILT, tilt)) };
}

// Looking at something all along (the tree in the bed, as he walks round
// to it): his head only, his shoulders square to his walk.
export function eyesOn(me, view, at) {
  me.glance = { at, until: view.t + 1 / 30 };
  return looks(me, view, null, false);
}
