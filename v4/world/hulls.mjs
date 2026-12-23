// Each object's hull for the painter's order (draw/cover_order.mjs,
// docs/depth-order.md): boxes in the world (world/boxes.mjs) round what is
// drawn, built from the very points it is drawn from, so a hull can't
// drift from its drawing. Metres.
//
//   robotHull(o, pose, k) -> [box]   a robot round his rig (world/robot_rig.mjs): his
//                                    legs, torso, head (and antenna), each arm; limbs their thickness more
//   dogHull(o, t) -> box             the dog round his rig (actors/dog/rig.mjs)
//   catHull(o, t, tail = true) -> box   the cat round his rig (actors/cat/rig.mjs); as solid (solids_indoors.mjs),
//                                    without his tail, which bends round what it meets
//   treeHull(tree) -> [box]          the bundle, base to tip, in boxes following its taper (stood up,
//                                    each length of it four slabs round its axis)
//   segmentBox(p, q, r) -> box       a limb's segment p to q, r thick
//   truckHulls(truck) -> [box]       its boxes and wheels as truck_art.mjs draws them (for its sizes)
//   truckPartNames(truck) -> [name]  the same, by name
//   objectsOutdoors(f, hands = true) -> [{ name, pieces }]   a frame's objects outdoors
//     (with `hands` false, as solid: robotHull): each
//     of the truck's parts, the actors on foot (with the tree he holds), and
//     the tree when no one holds it (in the bed or on the ground)

import { box, boxAround, frustum, CONTACT } from "./boxes.mjs";
import { rig as robotRig } from "./robot_rig.mjs";
import { rig as dogRig } from "../actors/dog/rig.mjs";
import { rig as catRig } from "../actors/cat/rig.mjs";
import { robotPose } from "./robot_pose.mjs";
import { SIZE as BASE_BODY } from "./robot_body.mjs";
import { SCALE as HUSBAND_SCALE } from "../actors/husband/size.mjs";
import { partsOf, WHEELS, WHEEL, WHEEL_AHEAD, WHEEL_NAMES } from "../props/truck_art.mjs";
import { sizeOf } from "../props/truck_size.mjs";
import { LENGTH, radiusOf, pointAt } from "../props/tree.mjs";
import { isOutdoors } from "./places.mjs";

// An upright frame facing `heading`: forward, up, right.
const facing = (heading) => [[Math.sin(heading), 0, Math.cos(heading)], [0, 1, 0], [Math.cos(heading), 0, -Math.sin(heading)]];
// His limbs' thickness, the antenna's height over his head, his units (draw/robot/figure.mjs draws them so).
const LIMB = 10, ANTENNA = 12 + 3;

