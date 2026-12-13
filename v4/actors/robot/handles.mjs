// A robot's skill with small things (parcels now, ornaments later): he
// picks one up and drops it. Any robot, any small thing: the scene says
// where he could stand to reach it (`spotsFor`) and his body ({ k, strong },
// world/robot_reach.mjs). Of those spots he takes the one needing the least
// bend (bestSpot), walks there, faces it, bends just as his reach needs
// (never more), brings his strong hand over and down onto it, takes it,
// straightens, holds it out to his strong side, and lets go.
//
//   picksUpAndDrops({ body, pace, gait, spotsFor }) -> a task, for a direction
//     { do, thing }: `thing` the index of the parcel (world.parcels);
//     spotsFor(world, parcel) -> [{ at: [x, z], heading }]; solidsFor(world) -> obstacles
//     (world/ways.mjs) he walks round, kept clear by his arms' swing; pace m/s, gait his walking limits

import { followPath } from "../../pace/follow_path.mjs";
import { turnedTo } from "../../pace/turning.mjs";
import { easedMove, arrived } from "../../pace/eased_move.mjs";
import { bestSpot, inFrame, handAt } from "../../world/robot_reach.mjs";
import { hanging } from "../husband/hands.mjs";
import { walkingHalfWidth } from "../husband/clearance.mjs";
import { findWay, isClear } from "../../world/ways.mjs";
import { dirOf } from "../../world/ground.mjs";
import { CONTACT } from "../../world/boxes.mjs";

// Standing straight; how fast his strong hand moves (his units a second, and a second squared).
// How fast he steps back, m/s.
const BACKING = 0.6;
const STRAIGHT = { hip: 52, lean: 0, twist: 0, brace: 0, droop: 0, headTurn: 0, headTilt: -0.3 };
const HAND = { top: 90, accel: 300 };
// His hand comes down onto a thing from ABOVE it, metres; he holds it out
// to his strong side at OUT ([forward, up, side] metres, his own frame).
const ABOVE = 0.25, OUT = [0.2, 0.95, 0.6];
// Taking a thing from above, his elbow goes up and out to his strong side
// (robot/rig.mjs: the way the elbow goes, [forward, up, side]).
const ELBOW_UP = [0, 1, 0.5];

