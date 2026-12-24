// The actors' bodies indoors, as solids: each actor's hull pieces
// (hulls.mjs), the one list the indoor painter (draw/indoors.mjs)
// and the sim's solids (solids_indoors.mjs) both take, so no actor is ever
// solid but unpainted, or painted but not solid (the wife, 12-22, was
// neither till both lists were mended). A robot's hull stops short of its
// hands: a hand on what it holds is no collision; a cat's tail bends round
// what it meets (catHull, no tail).
//
//   bodiesIndoors(world) -> [{ name, pieces }]   the husband, the wife, the dog, the cat: those in the scene

import { robotHull, dogHull, catHull } from "./hulls.mjs";
import { robotPose } from "./robot_pose.mjs";
import { SCALE } from "../actors/husband/size.mjs";
import { SCALE as WIFE } from "../actors/wife/size.mjs";

const named = (piece, name) => Object.assign(piece, { name });

export function bodiesIndoors(world) {
  const a = world.actors, out = [];
  if (a.husband) out.push({ name: "husband", pieces: robotHull(a.husband, robotPose("husband", a.husband, SCALE), SCALE, false) });
  if (a.wife) out.push({ name: "wife", pieces: robotHull(a.wife, robotPose("wife", a.wife, WIFE), WIFE, false) });
  if (a.dog) out.push({ name: "dog", pieces: [named(dogHull(a.dog, world.t), "body")] });
  if (a.cat) out.push({ name: "cat", pieces: [named(catHull(a.cat, world.t, false), "body")] });
  return out;
}