// A robot's hull is pieces, so it hugs him as he bends: his legs, his
// torso, his head, and each arm, each a box in its own frame.
// With `hands` false, as solid for the sim (world/solids.mjs): a hand is
// what touches things, so each forearm stops HAND short of the hand.
const HAND = 0.15;
// The forearm's solid end: HAND of it short of the hand, and its rounded end
// (segmentBox pads each end by the limb's thickness) short of that too.
const shortOf = (elbow, hand, pad) => { const l = Math.hypot(...hand.map((v, i) => v - elbow[i])) || 1, k = Math.max(0, 1 - HAND - pad / l); return elbow.map((v, i) => v + (hand[i] - v) * k); };
export function robotHull(o, pose, k, hands = true) {
  const R = robotRig(o, pose, k), T = R.torso, m = k / 100, pad = (LIMB / 2) * m, BODY = pose.physique ?? BASE_BODY;
  const torsoAt = (f, u, s) => R.upper(T.base.f + T.fore.f * f + T.up.f * u, T.base.u + T.fore.u * f + T.up.u * u, s);
  // The frame a point function turns its own [forward, up, side] into, in the world.
  const frameOf = (fn) => [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e) => { const p = fn(...e), q = fn(0, 0, 0), v = p.map((x, i) => x - q[i]), n = Math.hypot(...v); return v.map((x) => x / n); });
  const torso = [], head = [];
  for (const f of [-1, 1]) for (const u of [0, T.height]) for (const s of [-1, 1]) torso.push(torsoAt((f * BODY.torsoDepth) / 2, u, (s * BODY.width) / 2));
  for (const f of [-1, 1]) for (const u of [0, BODY.neck + BODY.headH + ANTENNA]) for (const s of [-1, 1]) head.push(R.headAt((f * BODY.headDepth) / 2, u, (s * BODY.headW) / 2));
  const foot = (BODY.footHeight / 2) * m, side = (s) => (s < 0 ? "left" : "right");
  return [
    named(boxAround(torso, frameOf(torsoAt), 0), "torso"),
    named(boxAround(head, frameOf(R.headAt), 0), "head"),
    ...R.legs.flatMap((L) => [named(segmentBox(L.hip, L.knee, pad), `${side(L.side)} thigh`), named(segmentBox(L.knee, L.foot, pad), `${side(L.side)} shin`), named(segmentBox(L.heel, L.toe, foot), `${side(L.side)} foot`)]),
    ...R.arms.flatMap((A) => [named(segmentBox(A.shoulder, A.elbow, pad), `${side(A.side)} upper arm`), named(segmentBox(A.elbow, hands ? A.hand : shortOf(A.elbow, A.hand, pad), pad), `${side(A.side)} forearm`)]),
  ];
}
// A piece, with its name for the errors that name it.
const named = (s, name) => Object.assign(s, { name });

// A limb's segment from p to q, `r` thick all round (its ends rounded off by `r` too).
export function segmentBox(p, q, r) {
  const d = q.map((v, i) => v - p[i]), l = Math.hypot(...d) || 1e-9, u0 = d.map((v) => v / l);
  // Across it: level if it can be, else east.
  let u1 = [u0[2], 0, -u0[0]], n = Math.hypot(...u1);
  u1 = n > 1e-6 ? u1.map((v) => v / n) : [1, 0, 0];
  const u2 = [u0[1] * u1[2] - u0[2] * u1[1], u0[2] * u1[0] - u0[0] * u1[2], u0[0] * u1[1] - u0[1] * u1[0]];
  return box(p.map((v, i) => (v + q[i]) / 2), [u0, u1, u2], [l / 2 + r, r, r]);
}

export function dogHull(o, t) {
  const R = dogRig(o, t), pts = [];
  for (const s of [...R.body, R.skull, ...R.muzzle, R.nose]) for (const d of [-1, 1]) for (const i of [0, 1, 2]) pts.push(s.c.map((v, j) => v + (j === i ? d * s.r : 0)));
  for (const L of R.legs) pts.push(...L.pts);
  pts.push(...R.tail, ...R.ears.flat());
  return boxAround(pts, facing(o.heading), 0.03);
}

export function catHull(o, t, tail = true) {
  const R = catRig(o, t), pts = [];
  for (const s of [...R.body, R.skull, ...R.muzzle, R.nose]) for (const d of [-1, 1]) for (const i of [0, 1, 2]) pts.push(s.c.map((v, j) => v + (j === i ? d * s.r : 0)));
  for (const L of R.legs) pts.push(...L.pts);
  pts.push(...(tail ? R.tail : []), ...R.ears.flat());
  // (As solid, no pad: he rests on what he lies on, touching it.)
  return boxAround(pts, facing(o.heading), tail ? 0.01 : 0);
}

