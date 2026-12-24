// The operator's one behaviour, every scene's (operator.mjs): he frames what
// his direction names. Each frame he works out where he wants his frame
// (fit.mjs, through the lens) and the tripod's head eases toward it.
//
//   frames(me, view, s, mem) -> { frame: { yaw, tilt (radians), fov (degrees) }, done }
//     s, the direction:
//       keep      subjects (subjects.mjs) he holds whole in frame
//       also      subjects he holds from the moment each is in his frame, on his side of
//                 the walls ("once in scene": the pets); once held, held while on his side
//       leave     subjects he holds out of frame
//       upTo      subjects he holds out, his frame reaching to just short of them ("leave the
//                 door out, and only just")
//       fov       the tightest lens he'll take, degrees (default: the scene's style's, else
//                 as tight as what he keeps allows)
//       follows   with something he frames up to on one side, how much of the kept things'
//                 way the far edge follows, 0 .. 1 (default 1): at a half, a man walking
//                 toward the door walks toward the middle of the frame and what he leaves
//                 behind slides out of it
//       ease      how unhurried he is, seconds: his wanted frame closes on the fit with this
//                 time constant (default 0: at once, the head's own easing the whole move,
//                 tripod.mjs LIMITS)
//       until     done when until(view) holds
//       hands     the camera in his hands, standing (scene mischief): its tremble, degrees
//                 (tremble.mjs), on the lens, never on the head's smooth move
//       aspect    the frame's height over its width from now on (a split screen's half, 9/8: the
//                 editor's), which he frames for (tripod.mjs takes it at once)
//       to        [x, y, z]: he eases the tripod round to stand here (metres), framing as he goes:
//                 it sets off, carries at PACE and settles there, each eased (CARRY m/s each
//                 second)
//   me.want    the frame he wants; between directions he holds it (operator.mjs standing)
//   me.framed  every subject he keeps is in the picture, and every one he leaves out is out of
//              it, as the lens is now (margins aside; a scene's cut can wait on it)
//   me.held    the `also` subjects he holds (names)
//
// His style is the scene's (its call sheet's crew.operator.style: the margins, where the
// feet go, the lens he likes: fit.mjs `want`), the same for each direction.

import { DT } from "../../world/clock.mjs";
import { lens, pane } from "../tripod.mjs";
import { project } from "../projection.mjs";
import { pointsOf, withCamera, nameOf } from "./subjects.mjs";
import { fit } from "./fit.mjs";
import { tremble } from "./tremble.mjs";

const RAD = Math.PI / 180;
// Easing the tripod round: his pace, m/s (slow enough for the head to keep what he frames in it as
// the bearings swing: scene the-oven), and how hard he starts and stops it, m/s each second.
const PACE = 0.45, CARRY = 0.6;

// His style if the scene gives none: a tenth of the frame's room at each edge.
const STYLE = { side: 0.1, top: 0.1, bottom: 0.1 };
const inPicture = (P, p) => { const q = P.project(p); return q !== null && q.x >= 0 && q.x <= P.W && q.y >= 0 && q.y <= P.H; };

