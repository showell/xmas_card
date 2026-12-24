// What she does indoors at the front door, left open (scene entering-house): she comes
// down the hall to the open door's free edge, takes its inner knob, and
// sends it shut with one push, just hard enough that it coasts to its frame
// and latches (house/door_coast.mjs speedToShut, a little over), and lets
// go; then back up the hall. She has shut it a thousand times: one push,
// no follow-through. Her hand is drawn from her body (draw/figures.mjs:
// at full reach, HAND ahead of her and to her right), so where she stands
// is where that puts her hand on the knob.
//
//   shutsInside(gait) -> tasks
//     "goes to" { to: [x, z], facing? }   walks there, and turns to face `facing` (radians)
//     "pushes the door shut" { most }     reaches for the knob ("she touches the knob" as her
//         hand gets there), then pushes, no harder than `most` (radians a second, each second),
//         till the door swings at the speed that shuts it ("she pushes the door" as the push
//         starts), and lets go
//   HAND                                  her hand at full reach, [ahead, right], metres
//   standsFor(knob, facing) -> [x, z]     where she stands, facing `facing`, her hand on `knob`

import { DT } from "../../world/clock.mjs";
import { clamp } from "../../world/numbers.mjs";
import { followPath } from "../../pace/follow_path.mjs";
import { turnedTo } from "../../pace/turning.mjs";
import { HINGE } from "../../house/door_opening.mjs";
import { speedToShut } from "../../house/door_coast.mjs";
import { SCALE } from "./size.mjs";

// Her walking speed, m/s; a little over the least shutting speed, so it latches firmly.
const WALK = 1.1, FIRM = 1.15;
// Her elbow down as she reaches (the door stands just to her right: an elbow out would go into it).
const ELBOW = [0, -1, 0];
// (draw/figures.mjs: her right hand at reach 1, 36 units ahead and 22 to her right, her units 100 to
// the metre times her scale.)
export const HAND = [0.36 * SCALE, 0.22 * SCALE];
export const standsFor = (knob, facing) => [knob[0] - Math.sin(facing) * HAND[0] - Math.cos(facing) * HAND[1], knob[1] - Math.cos(facing) * HAND[0] + Math.sin(facing) * HAND[1]];

export const shutsInside = (gait) => ({
  "goes to"(me, view, s, mem) {
    mem.points = mem.points ?? [s.to];
    const out = mem.there ? { speed: 0, heading: s.facing ?? me.heading, done: true } : followPath(me, mem.points, mem, WALK, gait);
    if (out.done) mem.there = true;
    if (!mem.there) return { walk: out, pose: { reach: 0, headTilt: 0, lean: 0 } };
    const facing = s.facing ?? me.heading;
    return { walk: { speed: 0, heading: facing }, pose: { reach: 0, headTilt: 0, lean: 0 }, done: turnedTo(me, facing, 0.05, 0.1) };
  },
  "pushes the door shut"(me, view, s, mem) {
    const d = view.world.door, onKnob = me.pose.reach >= 0.95, events = [];
    me.holdingKnob = onKnob && !mem.sent;
    if (onKnob && !mem.touched) { mem.touched = true; events.push({ name: "she touches the knob" }); }
    if (mem.sent) return { walk: { speed: 0, heading: me.heading }, pose: { reach: 0, headTilt: 0, lean: 0 }, door: 0, done: me.pose.reach < 0.05, events };
    if (!onKnob) return { walk: { speed: 0, heading: me.heading }, pose: { reach: 1, headTilt: 0.2, lean: 0, elbow: ELBOW }, events };
    const want = speedToShut(d.angle) * FIRM;
    if (d.omega <= want) { mem.sent = true; me.holdingKnob = false; return { walk: { speed: 0, heading: me.heading }, pose: { reach: 0, headTilt: 0, lean: 0 }, door: 0, events }; }
    if (!mem.pushed) { mem.pushed = true; events.push({ name: "she pushes the door" }); }
    return { walk: { speed: 0, heading: me.heading }, pose: { reach: 1, headTilt: 0.2, lean: 0.1, elbow: ELBOW }, door: clamp((want - d.omega) / DT - HINGE, -s.most, 0), events };
  },
});
