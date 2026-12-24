// Her hands on things (things.mjs), as jobs (job.mjs), each naming what is
// in each hand (`what`: [left, right], a thing's name or null):
//
//   "picks up"     { what, stance, facing, edge? }   takes them where they lie (on a worktop with
//                  that `edge`, from over it: things.mjs overEdge), and brings them up to carry
//                  (CARRY, before her middle); her hands keep them
//   "puts down"    { what, stance, facing, at: [left, right] }   carries them there and sets them
//                  down, each lying with its middle at its `at`; her hands come back off the worktop
//                  and down
//   "throws away"  { what, stance, facing, into }   carries them to the bin (`into`, its piece:
//                  furniture/bin.mjs) and lets them fall in
//   "carries to"   { what, stance, facing }   carries them there, and faces that way, holding them
//   CARRY          where her hands carry things walking: [forward, up, right] of her, each hand

import { add } from "../../world/vectors.mjs";
import { job } from "./job.mjs";
import { toWorld, STANDING_BEND } from "./hands.mjs";
import { THINGS, SET, sayAll, overEdge } from "./things.mjs";
import { mouthAt } from "../../furniture/bin.mjs";
import { SCALE } from "./size.mjs";

// (For v1's figure, at her scale.)
export const CARRY = [[0.16, 0.8, -0.12], [0.16, 0.8, 0.12]].map((p) => p.map((v) => v * SCALE));
const carried = (me) => CARRY.map((p) => toWorld(me, p));
// What her hands hold, where they have it: each thing in its hand, as a decision.
const holding = (world, what, hands) => sayAll(what.flatMap((n, i) => (n ? [THINGS[n].says(THINGS[n].inHand(hands[i], THINGS[n].get(world)))] : [])));
const carrying = (what) => (me, view) => ({ hands: carried(me), ...holding(view.world, what, carried(me)) });

export const handles = (gait) => ({
  "picks up": job(gait, (me, view, s) => ({
    stance: s.stance, facing: s.facing, holds: true,
    moves: (me2) => {
      const w = view.world, grips = s.what.map((n) => (n ? THINGS[n].grip(THINGS[n].get(w)) : "rest"));
      const up = grips.map((g) => (g === "rest" || !s.edge ? g : overEdge(g, s.edge)));
      return [
        ...(s.edge ? [{ left: up[0], right: up[1], headTilt: 0.3 }] : []),
        { left: grips[0], right: grips[1], headTilt: 0.4 },
        { left: s.what[0] ? carried(me2)[0] : "rest", right: s.what[1] ? carried(me2)[1] : "rest", bend: STANDING_BEND, headTilt: 0.1, during: (u, h) => holding(w, s.what, h) },
      ];
    },
  })),
  "puts down": job(gait, (me, view, s) => {
    const w = view.world, c = carrying(s.what);
    return {
      stance: s.stance, facing: s.facing, carry: (me2) => c(me2, view),
      moves: () => {
        const at = s.at.map((p, i) => (s.what[i] ? add(THINGS[s.what[i]].grip({ at: p }), [0, SET, 0]) : "rest"));
        const laid = () => sayAll(s.what.flatMap((n, i) => (n ? [THINGS[n].says(THINGS[n].laid(s.at[i], THINGS[n].get(w)))] : [])));
        const off = (p) => (p === "rest" ? "rest" : [p[0] - 0.1 * Math.sin(s.facing), p[1] + 0.1, p[2] - 0.1 * Math.cos(s.facing)]);
        return [
          { left: at[0], right: at[1], headTilt: 0.4, during: (u, h) => holding(w, s.what, h), at: laid },
          { left: off(at[0]), right: off(at[1]) },
          { left: "rest", right: "rest", bend: STANDING_BEND, headTilt: 0 },
        ];
      },
    };
  }),
  "throws away": job(gait, (me, view, s) => {
    const w = view.world, c = carrying(s.what), mouth = mouthAt(s.into);
    return {
      stance: s.stance, facing: s.facing, carry: (me2) => c(me2, view),
      moves: () => {
        // (A little over the bin's mouth, for her height: actors/wife/size.mjs.)
        const over = [add(mouth, [0, 0.16 * SCALE, 0.04]), add(mouth, [0, 0.16 * SCALE, -0.04])];
        const drop = (h) => sayAll(s.what.flatMap((n, i) => (n ? [THINGS[n].says(THINGS[n].dropped(h[i], mouth[1] + 0.05, THINGS[n].get(w)))] : [])));
        return [
          { left: s.what[0] ? over[0] : "rest", right: s.what[1] ? over[1] : "rest", headTilt: 0.4, during: (u, h) => holding(w, s.what, h), at: drop },
          { left: "rest", right: "rest", bend: STANDING_BEND, headTilt: 0 },
        ];
      },
    };
  }),
  "carries to": job(gait, (me, view, s) => {
    const c = carrying(s.what);
    return { stance: s.stance, facing: s.facing, carry: (me2) => c(me2, view), holds: true, moves: (me2) => [{ left: carried(me2)[0], right: carried(me2)[1], seconds: 0.2, during: (u, h) => holding(view.world, s.what, h) }] };
  }),
});
