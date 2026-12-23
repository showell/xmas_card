// Out of doors, the dog keeps by his owner: every frame he picks a spot
// beside him clear of what is in his way (beside_owner.mjs), and trots
// there by a way round whatever is between (world/ways.mjs). There he
// stops facing his owner, and after 18 frames (0.6 s) sits; his eyes on
// his owner all the while, his body never turned further from him than his
// neck reaches (neck.mjs keepsInReach); when the spot
// moves off (his owner moves), or something comes into his room (the tree
// swinging round), he gets up and keeps by him.
//
//   keepsByOwner(me, view) -> decision   { walk, posture, pose, look }: his eyes on his owner
//                                        (or what he watches: watches.mjs) all the while
//
// Writes `me.settled` (arrived), `me.settledFor` (frames since), `me.way`
// ({ points, goal, leg }: his way there) and `me.side` (beside_owner.mjs).

import { headingTo, dist, wrap } from "../../world/ground.mjs";
import { findWay } from "../../world/ways.mjs";
import { clearWay, isClear } from "../../world/obstacles.mjs";
import { followPath, pathLeft } from "../../pace/follow_path.mjs";
import { brakingSpeed } from "../../pace/braking.mjs";
import { curving } from "../../pace/turning.mjs";
import { TROTTING, TROT } from "./gaits.mjs";
import { inHisWay } from "./in_his_way.mjs";
import { picksSpotBeside } from "./beside_owner.mjs";
import { ownerOf } from "./owner.mjs";
import { gazesAtFocus } from "./watches.mjs";
import { keepsInReach } from "./neck.mjs";

export function keepsByOwner(me, view) {
  const look = gazesAtFocus(me, view), world = view.world, here = [me.x, me.z];
  const owner = ownerOf(me, world), obs = inHisWay(world, owner), goal = picksSpotBeside(me, owner, obs);
  const toOwner = headingTo(here, [owner.x, owner.z]), d = dist(here, goal);
  // Arrived (within 0.2 m, nearly still), he stops facing his owner; he
  // leaves once the spot is 0.8 m off or where he is gets in the way.
  if (me.settled && (d > 0.8 || !isClear(here, obs))) me.settled = false;
  if (!me.settled && d < 0.2 && Math.abs(me.speed) < 0.3) { me.settled = true; me.settledFor = 0; me.way = null; }
  if (me.settled) {
    me.settledFor += 1;
    return { walk: { speed: 0, heading: toOwner }, posture: me.settledFor > 18 ? "sit" : "stand", pose: { wag: 0.6 }, look };
  }
  // On his way: a fresh way when he has none, when his owner's moved off
  // from where it led, or when something has come into it.
  const w = me.way, next = w ? w.points[Math.min(w.leg ?? 0, w.points.length - 1)] : null;
  if (!w || dist(w.goal, goal) > 0.5 || !isClear(here, obs) || !clearWay(here, next, obs)) {
    me.way = { points: findWay(here, goal, obs), goal };
  } else {
    w.points[w.points.length - 1] = goal;
  }
  const out = followPath(me, me.way.points, me.way, TROT, TROTTING);
  // He curves as he goes rather than stopping to turn: slower the harder
  // he turns, but never stopped short of where he is going.
  const pts = me.way.points, rest = pathLeft(here, pts, Math.min(me.way.leg ?? 0, pts.length - 1));
  const turn = Math.abs(wrap(out.heading - me.heading));
  const speed = out.done ? 0 : Math.min(TROT, brakingSpeed(TROTTING.decel, Math.max(0, rest - 0.05))) * curving(turn, 0.35);
  // (His body turned no further from his owner than his neck reaches, so his eyes stay on him.)
  return { walk: { speed, heading: out.done ? toOwner : keepsInReach(out.heading, toOwner) }, posture: "move", pose: { wag: 0.9 }, look };
}
