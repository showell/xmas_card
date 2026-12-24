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
//   "backs to"     { what, stance, facing }   holding them, backs away to there, a few steps, facing
//                  away from it (scene the-oven: out of his way, he coming at her), then faces that way
//   "watches"      { what, who }   holding them, turns to face `who` (an actor's name), as he moves;
//                  never done (the scene's last direction for her)
//   CARRY          where her hands carry things walking: [forward, up, right] of her, each hand

import { add } from "../../world/vectors.mjs";
import { dist, headingTo, wrap } from "../../world/ground.mjs";
import { turnedTo } from "../../pace/turning.mjs";
import { brakingSpeed } from "../../pace/braking.mjs";
import { job } from "./job.mjs";
import { toWorld, STANDING_BEND, handsPose, ELBOWS, PLANNED } from "./hands.mjs";
import { THINGS, SET, sayAll, overEdge } from "./things.mjs";
import { mouthAt } from "../../furniture/bin.mjs";
import { SCALE } from "./size.mjs";

// (For v1's figure, at her scale.)
export const CARRY = [[0.16, 0.8, -0.12], [0.16, 0.8, 0.12]].map((p) => p.map((v) => v * SCALE));
const carried = (me) => CARRY.map((p) => toWorld(me, p));
// What her hands hold, where they have it: each thing in its hand, as a decision.
const holding = (world, what, hands) => sayAll(what.flatMap((n, i) => (n ? [THINGS[n].says(THINGS[n].inHand(hands[i], THINGS[n].get(world)))] : [])));
const carrying = (what) => (me, view) => ({ hands: carried(me), ...holding(view.world, what, carried(me)) });
// Standing, holding them before her: her pose and where they are.
const holds = (me, view, what) => {
  const { hands, ...things } = carrying(what)(me, view);
  return { pose: { ...handsPose(me, hands, ELBOWS.down), lean: 0, hip: 52, headTilt: 0.1 }, poseRates: PLANNED, ...things };
};
// Backing, her pace, m/s: a few careful steps; facing within NEARLY (radians) of straight away from
// where she backs to, she sets off at once.
const BACKING = 0.6, NEARLY = 0.35;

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
  // She turns to face away from where she backs to, backs there, and turns to face `facing`.
  "backs to"(me, view, s, mem) {
    const hold = holds(me, view, s.what);
    mem.away = mem.away ?? headingTo(s.stance, [me.x, me.z]);
    // (Already nearly facing away from it, she backs off at once, squaring up as she goes.)
    if (!mem.turned) {
      if (Math.abs(wrap(mem.away - me.heading)) > NEARLY && !turnedTo(me, mem.away, 0.05, 0.15)) return { walk: { speed: 0, heading: mem.away }, ...hold };
      mem.turned = true;
    }
    const left = dist([me.x, me.z], s.stance);
    if (!mem.there && (left > 0.04 || Math.abs(me.speed) > 0.03)) return { walk: { speed: -Math.min(BACKING, brakingSpeed(gait.decel, Math.max(0, left - 0.02))), heading: left > 0.1 ? headingTo(s.stance, [me.x, me.z]) : me.heading }, ...hold };
    mem.there = true;
    return { walk: { speed: 0, heading: s.facing }, ...hold, done: turnedTo(me, s.facing, 0.03, 0.1), keep: true };
  },
  "watches"(me, view, s) {
    const a = view.world.actors[s.who];
    return { walk: { speed: 0, heading: headingTo([me.x, me.z], [a.x, a.z]) }, ...holds(me, view, s.what) };
  },
});