export function picksUpAndDrops({ body, pace, gait, spotsFor, solidsFor }) {
  const strong = body.strong > 0 ? 1 : 0, other = 1 - strong;
  // His strong hand's pose numbers for a point of his own frame (metres), bent `bend`.
  const hand = (bend, p) => { const [f, u, s] = handAt(body, bend, p); return { [`h${strong}x`]: f, [`h${strong}y`]: -u, [`h${strong}s`]: s }; };
  const keys = ["x", "y", "s"].map((k) => `h${strong}${k}`);
  // Moving his strong hand to `to` (pose numbers), by way of `via`.
  const moveHand = (mem, pose, via, to) => {
    mem.a = mem.a ?? {}; mem.b = mem.b ?? {};
    const leg = arrived(mem.a) ? mem.b : mem.a, target = leg === mem.a ? via : to;
    const v = easedMove(leg, keys.map((k) => pose[k]), keys.map((k) => target[k]), HAND.top, HAND.accel);
    return { done: arrived(mem.b), numbers: Object.fromEntries(keys.map((k, i) => [k, v[i]])) };
  };
  const elbowUp = { [`h${strong}ex`]: ELBOW_UP[0], [`h${strong}ey`]: ELBOW_UP[1], [`h${strong}es`]: body.strong * ELBOW_UP[2] };
  const otherHangs = (pose) => { const h = hanging(pose); return Object.fromEntries(["x", "y", "s", "w", "free"].map((k) => [`h${other}${k}`, h[`h${other}${k}`]])); };
  // Braced, his other hand goes to the edge he braces on (bend.braceAt, his frame), as he bends.
  const otherKeys = ["x", "y", "s"].map((k) => `h${other}${k}`);
  const otherBraces = (mem, pose, bend) => {
    if (!bend.brace) return otherHangs(pose);
    const [f, u, s] = handAt(body, bend, bend.braceAt), to = [f, -u, s];
    const v = easedMove(mem, otherKeys.map((k) => pose[k]), to, HAND.top, HAND.accel);
    return { [`h${other}free`]: 0, [`h${other}w`]: 0, [`h${other}ex`]: null, ...Object.fromEntries(otherKeys.map((k, i) => [k, v[i]])) };
  };

  return function task(me, view, s, mem) {
    const w = view.world, parcel = w.parcels[s.thing], top = [parcel.x, parcel.y + parcel.size / 2, parcel.z];
    mem.phase = mem.phase ?? "back";
    mem.spot = mem.spot ?? bestSpot(body, top, spotsFor(w, parcel));
    const sp = mem.spot, hangs = { hands: 0, ...hanging(me.pose) }, here = [me.x, me.z];
    // Walking, he keeps clear of what's solid by as far as his arms swing
    // (and contact): first a step back from it, if he's closer, facing it still.
    mem.solids = mem.solids ?? solidsFor(w).map((o) => ({ ...o, clear: walkingHalfWidth(me) + CONTACT }));
    if (mem.phase === "back") {
      if (!isClear(here, mem.solids)) return { walk: { speed: -BACKING, heading: me.heading }, pose: { ...STRAIGHT, ...hangs } };
      mem.phase = "walk";
    }
    if (mem.phase === "walk") {
      if (!mem.points) {
        // Round it, clear, to straight out from his spot; then straight in to it, facing it.
        const [hx, hz] = dirOf(sp.heading);
        let d = 0;
        while (!isClear([sp.at[0] - hx * d, sp.at[1] - hz * d], mem.solids)) d += 0.01;
        const outside = [sp.at[0] - hx * d, sp.at[1] - hz * d];
        mem.points = [...findWay(here, outside, mem.solids), sp.at];
      }
      const out = followPath(me, mem.points, mem, pace, gait);
      if (!out.done) return { walk: out, pose: { ...STRAIGHT, ...hangs } };
      mem.phase = "face";
    }
    if (mem.phase === "face") {
      if (!turnedTo(me, sp.heading, 0.02, 0.05)) return { walk: { speed: 0, heading: sp.heading }, pose: { ...STRAIGHT, ...hangs } };
      mem.phase = "reach";
    }
    const still = { walk: { speed: 0, heading: me.heading } };
    if (mem.phase === "reach") {
      // Bent just as his reach to it needs, his hand over it and down onto it.
      const p = inFrame([me.x, me.z], me.heading, top);
      mem.to = mem.to ?? hand(sp.bend, p);
      mem.via = mem.via ?? hand(sp.bend, [p[0], p[1] + ABOVE, p[2]]);
      mem.reach = mem.reach ?? {};
      const h = moveHand(mem.reach, me.pose, mem.via, mem.to), pose = { hip: sp.bend.hip, lean: sp.bend.lean, twist: sp.bend.twist, brace: sp.bend.brace, droop: 0, headTurn: 0, headTilt: 0.3, hands: 1, [`h${strong}free`]: 0, [`h${strong}w`]: 0, ...elbowUp, ...h.numbers, ...otherBraces((mem.braceHand = mem.braceHand ?? {}), me.pose, sp.bend) };
      const bentAll = ["hip", "lean", "twist"].every((k) => Math.abs((me.pose[k] ?? 0) - sp.bend[k]) < 1e-6);
      if (!h.done || !bentAll) return { ...still, pose };
      mem.phase = "lift";
      return { ...still, pose, parcel: { take: s.thing } };
    }
    if (mem.phase === "lift") {
      // Up and out to his side: his hand rises first, then out, as he straightens.
      const p = inFrame([me.x, me.z], me.heading, top);
      mem.up = mem.up ?? hand(STRAIGHT, [p[0] * 0.6, Math.max(p[1], OUT[1]) + ABOVE, p[2]]);
      mem.out = mem.out ?? hand(STRAIGHT, [OUT[0], OUT[1], body.strong * OUT[2]]);
      mem.lift = mem.lift ?? {};
      const h = moveHand(mem.lift, me.pose, mem.up, mem.out), pose = { ...STRAIGHT, hands: 1, ...elbowUp, ...h.numbers, ...otherHangs(me.pose) };
      const straight = ["hip", "lean", "twist"].every((k) => Math.abs((me.pose[k] ?? 0) - STRAIGHT[k]) < 1e-6);
      if (!h.done || !straight) return { ...still, pose };
      // He lets go.
      return { ...still, pose: { ...STRAIGHT, ...hangs }, parcel: { drop: true }, done: true };
    }
    return { ...still, done: true };
  };
}