export function frames(me, view, s, mem) {
  // (Told the frame's new shape, `aspect`, he frames for it from now on: the tripod takes it.)
  const world = view.world, carried = s.to ? carry(me, world.camera.position, s, mem) : null;
  const cam = s.aspect || carried ? { ...world.camera, ...(s.aspect ? { aspect: s.aspect } : {}), ...(carried ? { position: carried } : {}) } : world.camera, style = view.scene.crew?.operator?.style ?? STYLE, P = project(lens(cam), ...pane(cam));
  // The pets: held from the moment each is in the picture on his side of the walls, while there.
  const also = s.also ?? [], held = new Set(me.held ?? []);
  for (const n of also) if (!withCamera(world, n)) held.delete(n); else if (held.has(n) || pointsOf(world, n).some((p) => inPicture(P, p))) held.add(n);
  me.held = also.filter((n) => held.has(n));
  const subjects = [...(s.keep ?? []), ...me.held];
  // Nothing to hold yet (a direction of pets alone, none come in): he holds his frame.
  if (!subjects.length) return { frame: me.want ? { ...me.want } : null, done: s.until ? s.until(view) : false };
  const keep = subjects.flatMap((n) => pointsOf(world, n)), leave = (s.leave ?? []).map((n) => pointsOf(world, n)), upTo = (s.upTo ?? []).map((n) => pointsOf(world, n));
  // Following at a share: the kept things' far edge (away from what he frames up to), held
  // back by the rest of its way since the direction began.
  const extra = upTo.length && (s.follows ?? 1) < 1 ? [lagging(mem, cam, keep, upTo[0], s.follows)] : [];
  const says = () => `"${s.do}" keeping ${subjects.map(nameOf).join(", ")}${[...(s.leave ?? []), ...(s.upTo ?? [])].length ? `, leaving out ${[...(s.leave ?? []), ...(s.upTo ?? [])].map(nameOf).join(", ")}` : ""}`;
  const want = fit(cam, [...keep, ...extra], leave, upTo, { ...style, fov: s.fov ?? style.fov ?? 0 }, says);
  const t = (me.want = me.want ?? { yaw: cam.yaw, tilt: cam.tilt, fov: cam.fov }), k = s.ease ? Math.min(1, DT / s.ease) : 1;
  for (const a of ["yaw", "tilt", "fov"]) t[a] += (want[a] - t[a]) * k;
  me.framed = keep.every((p) => inPicture(P, p)) && [...leave, ...upTo].flat().every((p) => !inPicture(P, p));
  const shake = s.hands ? { yaw: s.hands * tremble(view.t, 0) * RAD, tilt: s.hands * tremble(view.t, 1.3) * RAD, y: 0 } : undefined;
  return { frame: { ...t, ...(s.aspect ? { aspect: s.aspect } : {}), ...(carried ? { position: carried } : {}), ...(shake ? { shake } : {}) }, done: s.until ? s.until(view) : false };
}

// The tripod eased along the straight way from where it stands to `s.to`, a frame on: its speed
// (mem.v) up by CARRY to `pace`, and down by it to stop there. He stands at it (me.x, me.z).
function carry(me, from, s, mem) {
  const d = s.to.map((v, j) => v - from[j]), left = Math.hypot(...d);
  mem.v = Math.min(PACE, (mem.v ?? 0) + CARRY * DT, Math.sqrt(2 * CARRY * left));
  const k = left > 1e-9 ? Math.min(1, (mem.v * DT) / left) : 0, at = from.map((v, j) => v + d[j] * k);
  me.x = at[0]; me.z = at[2];
  return at;
}

// Bearings from the camera (radians, 0 north), and a turn between two, wrapped to (-pi, pi].
const bearingOf = (C, p) => Math.atan2(p[0] - C[0], p[2] - C[2]);
const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
// The kept things' far edge, as a point turned back about the camera by what it hasn't
// followed of its way since the direction began (`mem.from`, its bearing then).
function lagging(mem, cam, keep, toward, follows) {
  const C = cam.position, ref = bearingOf(C, toward[0]);
  // The far edge: the kept point turned furthest from what he frames up to.
  const far = keep.reduce((a, p) => (Math.abs(turn(ref, bearingOf(C, p))) > Math.abs(turn(ref, bearingOf(C, a))) ? p : a));
  const b = bearingOf(C, far);
  mem.from = mem.from ?? b;
  const back = (1 - follows) * turn(mem.from, b), c = Math.cos(-back), sn = Math.sin(-back), dx = far[0] - C[0], dz = far[2] - C[2];
  return [C[0] + dx * c + dz * sn, far[1], C[2] - dx * sn + dz * c];
}
