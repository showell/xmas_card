// What is in the dog's way, as he perceives it (obstacles, as
// world/obstacles.mjs has them): the truck and the tree, in a scene that has them (the
// tree given a wide berth till it rests),
// and his owner's legs; and, since he is aware of how he moves, his owner
// where he will be a moment from now (`AHEAD` seconds on at his pace).
//
//   inHisWay(world, owner) -> obstacles   each { box | segment | circle, clear }
//
// `clear` is how far (metres) he keeps from each. While his owner moves,
// his owner is placed three times: now, half of AHEAD on, and AHEAD on.

import { ends } from "../../props/tree.mjs";
import { footprint } from "../../props/truck.mjs";

// How far ahead he predicts them (seconds).
const AHEAD = 1.0;

export function inHisWay(world, owner) {
  const out = world.truck ? [{ box: footprint(world.truck), clear: 0.35 }] : [];
  const h = owner, tr = world.tree;
  // Now, and a moment from now: his owner moved on along his heading.
  const moves = Math.abs(h.speed) > 0.05 || Math.abs(h.yaw) > 0.05;
  for (const k of moves ? [0, 0.5, 1] : [0]) {
    const at = [h.x + Math.sin(h.heading) * h.speed * AHEAD * k, h.z + Math.cos(h.heading) * h.speed * AHEAD * k];
    if (tr && !tr.inBed) {
      const { base, tip } = ends(tr);
      out.push({ segment: { a: [tip[0], tip[2]], b: [base[0], base[2]] }, clear: tr.resting ? 0.6 : 1.25 });
    }
    out.push({ circle: { c: at, r: 0.35 }, clear: 0.3 });
  }
  return out;
}