// The bundle in tapered pieces along it, each holding the bundle there:
// its two ends as wide as the bundle is at them, and both a little wider if
// the bundle bulges past the straight taper between. A piece that would
// bulge more than FIT is split in two, so the hull fits the bundle to
// within FIT (half of CONTACT): a bundle resting on something touches it.
// Lying, each piece is square across, its sides level and plumb. Stood up, it has no
// level side to square to, and a square would stand out at its corners half as far
// again as its round tiers (a man walking past its corner would walk into nothing); so
// each piece is four slabs a quarter of a turn's half apart (ROUND), each as wide as
// the piece one way and tan(pi/8) of that the other: together they hold the round
// tiers and stand out past them by 8% at most.
const FIT = CONTACT / 2, TREE_PIECES = 8, ROUND = 4;
export function treeHull(tree) {
  const out = [], a = pointAt(tree, 0), b = pointAt(tree, LENGTH), level = [b[2] - a[2], 0, a[0] - b[0]];
  const bulgeOf = (s0, s1) => { let m = 0; for (let k = 1; k < 16; k++) { const s = s0 + ((s1 - s0) * k) / 16; m = Math.max(m, radiusOf(s, tree) - (radiusOf(s0, tree) + ((radiusOf(s1, tree) - radiusOf(s0, tree)) * k) / 16)); } return m; };
  const piece = (s0, s1) => {
    const bulge = bulgeOf(s0, s1);
    if (bulge > FIT && s1 - s0 > 0.02) { piece(s0, (s0 + s1) / 2); piece((s0 + s1) / 2, s1); return; }
    const name = `tree, ${s0.toFixed(2)} to ${s1.toFixed(2)} m from its base`, args = [pointAt(tree, s0), pointAt(tree, s1), radiusOf(s0, tree) + bulge, radiusOf(s1, tree) + bulge];
    if (Math.hypot(...level) > 1e-9) out.push(named(frustum(...args, level), name));
    else for (let k = 0; k < ROUND; k++) out.push(named(frustum(...args, [Math.cos((k * Math.PI) / ROUND), 0, Math.sin((k * Math.PI) / ROUND)], Math.tan(Math.PI / (2 * ROUND))), name));
  };
  for (let i = 0; i < TREE_PIECES; i++) piece((i * LENGTH) / TREE_PIECES, ((i + 1) * LENGTH) / TREE_PIECES);
  return out;
}

export function truckHulls(t) {
  const c = Math.cos(t.heading), s = Math.sin(t.heading), mx = t.x - s * WHEEL_AHEAD, mz = t.z - c * WHEEL_AHEAD;
  // Its own frame (right, up, forward) in the world, about its middle.
  const P = (lx, y, lz) => [mx + lx * c + lz * s, y, mz - lx * s + lz * c], u = [[c, 0, -s], [0, 1, 0], [s, 0, c]];
  const at = (x0, x1, y0, y1, z0, z1) => box(P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), u, [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2]);
  return [
    ...partsOf(sizeOf(t)).map(({ b }) => at(b.x0, b.x1, b.y0, b.y1, b.z0, b.z1)),
    ...WHEELS.map(([lx, lz]) => at(lx - WHEEL.width / 2, lx + WHEEL.width / 2, 0, 2 * WHEEL.r, lz - WHEEL.r, lz + WHEEL.r)),
  ];
}

// A truck's parts, by name, in truck_art.mjs's order (its parts for its sizes, then its WHEELS).
export const truckPartNames = (t) => [...partsOf(sizeOf(t)).map((p) => p.name), ...WHEEL_NAMES];

export function objectsOutdoors(f, hands = true) {
  const tree = f.tree, names = f.truck ? truckPartNames(f.truck) : [], out = f.truck ? truckHulls(f.truck).map((b, i) => ({ name: `truck's ${names[i]}`, pieces: [named(b, `truck's ${names[i]}`)] })) : [];
  for (const [n, o] of Object.entries(f.actors)) {
    if (o.riding || !isOutdoors([o.x, o.z])) continue;
    if (n === "dog") out.push({ name: n, pieces: [named(dogHull(o, f.t), "dog")] });
    else if (n === "husband" || n === "wife") { const k = n === "husband" ? HUSBAND_SCALE : 1; out.push({ name: n, pieces: robotHull(o, robotPose(n, o, k), k, hands) }); }
  }
  if (tree) out.push({ name: "tree", pieces: treeHull(tree) });
  return out;
}
