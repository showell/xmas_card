// What is in the dog's way, as he perceives it (obstacles for
// world/ways.mjs): the truck, the tree (given a wide berth while it is
// held or falling), and his owner's legs; and, since he is aware of how
// they move, his owner and the tree where they will be a moment from now
// (`AHEAD` seconds on at his owner's pace and turn).
//
//   inHisWay(world, owner) -> obstacles   each { box | segment | circle, clear }
//
// `clear` is how far (metres) he keeps from each. While his owner moves,
// his owner and the tree he holds are each placed three times: now, half
// of AHEAD on, and AHEAD on.

import { ends } from "../../props/tree.mjs";
import { footprint } from "../../props/truck.mjs";

// How far ahead he predicts them (seconds).
const AHEAD = 1.0;

export function inHisWay(world, owner) {
  const out = [{ box: footprint(world.truck), clear: 0.35 }];
  const h = owner, tr = world.tree;
  // Now, and a moment from now: his owner moved on along his heading, and
  // turned on by his turn rate, carrying the tree round with him.
  const moves = Math.abs(h.speed) > 0.05 || Math.abs(h.yaw) > 0.05;
  for (const k of moves ? [0, 0.5, 1] : [0]) {
    const turn = h.yaw * AHEAD * k, c = Math.cos(turn), s = Math.sin(turn);
    const at = [h.x + Math.sin(h.heading) * h.speed * AHEAD * k, h.z + Math.cos(h.heading) * h.speed * AHEAD * k];
    // A point carried with him: turned about him (headings turn clockwise), then moved.
    const carried = ([x, z]) => { const dx = x - h.x, dz = z - h.z; return [at[0] + dx * c + dz * s, at[1] - dx * s + dz * c]; };
    if (!tr.inBed) {
      const { base, tip } = ends(tr), held = tr.held && !tr.resting;
      const a = held ? carried([tip[0], tip[2]]) : [tip[0], tip[2]], b = held ? carried([base[0], base[2]]) : [base[0], base[2]];
      out.push({ segment: { a, b }, clear: tr.resting ? 0.6 : 1.25 });
    }
    out.push({ circle: { c: at, r: 0.35 }, clear: 0.3 });
  }
  return out;
}
