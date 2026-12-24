// What the operator keeps in frame or leaves out, as points in the world
// [x, y, z] (metres): his subjects. A subject is a name or a mark:
//
//   an actor     "husband", "wife", "dog", "cat": his body as the camera sees it, his breadth
//                each side of where he stands, foot to the top of his head (each actor's size module)
//   "tree"       its two ends
//   a spot       a name in world/places.mjs SPOTS ("the stand"): its place, a little up
//   a mark       { name, pts }: points the scene names (its marks: the door, trim and all);
//                `pts` a list, or pts(world) -> a list for one that moves
//
//   pointsOf(world, subject) -> [[x, y, z]]
//   squareTo(world, a, r, y0, y1) -> [[x, y, z]]   an actor's breadth r each side, square to the lens,
//                                        y0 to y1 up (what pointsOf takes of an actor)
//   BODY                                 name -> [half breadth, height], metres
//   withCamera(world, subject) -> bool   on the camera's side of the walls: in its room
//                                        indoors, outdoors with it outdoors (by its first point)
//   nameOf(subject) -> words             its name, for an error

import { SPOTS, roomAt, isOutdoors } from "../../world/places.mjs";
import { ends } from "../../props/tree.mjs";
import { HEIGHT as HUSBAND } from "../../actors/husband/size.mjs";
import { HEIGHT as WIFE, SCALE as WIFE_SCALE } from "../../actors/wife/size.mjs";
import { TALLEST as CAT } from "../../actors/cat/size.mjs";
import { HALF_LENGTH as DOG_HALF } from "../../actors/dog/size.mjs";

// Each actor's half breadth, as seen, and height, metres.
// (Hers: v1's figure's 0.25 m, at her scale.)
export const BODY = { husband: [0.3, HUSBAND], wife: [0.25 * WIFE_SCALE, WIFE], dog: [DOG_HALF, 0.6], cat: [0.25, CAT] };

export function pointsOf(world, n) {
  if (typeof n === "object") return typeof n.pts === "function" ? n.pts(world) : n.pts;
  const a = world.actors[n];
  if (a && BODY[n]) { const [r, top] = BODY[n], y = a.y ?? 0; return squareTo(world, a, r, y, y + top); }
  if (n === "tree") { const e = ends(world.tree); return [e.base, e.tip]; }
  const s = SPOTS[n];
  if (s) return [[s[0], 0, s[1]], [s[0], 0.4, s[1]]];
  throw new Error(`[operator] no subject called "${n}"`);
}

// An actor's breadth `r` each side of where he stands, square to the camera's line to him (his
// breadth as the lens sees it), from y0 to y1 up.
export function squareTo(world, a, r, y0, y1) {
  const C = world.camera.position, dx = a.x - C[0], dz = a.z - C[2], d = Math.hypot(dx, dz) || 1, across = [dz / d, -dx / d], out = [];
  for (const s of [-r, r]) for (const y of [y0, y1]) out.push([a.x + across[0] * s, y, a.z + across[1] * s]);
  return out;
}

export function withCamera(world, n) {
  const C = world.camera.position, p = pointsOf(world, n)[0], at = [p[0], p[2]], cam = [C[0], C[2]];
  return isOutdoors(cam) ? isOutdoors(at) : roomAt(at) === roomAt(cam);
}

export const nameOf = (n) => (typeof n === "object" ? n.name : n);
