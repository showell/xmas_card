// Each object's hull for the painter's order (draw/cover_order.mjs,
// docs/depth-order.md): boxes in the world (world/boxes.mjs) round what is
// drawn, built from the very points it is drawn from, so a hull can't
// drift from its drawing. Metres.
//
//   robotHull(o, pose, k) -> [box]   a robot round his rig (robot/rig.mjs): his
//                                    legs, torso, head (and antenna), each arm; limbs their thickness more
//   dogHull(o, t) -> box             the dog round his rig (dog/rig.mjs)
//   treeHull(tree) -> [box]          the bundle, base to tip, in boxes following its taper
//   segmentBox(p, q, r) -> box       a limb's segment p to q, r thick
//   truckHulls(truck) -> [box]       its boxes and wheels as truck_art.mjs draws them
//   objectsOutdoors(f) -> [{ name, pieces }]   a frame's objects outdoors: each
//     of the truck's parts, the actors on foot (with the tree he holds), and
//     the tree when no one holds it (in the bed or on the ground)

import { box, boxAround } from "../world/boxes.mjs";
import { rig as robotRig } from "./robot/rig.mjs";
import { rig as dogRig } from "./dog/rig.mjs";
import { robotPose } from "./figures.mjs";
import { SIZE as BODY } from "../world/robot_body.mjs";
import { SCALE as HUSBAND_SCALE } from "../actors/husband/size.mjs";
import { PARTS, WHEELS, WHEEL, WHEEL_AHEAD } from "../props/truck_art.mjs";
import { LENGTH, radiusOf, pointAt } from "../props/tree.mjs";
import { isOutdoors } from "../world/places.mjs";

// An upright frame facing `heading`: forward, up, right.
const facing = (heading) => [[Math.sin(heading), 0, Math.cos(heading)], [0, 1, 0], [Math.cos(heading), 0, -Math.sin(heading)]];
// His limbs' thickness, the antenna's height over his head, his units (robot/figure.mjs draws them so).
const LIMB = 10, ANTENNA = 12 + 3;

// A robot's hull is pieces, so it hugs him as he bends: his legs, his
// torso, his head, and each arm, each a box in its own frame.
export function robotHull(o, pose, k) {
  const R = robotRig(o, pose, k), T = R.torso, m = k / 100, pad = (LIMB / 2) * m;
  const torsoAt = (f, u, s) => R.upper(T.base.f + T.fore.f * f + T.up.f * u, T.base.u + T.fore.u * f + T.up.u * u, s);
  // The frame a point function turns its own [forward, up, side] into, in the world.
  const frameOf = (fn) => [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e) => { const p = fn(...e), q = fn(0, 0, 0), v = p.map((x, i) => x - q[i]), n = Math.hypot(...v); return v.map((x) => x / n); });
  const torso = [], head = [];
  for (const f of [-1, 1]) for (const u of [0, T.height]) for (const s of [-1, 1]) torso.push(torsoAt((f * BODY.torsoDepth) / 2, u, (s * BODY.width) / 2));
  for (const f of [-1, 1]) for (const u of [0, BODY.neck + BODY.headH + ANTENNA]) for (const s of [-1, 1]) head.push(R.headAt((f * BODY.headDepth) / 2, u, (s * BODY.headW) / 2));
  const foot = (BODY.footHeight / 2) * m;
  return [
    boxAround(torso, frameOf(torsoAt), 0),
    boxAround(head, frameOf(R.headAt), 0),
    ...R.legs.flatMap((L) => [segmentBox(L.hip, L.knee, pad), segmentBox(L.knee, L.foot, pad), segmentBox(L.heel, L.toe, foot)]),
    ...R.arms.flatMap((A) => [segmentBox(A.shoulder, A.elbow, pad), segmentBox(A.elbow, A.hand, pad)]),
  ];
}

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

// The bundle in TREE_PIECES boxes along it, each as wide as the bundle is at
// its widest there, so the hull follows its taper.
const TREE_PIECES = 8;
export function treeHull(tree) {
  const out = [], step = LENGTH / TREE_PIECES;
  for (let i = 0; i < TREE_PIECES; i++) {
    const s0 = i * step, s1 = s0 + step;
    let r = 0;
    for (let k = 0; k <= 8; k++) r = Math.max(r, radiusOf(s0 + (step * k) / 8));
    const b = segmentBox(pointAt(tree, s0), pointAt(tree, s1), r);
    out.push({ ...b, h: [step / 2, r, r] });
  }
  return out;
}

export function truckHulls(t) {
  const c = Math.cos(t.heading), s = Math.sin(t.heading), mx = t.x - s * WHEEL_AHEAD, mz = t.z - c * WHEEL_AHEAD;
  // Its own frame (right, up, forward) in the world, about its middle.
  const P = (lx, y, lz) => [mx + lx * c + lz * s, y, mz - lx * s + lz * c], u = [[c, 0, -s], [0, 1, 0], [s, 0, c]];
  const at = (x0, x1, y0, y1, z0, z1) => box(P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), u, [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2]);
  return [
    ...PARTS.map(({ b }) => at(b.x0, b.x1, b.y0, b.y1, b.z0, b.z1)),
    ...WHEELS.map(([lx, lz]) => at(lx - WHEEL.width / 2, lx + WHEEL.width / 2, 0, 2 * WHEEL.r, lz - WHEEL.r, lz + WHEEL.r)),
  ];
}

// The truck's parts, by name, in truck_art.mjs's order (PARTS, then WHEELS).
const TRUCK_PARTS = ["chassis", "bonnet", "cab", "bed floor", "bed's left side", "bed's right side", "bed's front", "left rear wheel", "right rear wheel", "left front wheel", "right front wheel"];

export function objectsOutdoors(f) {
  const tree = f.tree, out = truckHulls(f.truck).map((b, i) => ({ name: `truck's ${TRUCK_PARTS[i]}`, pieces: [b] }));
  for (const [n, o] of Object.entries(f.actors)) {
    if (o.riding || !isOutdoors([o.x, o.z])) continue;
    const held = tree.held === n && !tree.inBed ? treeHull(tree) : [];
    if (n === "dog") out.push({ name: n, pieces: [dogHull(o, f.t)] });
    else if (n === "husband" || n === "wife") { const k = n === "husband" ? HUSBAND_SCALE : 1; out.push({ name: n, pieces: [...robotHull(o, robotPose(n, o, k), k), ...held] }); }
  }
  if (!tree.held || tree.inBed) out.push({ name: "tree", pieces: treeHull(tree) });
  return out;
}
