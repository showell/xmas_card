// A robot, drawn from every angle: his rig (world/robot_rig.mjs) projected through the
// camera and painted far to near, flat and outlined in v1's colours. His
// torso and head are rounded boxes; on whichever faces are turned to us,
// his features: his eyes (they stand a little proud of his face, so side
// on the near one still shows), his mouth, his chest panel and light (her
// apron and its heart; her glasses and smile), the back panel and the
// back of the head; his antenna. His far limbs are the darker paint. Its
// parts are their own modules: the pen (pen.mjs), the limbs (limbs.mjs),
// the torso (torso.mjs) and the head (head.mjs).
//
//   robotFigure(cam, o, pose, look) -> { d, draw(ctx) }
//   cam a projected camera (crew/projection.mjs); o his actor's numbers
//   { x, z, heading }; pose as world/robot_rig.mjs takes it; look: { k (his scale),
//   paint, trim, dark (colours), wife (true for her features) }; d his depth
//   in metres from the camera, taken 0.7 m above his place.

import { towardCamera } from "../faces_camera.mjs";
import { SIZE } from "../../world/robot_body.mjs";
import { rig } from "../../world/robot_rig.mjs";
import { pen } from "./pen.mjs";
import { limbParts } from "./limbs.mjs";
import { torsoPart } from "./torso.mjs";
import { headPart } from "./head.mjs";
import { sub } from "../../world/vectors.mjs";


export function robotFigure(cam, o, pose, look) {
  const S = pose.physique ?? SIZE, k = look.k, R = rig(o, pose, k), T = R.torso, H = R.head;
  // Points on the torso ([forward from its middle, up from its base, side])
  // and on the head ([forward, up from the neck, side]), in his units, as
  // world points.
  const torsoAt = (f, u, s) => R.upper(T.base.f + T.fore.f * f + T.up.f * u, T.base.u + T.fore.u * f + T.up.u * u, s);
  const headAt = R.headAt;
  // Which way a face of the torso or head points, in the world, and is it turned to us?
  const normal = (fn, f, u, s) => { const v = sub(fn(f, u, s), fn(0, 0, 0)), n = Math.hypot(...v) || 1; return v.map((x) => x / n); };
  const shows = (fn, n, p, least = 0.05) => towardCamera(p, n, cam.C) > least;
  // His middle, 60 units up: where his outline's width is taken.
  const middle = R.at(0, 60, 0), P = pen(cam, k, look, middle);
  const parts = [];
  const torsoMid = torsoAt(0, T.height / 2, 0);
  // Limbs: far side darker.
  const far = (side) => towardCamera(torsoMid, normal(torsoAt, 0, 0, side), cam.C) < 0;
  limbParts(parts, P, R, S, look, far);
  torsoPart(parts, P, S, T, torsoAt, look, normal, shows);
  headPart(parts, P, S, H, headAt, look, normal, shows, cam);
  return { parts, d: cam.depth([o.x, 0.7, o.z]), draw: (ctx) => {
    if (!P.scr(middle)) return;
    parts.sort((a, b) => b.d - a.d);
    for (const p of parts) p.draw(ctx);
  } };
}
