// Her handwork, planned whole from where she stands, and played frame by
// frame (DT): a list of moves, each her hands (and her bend) from where the
// last left them to where it puts them, eased, in as long as her hands take
// to get there (HAND, metres a second at their quickest: she is efficient,
// never hurried: Steve 12-23, "She does not rush, but she is efficient in
// her movements"), or as long as the move says. Her bend is the least that
// reaches the move's end (hands.mjs bendFor), unless the move says.
//
//   handPlan(me, from, moves) -> frames
//     from: { hands: [left, right] (world points; null, a hand left hanging free all through), bend: { lean, hip }, headTilt,
//             elbows? [left, right] (each elbow's way: hands.mjs ELBOWS) }
//     moves: [{ left?, right? (a world point, or "rest": hanging), bend?, headTilt?, seconds?,
//               elbows? [left, right] (each elbow's way by the move's end, turning with it; either
//               undefined: as it was),
//               path?(u) -> [left, right], during?(u, hands) -> {...}, at?(hands) -> {...} }]
//       path: her hands along a way of their own (a handle on its door's arc), u its eased share; her
//       bend then the least that reaches them, frame by frame; its time, if it doesn't say, as long as
//       her hands take along it
//       during: what else each of its frames carries (the tin in her hand, the oven's door), u its
//       eased share; at: what its last frame carries too (an event, the food let go)
//     frames: [{ hands, bend, headTilt, elbows? (if `from` or a move says), ...during, ...at }]

import { DT } from "../../world/clock.mjs";
import { EASE, lerp } from "../../world/milestones.mjs";
import { len, sub } from "../../world/vectors.mjs";
import { bendFor, restOf } from "./hands.mjs";

// Her hands' quickest, metres a second; a move takes at least LEAST seconds. (Eased, a move's peak
// speed is half again its mean: its time is 1.5 times its way over HAND.)
const HAND = 0.9, LEAST = 0.25;

// How far her hands go along a path, the further of the two (its way in PATH_STEPS straight pieces).
const PATH_STEPS = 20;
function pathWay(path) {
  let way = [0, 0], was = path(0);
  for (let k = 1; k <= PATH_STEPS; k++) { const h = path(k / PATH_STEPS); way = way.map((w, i) => (h[i] && was[i] ? w + len(sub(h[i], was[i])) : w)); was = h; }
  return Math.max(...way);
}

export function handPlan(me, from, moves) {
  const out = [];
  let hands = from.hands, bend = from.bend, headTilt = from.headTilt, elbows = from.elbows;
  for (const m of moves) {
    const want = [m.left, m.right];
    const targetBend = m.bend ?? bendFor(me, want.map((w, i) => (w === "rest" || w === undefined ? null : w)));
    const rest = restOf(me, targetBend);
    const to = want.map((w, i) => (w === undefined ? hands[i] : w === "rest" ? rest[i] : w));
    const way = m.path ? (m.seconds === undefined ? pathWay(m.path) : 0) : Math.max(0, ...to.map((p, i) => (p === null || hands[i] === null ? 0 : len(sub(p, hands[i])))));
    const seconds = m.seconds ?? Math.max(LEAST, (1.5 * way) / HAND);
    const n = Math.max(1, Math.round(seconds / DT)), fromHands = hands, fromBend = bend, fromTilt = headTilt, tilt = m.headTilt ?? headTilt;
    const fromElbows = elbows, toElbows = elbows && m.elbows ? elbows.map((e, i) => m.elbows[i] ?? e) : elbows;
    for (let k = 1; k <= n; k++) {
      const u = EASE(k / n), h = m.path ? m.path(u) : to.map((p, i) => (p === null || fromHands[i] === null ? p : lerp(fromHands[i], p, u)));
      const b = m.path ? bendFor(me, h) : { lean: lerp(fromBend.lean, targetBend.lean, u), hip: lerp(fromBend.hip, targetBend.hip, u) };
      out.push({ hands: h, bend: b, headTilt: lerp(fromTilt, tilt, u), ...(elbows ? { elbows: fromElbows.map((e, i) => lerp(e, toElbows[i], u)) } : {}), ...(m.during?.(u, h) ?? {}), ...(k === n ? m.at?.(h) ?? {} : {}) });
    }
    hands = m.path ? m.path(1) : to; bend = m.path ? bendFor(me, hands) : targetBend; headTilt = tilt; elbows = toElbows;
  }
  return out;
}
