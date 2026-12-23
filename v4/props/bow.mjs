// The bow: the shorter rope tied in a bow round the bagged tree's middle, on
// top. Tied, the tree draws it (tree_art.mjs, with bow_art.mjs); pulled, it
// comes off in his hand, and tossed aside it flies (world/flight.mjs) and lies
// where it lands. A free object once tossed: the sim steps it (step 1). Its
// hull is a box round its loops, for the painter's order; it is too small and
// low to be in anyone's way. Metres.
//
//   bow: { x, y, z, tied?, flight?, heading }   where it is; `tied`: still on the tree, its
//        rope's end in his hand at x, y, z; `flight`: its velocity in the air (flight.mjs),
//        null once it lies on the floor; `heading` the way it flew
//   knotOf(tree) -> [x, y, z]       the knot, on top of the bundle's middle
//   paint(ctx, cam, bow, knot)      off the tree: in his hand or flying, facing the lens; on the
//                                   floor, lying flat; tied, its rope from `knot` to his hand
//   hull(bow) -> box
//   step(world)                     one frame of its flight

import { pointAt, radiusOf, TREE_HALF } from "./tree.mjs";
import { stepFlight } from "../world/flight.mjs";
import { box } from "../world/boxes.mjs";
import { paintTied, ROPE } from "./bow_art.mjs";

// Its loops' half span, metres; lying, its half height.
const SPAN = 0.1, FLAT = 0.02;

export const knotOf = (tree) => { const m = pointAt(tree, TREE_HALF); return [m[0], m[1] + radiusOf(TREE_HALF, tree), m[2]]; };

// Lying on the floor: its loops and tails flat, across the way it flew.
function paintLying(ctx, cam, bow) {
  const f = [Math.sin(bow.heading), Math.cos(bow.heading)], r = [f[1], -f[0]];
  const at = (s, d) => [bow.x + r[0] * s + f[0] * d, 0.01, bow.z + r[1] * s + f[1] * d];
  const line = (pts) => { const q = pts.map((p) => cam.project(p)); if (!q.every(Boolean)) return; ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); };
  ctx.strokeStyle = ROPE; ctx.lineWidth = Math.max(1, (cam.F * 0.015) / cam.view([bow.x, 0, bow.z])[2]);
  for (const sgn of [-1, 1]) line(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; return at(sgn * (0.055 + 0.05 * Math.cos(a)), 0.03 * Math.sin(a) + sgn * 0.01); }));
  line([at(0, 0), at(-0.04, -0.11)]);
  line([at(0, 0), at(0.05, -0.1)]);
}

export function paint(ctx, cam, bow, knot) {
  if (bow.tied) {
    const a = cam.project(knot), b = cam.project([bow.x, bow.y, bow.z]); if (!a || !b) return;
    ctx.strokeStyle = ROPE; ctx.lineWidth = Math.max(1, (cam.F * 0.015) / cam.view(knot)[2]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  } else if (bow.flight === null) paintLying(ctx, cam, bow);
  else paintTied(ctx, cam, [bow.x, bow.y, bow.z]);
}

const AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
export const hull = (bow) => (bow.flight === null ? box([bow.x, FLAT, bow.z], AXES, [SPAN, FLAT, SPAN]) : box([bow.x, bow.y, bow.z], AXES, [SPAN, SPAN, SPAN]));

export function step(world) {
  const b = world.bow;
  if (!b?.flight) return;
  const w = { ...b, flight: { ...b.flight } };
  stepFlight(w);
  world.bow = w;
}
