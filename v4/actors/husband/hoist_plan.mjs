// The hoist, planned once, before he moves (Steve: "do all the trigonometry
// offline once"): from the truck, the tree as it lies in the bed, and his
// body. He nudges its tip east (NUDGE), stands behind the bed's end with his
// striding legs clear, aside of the tree's line just so far that what his
// pulls bring past him clears his body by TOLERANCE, and pulls it toward him
// braced (LEAN), each pull from the deepest point of its top within a
// comfortable arm of his strong shoulder, straight back till his hand is
// NEAR in front of him or the tree's centre of gravity is EDGE_MARGIN inside
// the bed's end; as many pulls as that takes. The tree trails his hand like a
// trailer, from its butt. Worked in the truck's own frame (metres from its
// rear wheel: x right, z forward), then placed in the world.
//
//   planHoist(truck, tree, me) -> { nudge, stand: [x, z], heading, pulls: [{ station, stroke }],
//                                   lean, near, clearance }   stroke along the truck, metres;
//                                   clearance the closest the tree comes to his body

import { LENGTH, CG_FROM_BASE, radiusOf, pointAt } from "../../props/tree.mjs";
import { EDGE_MARGIN } from "../../props/tree_carry.mjs";
import { SIZE as TRUCK } from "../../props/truck_size.mjs";
import { SIZE as BODY } from "../../world/robot_body.mjs";
import { SCALE } from "./size.mjs";
import { STRONG } from "./hands.mjs";
import { walkingLegsAhead } from "./clearance.mjs";
import { CONTACT } from "../../world/boxes.mjs";

// The nudge, east (to his strong side), metres; the pulls' lean, radians;
// how close in front of him his hand comes back to, metres; how far the
// tree's near edge stays from his body, metres.
export const NUDGE = 0.3, LEAN = 1.0, NEAR = 0.35, TOLERANCE = 0.05;
const COMFORT = 0.85;

export function planHoist(truck, tree, me) {
  const M = SCALE / 100, W = (BODY.width / 2) * M, SH = BODY.shoulder * M, TORSO = (BODY.torso - 8) * M, WAIST = 52 * M;
  const comfy = COMFORT * (BODY.upper + BODY.fore - 0.5) * M, END = -TRUCK.wheelToTailgate, stand = walkingLegsAhead(me) + CONTACT;
  const c = Math.cos(truck.heading), s = Math.sin(truck.heading);
  // World <-> truck frame (x right, z forward, from its wheel).
  const toTruck = ([x, , z]) => { const dx = x - truck.x, dz = z - truck.z; return [dx * c - dz * s, dx * s + dz * c]; };
  const toWorld = ([r, f]) => [truck.x + r * c + f * s, truck.z - r * s + f * c];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], len = (v) => Math.hypot(...v), unit = (v) => v.map((x) => x / len(v));
  const at = (t, st) => { const u = unit(sub(t.base, t.tip)); return [t.tip[0] + u[0] * (LENGTH - st), t.tip[1] + u[1] * (LENGTH - st)]; };
  const base = toTruck(pointAt(tree, 0)), tip0 = toTruck(pointAt(tree, LENGTH)), axisY = pointAt(tree, CG_FROM_BASE)[1];
  // The nudge: its tip NUDGE to his strong side, about its butt.
  const u0 = unit(sub(base, [tip0[0] + STRONG * NUDGE, tip0[1]])), nudged = { base, tip: [base[0] - u0[0] * LENGTH, base[1] - u0[1] * LENGTH] };
  const zc = END - stand;
  let shift = 0, result;
  // Aside of its line by his half width, the bundle's radius and TOLERANCE; then further aside by
  // whatever the pulled tree comes closer than that (it trails back toward him).
  for (let round = 0; round < 3; round++) {
    // And clear, too, of its tip as it lies when he walks up, before the nudge: whichever is further aside.
    let rTip = 0;
    for (let st = LENGTH - 0.5; st <= LENGTH; st += 0.02) rTip = Math.max(rTip, radiusOf(st));
    const pulled = at(nudged, LENGTH)[0] - STRONG * (W + radiusOf(LENGTH - 1.2) + TOLERANCE + shift), first = tip0[0] - STRONG * (W + rTip + TOLERANCE);
    const xc = STRONG > 0 ? Math.min(pulled, first) : Math.max(pulled, first);
    const right = [xc + STRONG * SH, zc + TORSO * Math.sin(LEAN)], shY = WAIST + TORSO * Math.cos(LEAN);
    let t = { ...nudged }, worst = Infinity;
    const pulls = [];
    for (let n = 0; n < 5; n++) {
      let station = null;
      for (let st = LENGTH; st >= 0; st -= 0.01) { const p = at(t, st); if (Math.hypot(p[0] - right[0], p[1] - right[1], axisY + radiusOf(st) - shY) <= comfy) station = st; }
      if (station === null) throw new Error("[hoist plan] no part of the tree within his reach");
      const G = at(t, station), cgIn = (tt) => at(tt, CG_FROM_BASE)[1] - END;
      const trail = (P) => { const u = unit(sub(t.base, P)); return { base: [P[0] + u[0] * station, P[1] + u[1] * station], tip: [P[0] - u[0] * (LENGTH - station), P[1] - u[1] * (LENGTH - station)] }; };
      let lo = 0, hi = Math.max(0, G[1] - (zc + NEAR));
      if (cgIn(trail([G[0], G[1] - hi])) < EDGE_MARGIN) for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (cgIn(trail([G[0], G[1] - m])) >= EDGE_MARGIN) lo = m; else hi = m; }
      else lo = hi;
      t = trail([G[0], G[1] - lo]);
      for (let st = 0; st <= LENGTH; st += 0.02) { const p = at(t, st); worst = Math.min(worst, Math.hypot(p[0] - xc, p[1] - zc) - radiusOf(st) - W); }
      pulls.push({ station, stroke: lo });
      if (cgIn(t) <= EDGE_MARGIN + 0.005) break;
    }
    result = { nudge: NUDGE, stand: toWorld([xc, zc]), heading: truck.heading, pulls, lean: LEAN, near: NEAR, clearance: worst };
    shift += Math.max(0, TOLERANCE - worst);
  }
  return result;
}
