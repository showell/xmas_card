// The house as slabs (docs/depth-order.md, section 6): each wall a row of
// blocks between its openings, with a lintel over each opening and, at a
// window (the front wall's, and the back wall's), a slab below its sill and one above it; and the front door's
// panel, on its hinge at its angle. One geometry for the painter (indoors,
// each slab is an object in the cover order: whoever stands in a doorway
// shows through it because no slab covers him there) and for the sim (the
// tree dragged indoors never passes into a wall). Slabs stop short of the
// corners where walls meet, so no two overlap. Metres; x east, z north,
// y up.
//
//   THICK                        a wall's thickness
//   slabs(plan) -> [block]       every wall's slabs (draw/block.mjs), named by wall and place
//   doorPanel(plan, angle) -> block   the front door's panel, swung in `angle` radians
//   panelEdge(plan, angle) -> [x, z]  its free edge (where a hand takes it), the middle of its thickness
//   panelKnob(plan, angle, face) -> [x, z]   where a hand holds a knob: KNOB_IN from the free edge,
//                                the hand's breadth off the panel; `face` +1 the face toward the outdoors
//                                when shut (east, swung open), -1 the other
//   OPENING_HEIGHT               each opening's height, by its name

import { block } from "../draw/block.mjs";
import { SIZE as HOUSE } from "./house.mjs";
import { SIZE as DOOR } from "./front_door.mjs";

export const THICK = 0.12;
// The arch is a generous cased opening, taller than the front door (he is a big robot, 2.1 m to his antenna's tip).
// The kitchen's doorway, which he hurries through (scene to-the-kitchen), as tall as the front door.
export const OPENING_HEIGHT = { "front doorway": DOOR.height, arch: 2.3, "kitchen doorway": DOOR.height };
// Short of a corner by half a wall and a hair.
const SHORT = THICK / 2 + 0.012;

// A slab of the wall `w` from a to b along it, y0 to y1 up.
function slab(name, w, a, b, y0, y1) {
  const along = w.z !== undefined, mid = (a + b) / 2, len = b - a;
  const c = along ? [mid, (y0 + y1) / 2, w.z] : [w.x, (y0 + y1) / 2, mid];
  const u = along ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : [[0, 0, 1], [0, 1, 0], [1, 0, 0]];
  return block(name, { c, u, h: [len / 2, (y1 - y0) / 2, THICK / 2] });
}

export function slabs(plan) {
  const top = HOUSE.ceiling, out = [];
  plan.walls.forEach((w, i) => {
    const along = w.z !== undefined, wall = along ? `wall z ${w.z.toFixed(2)}` : `wall x ${w.x.toFixed(2)}`;
    const openings = [...w.gaps.map(([a, b]) => ({ a, b, y0: 0, y1: heightOf(plan, w, a, b) })), ...(w.door ? [{ a: w.door[0], b: w.door[1], y0: 0, y1: DOOR.height }] : [])];
    // The front wall's windows are holes too: a slab below each, one above.
    if (along && w.z === plan.F) for (const win of plan.windows) if (win.x0 >= w.a && win.x1 <= w.b) openings.push({ a: win.x0, b: win.x1, y0: win.y0, y1: win.y1 });
    // And the back wall's (the living room's north window).
    if (along && w.z === plan.B) for (const win of plan.backWindows ?? []) if (win.x0 >= w.a && win.x1 <= w.b) openings.push({ a: win.x0, b: win.x1, y0: win.y0, y1: win.y1 });
    openings.sort((p, q) => p.a - q.a);
    let from = w.a + SHORT;
    openings.forEach((o, k) => {
      if (o.a > from + 1e-6) out.push(slab(`${wall} ${i}.${k}`, w, from, o.a, 0, top));
      // (Its lintel and sill stop short of a corner too.)
      const a = Math.max(o.a, w.a + SHORT), b = Math.min(o.b, w.b - SHORT);
      if (o.y0 > 0) out.push(slab(`${wall} ${i}.${k} below`, w, a, b, 0, o.y0));
      out.push(slab(`${wall} ${i}.${k} above`, w, a, b, o.y1, top));
      from = o.b;
    });
    if (w.b - SHORT > from + 1e-6) out.push(slab(`${wall} ${i} end`, w, from, w.b - SHORT, 0, top));
  });
  return out;
}

// An opening's height: the arch's, a doorway's.
function heightOf(plan, w, a, b) {
  const o = Object.values(plan.openings).find((p) => Math.abs(p.a - a) < 1e-9 && Math.abs(p.b - b) < 1e-9 && (p.x === w.x || p.z === w.z));
  if (!o) throw new Error(`[slabs] no opening at ${a.toFixed(2)} to ${b.toFixed(2)} in a wall`);
  return OPENING_HEIGHT[o.name];
}

// The door's panel: hung on the wall's inner face at its hinge, `angle`
// radians swung in, clear of the wall at every angle.
const PANEL = 0.045, HUNG = THICK / 2 + 0.012;
export function panelEdge(plan, angle) {
  const d = plan.door, [hx, hz] = d.hinge, len = d.width - 0.01;
  return [hx + Math.cos(angle) * len - Math.sin(angle) * PANEL / 2, hz + HUNG + Math.sin(angle) * len + Math.cos(angle) * PANEL / 2];
}
const KNOB_IN = 0.07, HELD_OFF = 0.06;
export function panelKnob(plan, angle, face) {
  const [ex, ez] = panelEdge(plan, angle), u = [Math.cos(angle), Math.sin(angle)], n = [Math.sin(angle) * face, -Math.cos(angle) * face], off = PANEL / 2 + HELD_OFF;
  return [ex - u[0] * KNOB_IN + n[0] * off, ez - u[1] * KNOB_IN + n[1] * off];
}

export function doorPanel(plan, angle) {
  const d = plan.door, [hx, hz] = d.hinge, t = PANEL, len = d.width - 0.02, pz = hz + HUNG;
  const dir = [Math.cos(angle), 0, Math.sin(angle)], n = [-Math.sin(angle), 0, Math.cos(angle)];
  const c = [hx + dir[0] * (0.01 + len / 2) + n[0] * (t / 2), (d.height - 0.03) / 2, pz + dir[2] * (0.01 + len / 2) + n[2] * (t / 2)];
  return block("front door", { c, u: [dir, [0, 1, 0], n], h: [len / 2, (d.height - 0.03) / 2, t / 2] });
}
