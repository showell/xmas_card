// The dog's rig in the world: every part's points, where the dog `o` is
// (position, heading, posture, odometer, gaze), in his pose (poses.mjs),
// his legs swinging if he trots (trot.mjs), his head turned as he looks.
//
//   rig(o, t) -> { body, legs, tail, skull, muzzle, nose, eyes, ears, chest, face }

import { wrap } from "../../world/ground.mjs";
import { poseOf, HEAD } from "./poses.mjs";
import { swing } from "./trot.mjs";

// How his head is turned from his body, [across, up]: his gaze (his own,
// actors/dog/neck.mjs), as it is. The drawing shows where he looks; it
// never decides it.
const headTurn = (o) => (o.gaze ? [wrap(o.gaze.heading - o.heading), o.gaze.pitch] : [0, 0]);

export function rig(o, t) {
  const P = poseOf(o), fw = [Math.sin(o.heading), Math.cos(o.heading)], rt = [fw[1], -fw[0]];
  const at = (f, u, s) => [o.x + fw[0] * f + rt[0] * s, u, o.z + fw[1] * f + rt[1] * s];
  const body = ["hip", "mid", "chest", "withers"].map((k) => ({ c: at(P[k][0], P[k][1], 0), r: P[k][2] }));
  const legs = [];
  for (const [which, phase] of [["front", 0], ["hind", 0.5]]) for (const side of [-1, 1]) {
    const [df, lift] = swing(o, phase + (side > 0 ? 0.5 : 0)), pts = P[which], n = pts.length;
    legs.push({ side, pts: pts.map(([f, u], i) => { const k = i / (n - 1); return at(f + df * k, u + lift * k * k, side * P[`${which}Apart`] * (1 + 0.1 * (1 - k))); }) });
  }
  const wag = (o.pose.wag ?? 0) * Math.sin(t * 14);
  const tail = P.tail.map(([f, u], i) => at(f, u, wag * 0.08 * i));
  // The head: pitched, then turned across, about the neck's pivot.
  const [yaw, pitch] = headTurn(o);
  const head = ([a, b, c]) => {
    const a1 = a * Math.cos(pitch) - b * Math.sin(pitch), b1 = a * Math.sin(pitch) + b * Math.cos(pitch);
    return at(P.pivot[0] + a1 * Math.cos(yaw) - c * Math.sin(yaw), P.pivot[1] + b1, a1 * Math.sin(yaw) + c * Math.cos(yaw));
  };
  // The ears hang: they turn across with the head, but only a little with its pitch.
  const ear = ([a, b, c]) => {
    const p = pitch * 0.3, a1 = a * Math.cos(p) - b * Math.sin(p), b1 = a * Math.sin(p) + b * Math.cos(p);
    return at(P.pivot[0] + a1 * Math.cos(yaw) - c * Math.sin(yaw), P.pivot[1] + b1, a1 * Math.sin(yaw) + c * Math.cos(yaw));
  };
  const H = HEAD, sk = H.skull;
  const skull = { c: head(sk), r: sk[3] };
  const muzzle = H.muzzle.map((m) => ({ c: head(m), r: m[3] }));
  const nose = { c: head(H.nose), r: H.nose[3] };
  // Where his face points, and each eye's outward way, in the world.
  const dirOf = (p, q) => { const v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], n = Math.hypot(...v) || 1; return v.map((x) => x / n); };
  const eyes = [-1, 1].map((side) => { const e = [H.eye[0], H.eye[1], side * H.eye[2]]; return { c: head(e), r: H.eye[3], out: dirOf(skull.c, head(e)) }; });
  const ears = [-1, 1].map((side) => H.ear.map(([a, b, c]) => ear([a, b, side * c])));
  const chest = { c: at(P.chest[0] + 0.09, P.chest[1] - 0.02, 0), r: 0.07, out: [fw[0], 0, fw[1]] };
  return { body, legs, tail, skull, muzzle, nose, eyes, ears, chest, face: dirOf(skull.c, nose.c) };
}
