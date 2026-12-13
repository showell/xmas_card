// A study, outside the story and outside the sim: the pull alone, played
// straight from its plan (actors/husband/pull_plan.mjs). He holds pose 1
// (reach) a moment, everything goes straight to pose 2 (pulled), easing in
// and out, the tree with his hand, and he holds pose 2. No physics: the
// frames are the plan's lerp, for Steve's look (study.html?study=tree_pull).
// The plan is worked with the truck at the origin facing north; the study
// parks it where scene 1a does (tree_drag.mjs start), so the scene's own
// camera (study.html's "camera 1") sees it as the film will.
//
//   frames() -> the frames, as the sim stores them (world/sim.mjs)

import { planPull, PHYSIQUE } from "../../actors/husband/pull_plan.mjs";
import { start as worldStart } from "./tree_drag.mjs";
import { inFrame } from "../../props/tree_carry.mjs";
import { SCALE } from "../../actors/husband/size.mjs";
import { DT } from "../../world/clock.mjs";
import { EASE, lerp } from "../../world/milestones.mjs";

export const name = "the tree pull (study)";
export const cast = { husband: { steps: [{ do: "reach" }, { do: "pulls" }, { do: "pulled" }] } };
// Seconds: holding pose 1, pulling, holding pose 2.
const HOLD = 0.6, PULL = 1.0, AFTER = 1.0;

export function frames() {
  const plan = planPull(), [a, b] = plan.poses, M = SCALE / 100;
  const base = worldStart(), out = [], park = base.truck, c = Math.cos(park.heading), sn = Math.sin(park.heading);
  // A point of the plan's frame where the truck is parked.
  const parked = ([x, y, z]) => [park.x + x * c + z * sn, y, park.z - x * sn + z * c];
  for (let t = 0; t <= HOLD + PULL + AFTER + 1e-9; t += DT) {
    const u = EASE(Math.max(0, Math.min(1, (t - HOLD) / PULL))), step = t < HOLD ? 0 : t < HOLD + PULL ? 1 : 2;
    const at = (key) => lerp(a[key], b[key], u);
    const hips = parked(at("hips")), heading = lerp(a.heading, b.heading, u) + park.heading, me = { x: hips[0], z: hips[2], heading };
    const his = (p) => inFrame(me, parked(p)).map((v) => v / M);
    const pose = { hip: hips[1] / M, lean: lerp(a.lean, b.lean, u), twist: 0, brace: 1, droop: 0, headTurn: 0, headTilt: 0.2, hands: 1 };
    // His feet: each one's forward distance from his hips (the rig sets them his hips' width apart).
    pose.feet = at("feet").map((f) => ({ dx: his([f[0], 0, f[1]])[0], lift: 0 }));
    for (const i of [0, 1]) {
      const [hf, hu, hs] = his(lerp(a.hands[i], b.hands[i], u)), [ef, eu, es] = his(lerp(a.elbows[i], b.elbows[i], u));
      Object.assign(pose, { [`h${i}x`]: hf, [`h${i}y`]: -hu, [`h${i}s`]: hs, [`h${i}w`]: 0, [`h${i}free`]: 0, [`h${i}ex`]: null, [`h${i}elbow`]: [ef, -eu, es] });
    }
    const s = plan.tree.start, e = plan.tree.end, [tx, ty, tz] = parked([lerp(s.x, e.x, u), lerp(s.y, e.y, u), lerp(s.z, e.z, u)]);
    out.push({
      ...base, t, sounds: [], events: [],
      truck: { ...park, speed: 0, curvature: 0 },
      tree: { ...s, x: tx, y: ty, z: tz, heading: s.heading + park.heading, pitch: lerp(s.pitch, e.pitch, u), inBed: true, held: null, grip: null, vy: 0, resting: true },
      actors: { husband: { ...base.actors.husband, ...me, speed: 0, yaw: 0, odometer: 0, riding: false, gettingOut: false, step, pose, physique: PHYSIQUE } },
    });
  }
  return out;
}
