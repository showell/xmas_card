// A four-legged animal's rig in the world, whatever the animal: every
// part's points, from where he is (position, heading, the bend of his
// spine, his planted paws) and the shape he is in, his head turned as he
// looks. The animal (`kind`) says what is his own:
//
//   shapeOf(o)     his shape in the pose he is in, metres (world/quadruped.mjs
//                  says what it holds)
//   partPoint(o, part, f, u, s) -> [x, y, z]   a point of a part, in his
//                  own frame [forward, up, side] (metres), in the world
//   bodyParts      the spheres of his shape that make his body
//   head           from the neck's pivot, turned straight ahead and level,
//                  metres: skull, muzzle (spheres [f, u, s, r]), nose, eye
//                  ([f, u, s, r], mirrored to each side), and
//                  ears(o, side): each ear's outline, side -1 left, 1 right
//   earPitch       how much his ears tip with his head's pitch (1 upright, less if they hang)
//   headTurn(o)    [across, up], radians: how his head is turned from his
//                  shoulders, across positive to his right, up positive
//   swing(o, phase) [forward, lift], metres, for a leg as he walks
//   tailSide(o, t, i, point)   how far to his side the tail's i-th point is (metres)
//   patch          a pale patch on his chest: { part, at: [f, u], r }, or none
//
// A planted paw (`o.paws`, [x, z] by leg) stays where it is on the ground:
// the leg reaches from his body down to it, each joint taking its share of
// the difference; a paw stepping (`o.pawLift`, its height by leg) is
// lifted off the ground.
//
//   quadrupedRig(o, t, kind) -> { body, legs, tail, skull, muzzle, nose, eyes, ears, chest, face }
//   All in the world, metres: spheres { c: [x, y, z], r } (body, skull,
//   muzzle, nose); legs [{ side, leg, pts }], root to paw; tail points;
//   eyes [{ c, r, out }], left first, `out` each eye's outward unit
//   vector; ears, each an outline of points; chest { c, r, out } or null;
//   face, the unit vector from his skull to his nose. `t` is the frame's
//   time (seconds), for the tail.

import { shouldersOf } from "../../world/spine.mjs";
import { LEGS } from "../../world/quadruped.mjs";

export function quadrupedRig(o, t, kind) {
  const P = kind.shapeOf(o), sh = shouldersOf(o), fw = [Math.sin(sh), Math.cos(sh)];
  const at = (part) => (f, u, s) => kind.partPoint(o, part, f, u, s);
  const body = kind.bodyParts.map((k) => ({ c: at(k)(P[k][0], P[k][1], 0), r: P[k][2] }));
  const legs = [];
  for (const [leg, [which, side]] of Object.entries(LEGS)) {
    const phase = (which === "front" ? 0 : 0.5) + (side > 0 ? 0.5 : 0);
    const [df, lift] = kind.swing(o, phase), pts = P[which], n = pts.length, put = at(which);
    let chain = pts.map(([f, u], i) => { const k = i / (n - 1); return put(f + df * k, u + lift * k * k, side * P[`${which}Apart`] * (1 + 0.1 * (1 - k))); });
    const planted = o.paws?.[leg];
    if (planted) {
      const end = chain[n - 1], dx = planted[0] - end[0], dz = planted[1] - end[2];
      const up = o.pawLift?.[leg] ?? 0;
      chain = chain.map((p, i) => { const k = i / (n - 1); return [p[0] + dx * k, p[1] + up * k * k, p[2] + dz * k]; });
    }
    legs.push({ side, leg, pts: chain });
  }
  const tail = P.tail.map((pt, i) => at("tail")(pt[0], pt[1], kind.tailSide(o, t, i, pt)));
  // The head: pitched, then turned across, about the neck's pivot.
  const [yaw, pitch] = kind.headTurn(o), neck = at("pivot");
  const turned = ([a, b, c], p) => {
    const a1 = a * Math.cos(p) - b * Math.sin(p), b1 = a * Math.sin(p) + b * Math.cos(p);
    return neck(P.pivot[0] + a1 * Math.cos(yaw) - c * Math.sin(yaw), P.pivot[1] + b1, a1 * Math.sin(yaw) + c * Math.cos(yaw));
  };
  const head = (pt) => turned(pt, pitch);
  // The ears turn across with the head, and tip with its pitch as much as they stand.
  const ear = (pt) => turned(pt, pitch * kind.earPitch);
  const H = kind.head, sk = H.skull;
  const skull = { c: head(sk), r: sk[3] };
  const muzzle = H.muzzle.map((m) => ({ c: head(m), r: m[3] }));
  const nose = { c: head(H.nose), r: H.nose[3] };
  // Where his face points, and each eye's outward way, in the world.
  const unitFrom = (p, q) => { const v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], n = Math.hypot(...v) || 1; return v.map((x) => x / n); };
  const eyes = [-1, 1].map((side) => { const e = [H.eye[0], H.eye[1], side * H.eye[2]]; return { c: head(e), r: H.eye[3], out: unitFrom(skull.c, head(e)) }; });
  const ears = [-1, 1].map((side) => H.ears(o, side).map(ear));
  const C = kind.patch, chest = C ? { c: at(C.part)(P[C.part][0] + C.at[0], P[C.part][1] + C.at[1], 0), r: C.r, out: [fw[0], 0, fw[1]] } : null;
  return { body, legs, tail, skull, muzzle, nose, eyes, ears, chest, face: unitFrom(skull.c, nose.c) };
}
