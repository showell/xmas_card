// The dog darts out of the front door: from where he waits in the arch,
// his snout at the doorway (between the wife and the front wall), through
// the doorway once the door is open enough (roomToGo, the direction's cue),
// and out on the slant, straight for `toward` (never toward the camera: he
// is the watcher). Off the mark like a shot, braking into each corner of
// his way; from a metre past the door's line he eases off to a trot, and
// trots on along the same line until `until(view, me)`.
//
//   wayOut(toward) -> [[x, z], [x, z]]   the doorway, and a metre past `toward`
//   roomToGo(door, toward) -> bool        is the door open enough for him?
//   dartsOut(me, view, s, mem) -> decision   the task "goes out"; `s`: { toward, until }
//
// dartsOut writes his gaze (`me.gaze`, neck.mjs) and remembers his way and
// his progress in `mem` (points, leg, off, cleared, out). The events he
// makes, for whoever is watching: "the dog darts" (he is off), "the dog
// clears the threshold" (all of him past the door's line), and "the dog is
// out the door" (his middle three feet out). Places are [x, z] in metres;
// "past the door" is measured south of the front wall, `PLAN.F`.

import { headingTo, dist, wrap } from "../../world/ground.mjs";
import { SPOTS } from "../../world/places.mjs";
import { PLAN } from "../../world/plan.mjs";
import { segmentsApart } from "../../world/segments.mjs";
import { doorEdge } from "../../house/door_opening.mjs";
import { followPath } from "../../pace/follow_path.mjs";
import { brakingSpeed } from "../../pace/braking.mjs";
import { cornerSpeed } from "../../pace/turning.mjs";
import { HALF_WIDTH, HALF_LENGTH } from "./size.mjs";
import { DARTING, RUN, TROT, CORNER, LEAD } from "./gaits.mjs";
import { keepsInReach, gazeToward, gazeAt } from "./neck.mjs";
import { ownerFace, ownerOf } from "./owner.mjs";
import { gazesAtOwner } from "./watches.mjs";

// Three feet, in metres; the dart's length past the door's line (metres:
// he eases off from half a metre short of it, losing 2 m/s a metre, to a
// trot); the room he wants between the door and his way (metres).
const THREE_FEET = 0.914, DART = 1.5, ROOM = 0.2;

// His way out: from the doorway, on along the slant through `toward` to a
// metre beyond it.
export function wayOut(toward) {
  const from = SPOTS["in the doorway"], len = dist(from, toward), on = (len + 1) / len;
  return [from, [from[0] + (toward[0] - from[0]) * on, from[1] + (toward[1] - from[1]) * on]];
}
// Is the door open enough for him? Its panel, hinge to free edge, is clear
// of his way out, from where he waits, by his half width and a little room.
export function roomToGo(door, toward) {
  const panel = [PLAN.door.hinge, doorEdge(door.angle)], way = [SPOTS["dog waits"], ...wayOut(toward)];
  for (let i = 0; i + 1 < way.length; i++) if (segmentsApart(panel, [way[i], way[i + 1]]) < HALF_WIDTH + ROOM) return false;
  return true;
}

export function dartsOut(me, view, s, mem) {
  mem.points = mem.points ?? wayOut(s.toward);
  // Like a runner, he leans into each turn a little before its corner.
  const out = followPath(me, mem.points, mem, RUN, DARTING, LEAD);
  const events = mem.off ? [] : [{ name: "the dog darts" }];
  mem.off = true;
  if (!mem.cleared && me.z < PLAN.F - HALF_LENGTH) { mem.cleared = true; events.push({ name: "the dog clears the threshold" }); }
  if (!mem.out && me.z < PLAN.F - THREE_FEET) { mem.out = true; events.push({ name: "the dog is out the door" }); }
  const past = PLAN.F - me.z;
  let speed = past > DART - 0.5 ? Math.max(TROT, out.speed - (past - (DART - 0.5)) * 2) : Math.max(out.speed, 0.8);
  // He brakes into each corner of his way, so he turns on it and not wide
  // into the jamb or the door; then bursts on out of it. (The sharper the
  // corner, the slower he takes it; he is at corner speed 0.35 m before
  // it, where followPath moves him on to the next leg.)
  const leg = mem.leg ?? 0, P = mem.points;
  if (leg < P.length - 1) {
    const turn = Math.abs(wrap(headingTo(P[leg], P[leg + 1]) - headingTo([me.x, me.z], P[leg])));
    const fast = cornerSpeed(turn, CORNER, RUN);
    speed = Math.min(speed, brakingSpeed(DARTING.decel, Math.max(0, dist([me.x, me.z], P[leg]) - 0.35), fast));
  }
  // Inside, he looks where he runs; past the threshold, at his owner.
  // (Between the threshold and three feet out his head turns to his
  // owner; from three feet out the invariant holds.)
  const owner = ownerOf(me, view.world), face = ownerFace(me, view), camera = view.world.camera;
  let look = null;
  if (!mem.cleared) gazeToward(me, { heading: out.heading, pitch: -0.1 }, camera);
  else if (!mem.out) { gazeToward(me, gazeAt(me, face, camera), camera); look = face; }
  else look = gazesAtOwner(me, view);
  // Out the door, his line bends so his owner stays within his neck's reach.
  const heading = mem.out ? keepsInReach(out.heading, headingTo([me.x, me.z], [owner.x, owner.z])) : out.heading;
  return { walk: { ...out, heading, speed: Math.min(speed, RUN) }, posture: "move", gait: DARTING, look, pose: { wag: 0.9 }, done: mem.out && s.until(view, me), keep: true, events };
}
