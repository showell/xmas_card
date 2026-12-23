// Her handwork, planned whole from where she stands, and played frame by
// frame (DT): a list of moves, each her hands (and her bend) from where the
// last left them to where it puts them, eased, in as long as her hands take
// to get there (HAND, metres a second at their quickest: she is efficient,
// never hurried: Steve 12-23, "She does not rush, but she is efficient in
// her movements"), or as long as the move says. Her bend is the least that
// reaches the move's end (hands.mjs bendFor), unless the move says.
//
//   handPlan(me, from, moves) -> frames
//     from: { hands: [left, right] (world points; null, a hand left hanging free all through), bend: { lean, hip }, headTilt }
//     moves: [{ left?, right? (a world point, or "rest": hanging), bend?, headTilt?, seconds?,
//               path?(u) -> [left, right], during?(u, hands) -> {...}, at?(hands) -> {...} }]
//       path: her hands along a way of their own (a handle on its door's arc), u its eased share; her
//       bend then the least that reaches them, frame by frame
//       during: what else each of its frames carries (the tin in her hand, the oven's door), u its
//       eased share; at: what its last frame carries too (an event, the food let go)
//     frames: [{ hands, bend, headTilt, ...during, ...at }]

import { DT } from "../../world/clock.mjs";
import { EASE, lerp } from "../../world/milestones.mjs";
import { len, sub } from "../../world/vectors.mjs";
import { bendFor, restOf } from "./hands.mjs";

// Her hands' quickest, metres a second; a move takes at least LEAST seconds. (Eased, a move's peak
// speed is half again its mean: its time is 1.5 times its way over HAND.)
const HAND = 0.9, LEAST = 0.25;

export function handPlan(me, from, moves) {
  const out = [];
  let hands = from.hands, bend = from.bend, headTilt = from.headTilt;
  for (const m of moves) {
    const want = [m.left, m.right];
    const targetBend = m.bend ?? bendFor(me, want.map((w, i) => (w === "rest" || w === undefined ? null : w)));
    const rest = restOf(me, targetBend);
    const to = want.map((w, i) => (w === undefined ? hands[i] : w === "rest" ? rest[i] : w));
    const way = m.path ? 0 : Math.max(0, ...to.map((p, i) => (p === null || hands[i] === null ? 0 : len(sub(p, hands[i])))));
    const seconds = m.seconds ?? Math.max(LEAST, (1.5 * way) / HAND);
    const n = Math.max(1, Math.round(seconds / DT)), fromHands = hands, fromBend = bend, fromTilt = headTilt, tilt = m.headTilt ?? headTilt;
    for (let k = 1; k <= n; k++) {
      const u = EASE(k / n), h = m.path ? m.path(u) : to.map((p, i) => (p === null || fromHands[i] === null ? p : lerp(fromHands[i], p, u)));
      const b = m.path ? bendFor(me, h) : { lean: lerp(fromBend.lean, targetBend.lean, u), hip: lerp(fromBend.hip, targetBend.hip, u) };
      out.push({ hands: h, bend: b, headTilt: lerp(fromTilt, tilt, u), ...(m.during?.(u, h) ?? {}), ...(k === n ? m.at?.(h) ?? {} : {}) });
    }
    hands = m.path ? m.path(1) : to; bend = m.path ? bendFor(me, hands) : targetBend; headTilt = tilt;
  }
  return out;
}
