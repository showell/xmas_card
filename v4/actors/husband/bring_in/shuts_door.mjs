// He shuts the front door, hastily: facing its free edge, his right hand
// goes to it (REACH), takes it, and swings it toward shut, pulling it
// round with him (no harder than PULL, his hand on the edge as it goes),
// and lets it fly at RELEASE: it coasts on and bangs shut against its frame
// (house/door_opening.mjs: "the front door shuts"). The door is the sim's,
// a free object; his plan runs its swing forward with the very rules the
// sim uses, so his hand stays on its edge and his pushes are exactly what
// the sim applies. Metres, in the world; angles in radians.
//
//   shutsDoor(from, door, step) -> frames, as drag_plan.mjs lists them (`step` each), each
//     with its `door` push; from: the last frame (standing, facing the door's edge);
//     door: { angle, omega } as it is when he starts
//   KNOB_Y   where his hand takes the edge, metres up

import { DT } from "../../../world/clock.mjs";
import { EASE, lerp } from "../../../world/milestones.mjs";
import { add, sub, len } from "../../../world/vectors.mjs";
import { swingOn, FRONT_DOOR } from "../../../house/door_opening.mjs";
import { panelEdge } from "../../../house/slabs.mjs";
import { PLAN } from "../../../world/plan.mjs";
import { U, F, bodyAt } from "../lifting_body.mjs";
import { hang, hangRight, elbowBack, outward } from "../drag_stance.mjs";

export const KNOB_Y = 1.0;
// His hand to the edge, seconds; the pull (radians a second, each second); he lets go here (radians).
const REACH = 0.35, PULL = 10, RELEASE = 0.9;
// Back to hanging after he lets go, seconds.
const DOWN = 0.4;

export function shutsDoor(from, door, step) {
  const out = [], b = bodyAt(from.hips, from.heading, 0.1, from.hip);
  let { angle, omega } = door;
  // His hand on the panel's free edge, as it is drawn (house/slabs.mjs).
  const edge = (a) => { const [x, z] = panelEdge(PLAN, a); return [x, KNOB_Y, z]; };
  const frame = (hand, hangs, push, sounds = []) => {
    if (len(sub(hand, b.shoulders[1])) > 0.97 * (U + F)) throw new Error(`[shuts the door] the door's edge is past his reach at ${angle.toFixed(2)} rad`);
    out.push({ ...from, step, lean: 0.1, lift: [0, 0], shoulders: b.shoulders, hands: [hang(b), hand], bends: [elbowBack(b), outward(b)], hangs: [true, hangs], holds: false, door: push, sounds });
  };
  // The door as the sim will move it this frame (step 1), then his push on it (step 5).
  const swing = (push) => { angle = Math.max(0, Math.min(FRONT_DOOR.stopRadians, angle + omega * DT)); omega = swingOn(omega, push); };
  const start = hangRight(b);
  for (let s = DT; s <= REACH + 1e-9; s += DT) { swing(0); frame(lerp(start, edge(angle), EASE(s / REACH)), false, 0); }
  // The pull, his hand on the edge, till it is at RELEASE.
  while (angle > RELEASE) { frame(edge(angle), false, -PULL); swing(-PULL); }
  // He lets it fly, his hand coming down; it must bang shut.
  const freed = edge(angle);
  for (let s = DT; s <= DOWN + 1e-9; s += DT) { frame(lerp(freed, hangRight(b), EASE(s / DOWN)), s >= DOWN - 1e-9, 0); swing(0); }
  for (let n = 0; n < 300 && angle > 0; n++) swing(0);
  if (angle > 0) throw new Error("[shuts the door] let go, it never reaches its frame");
  return out;
}
