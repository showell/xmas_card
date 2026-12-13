// The dog's rig in the world: every part's points, where the dog `o` is
// (position, heading, the bend of his spine, posture, odometer, gaze, his
// planted paws), in his pose (actors/dog/skeleton.mjs), his head and its
// parts as parts.mjs has them, his legs swinging if he trots (trot.mjs),
// his head turned as he looks.
//
// A planted paw (`o.paws`, [x, z] by leg) stays where it is on the ground:
// the leg reaches from his body down to it, each joint taking its share of
// the difference; a paw stepping (`o.pawLift`, its height by leg) is
// lifted off the ground.
//
//   rig(o, t) -> { body, legs, tail, skull, muzzle, nose, eyes, ears, chest, face }

import { wrap } from "../../world/ground.mjs";
import { shouldersOf } from "../../world/spine.mjs";
import { poseOf } from "../../actors/dog/pose_blend.mjs";
import { partPoint, LEGS } from "../../actors/dog/skeleton.mjs";
import { HEAD } from "./parts.mjs";
import { swing } from "./trot.mjs";

// How his head is turned from his shoulders, [across, up]: his gaze (his
// own, actors/dog/neck.mjs), as it is. The drawing shows where he looks;
// it never decides it.
const headTurn = (o) => (o.gaze ? [wrap(o.gaze.heading - shouldersOf(o)), o.gaze.pitch] : [0, 0]);

export function rig(o, t) {
  const P = poseOf(o), sh = shouldersOf(o), fw = [Math.sin(sh), Math.cos(sh)];
  const at = (part) => (f, u, s) => partPoint(o, part, f, u, s);
  const body = ["hip", "mid", "chest", "withers"].map((k) => ({ c: at(k)(P[k][0], P[k][1], 0), r: P[k][2] }));
  const legs = [];
  for (const [leg, [which, side]] of Object.entries(LEGS)) {
    const phase = (which === "front" ? 0 : 0.5) + (side > 0 ? 0.5 : 0);
    const [df, lift] = swing(o, phase), pts = P[which], n = pts.length, put = at(which);
    let chain = pts.map(([f, u], i) => { const k = i / (n - 1); return put(f + df * k, u + lift * k * k, side * P[`${which}Apart`] * (1 + 0.1 * (1 - k))); });
    const planted = o.paws?.[leg];
    if (planted) {
      const end = chain[n - 1], dx = planted[0] - end[0], dz = planted[1] - end[2];
      const up = o.pawLift?.[leg] ?? 0;
      chain = chain.map((p, i) => { const k = i / (n - 1); return [p[0] + dx * k, p[1] + up * k * k, p[2] + dz * k]; });
    }
    legs.push({ side, leg, pts: chain });
  }
  const wag = (o.pose.wag ?? 0) * Math.sin(t * 14);
  const tail = P.tail.map(([f, u], i) => at("tail")(f, u, wag * 0.08 * i));
  // The head: pitched, then turned across, about the neck's pivot.
  const [yaw, pitch] = headTurn(o), neck = at("pivot");
  const turned = ([a, b, c], p) => {
    const a1 = a * Math.cos(p) - b * Math.sin(p), b1 = a * Math.sin(p) + b * Math.cos(p);
    return neck(P.pivot[0] + a1 * Math.cos(yaw) - c * Math.sin(yaw), P.pivot[1] + b1, a1 * Math.sin(yaw) + c * Math.cos(yaw));
  };
  const head = (pt) => turned(pt, pitch);
  // The ears hang: they turn across with the head, but only a little with its pitch.
  const ear = (pt) => turned(pt, pitch * 0.3);
  const H = HEAD, sk = H.skull;
  const skull = { c: head(sk), r: sk[3] };
  const muzzle = H.muzzle.map((m) => ({ c: head(m), r: m[3] }));
  const nose = { c: head(H.nose), r: H.nose[3] };
  // Where his face points, and each eye's outward way, in the world.
  const unitFrom = (p, q) => { const v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], n = Math.hypot(...v) || 1; return v.map((x) => x / n); };
  const eyes = [-1, 1].map((side) => { const e = [H.eye[0], H.eye[1], side * H.eye[2]]; return { c: head(e), r: H.eye[3], out: unitFrom(skull.c, head(e)) }; });
  const ears = [-1, 1].map((side) => H.ear.map(([a, b, c]) => ear([a, b, side * c])));
  const chest = { c: at("chest")(P.chest[0] + 0.09, P.chest[1] - 0.02, 0), r: 0.07, out: [fw[0], 0, fw[1]] };
  return { body, legs, tail, skull, muzzle, nose, eyes, ears, chest, face: unitFrom(skull.c, nose.c) };
}
