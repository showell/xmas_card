// She wipes the counter, round and round, till she hears `until` (the
// oven's timer): she goes to her place at the counter, puts her hand on the
// cloth, and wipes it in rounds over the worktop (ROUND seconds a round,
// RADIUS out), the cloth under her hand; hearing it, she stops where her hand
// is, lets go of the cloth there, and her hand comes back off the worktop
// and down (heard before her hand is on the cloth, she goes at once). A job with no end of its own: what she does while she waits, so
// she is never idle (tests/split.test.mjs). Metres and seconds.
//
//   wipes(gait) -> tasks
//     "wipes the counter" { stance [x, z], facing, around [x, y, z] (the middle of her rounds, on the
//       worktop), edge (the worktop's: things.mjs overEdge), until (a sound's name) }

import { add } from "../../world/vectors.mjs";
import { job, play } from "./job.mjs";
import { handPlan } from "./hand_plan.mjs";
import { STANDING_BEND } from "./hands.mjs";
import { SET, overEdge } from "./things.mjs";

const ROUND = 0.9, RADIUS = 0.08;

export const wipes = (gait) => {
  // To the cloth, her hand on it.
  // (Up over the worktop's edge first, then onto the cloth: reaching straight for it from her side,
  // her forearm would catch the edge.)
  const toCloth = job(gait, (me, view, s) => ({ stance: s.stance, facing: s.facing, holds: true, moves: () => [
    { right: overEdge(view.world.cloth.at, s.edge), headTilt: 0.3 },
    { right: add(view.world.cloth.at, [0, SET, 0]), headTilt: 0.4 },
  ] }));
  return {
    "wipes the counter"(me, view, s, mem) {
      const heard = view.heardSoFar.includes(s.until);
      // (Heard before her hand is on the cloth: she leaves it, and goes.)
      if (heard && !mem.onCloth) return { walk: { speed: 0, heading: me.heading }, pose: { hands: 0, lean: 0, hip: 52, headTilt: 0 }, done: true, keep: true };
      if (!mem.onCloth) {
        const d = toCloth(me, view, s, (mem.job = mem.job ?? {}));
        if (!d.done) return d;
        mem.onCloth = true;
        mem.hand = mem.job.frames[mem.job.frames.length - 1].hands;
        mem.bend = mem.job.frames[mem.job.frames.length - 1].bend;
        return { ...d, done: false, keep: undefined };
      }
      // (Heard mid-round: she stops there, and lets the cloth be.)
      if (heard && !mem.ending) mem.frames = null;
      if (!mem.frames || mem.k >= mem.frames.length) {
        if (mem.ending) return { walk: { speed: 0, heading: me.heading }, pose: { hands: 0 }, done: true };
        const hand = mem.hand, y = s.around[1] + SET, cloth = (h) => ({ cloth: { at: [h[0], s.around[1] + 0.003, h[2]], heading: view.world.cloth.heading } });
        if (heard) {
          mem.ending = true;
          mem.frames = handPlan(me, { hands: hand, bend: mem.bend, headTilt: 0.4 }, [{ right: add(hand[1], [0, 0.1, -0.08]) }, { right: "rest", bend: STANDING_BEND, headTilt: 0 }]);
        } else {
          // One round from where her hand is: out to the round, and round it.
          const c = s.around, start = mem.frames ? hand[1] : null;
          const at = (u) => [c[0] + RADIUS * Math.cos(2 * Math.PI * u), y, c[2] + RADIUS * 0.7 * Math.sin(2 * Math.PI * u)];
          mem.frames = handPlan(me, { hands: hand, bend: mem.bend, headTilt: 0.4 }, [
            ...(start ? [] : [{ right: at(0), seconds: 0.4, during: (u, h) => cloth(h[1]) }]),
            { seconds: ROUND, bend: mem.bend, path: (u) => [hand[0], at(u)], during: (u, h) => cloth(h[1]) },
          ]);
        }
        mem.k = 0;
      }
      const d = play(me, mem, true);
      if (!mem.ending) { mem.hand = mem.frames[mem.k - 1].hands; return { ...d, done: false, keep: undefined }; }
      return d.done ? { ...d, pose: { ...d.pose, hands: 0 } } : d;
    },
  };
};
