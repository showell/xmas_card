// The dog's neck and gaze. His gaze (`me.gaze`: { heading, pitch }, in the
// world) is his own; the drawing shows it, and never decides it.
//
// THE INVARIANT: once he is out the door, he looks at what he watches (his
// owner; the tree as it goes down: watches.mjs), always, to within the one
// cheat, AWAY. His body turns to keep it within his neck's reach
// (REACH_SAFE), and if it ever could not, the scene stops rather than show
// him looking away (gazesOn).
//
//   NECK, REACH_SAFE, AWAY                 his neck's limits and the cheat (radians)
//   aimAt(me, p) -> { heading, pitch }     from his neck pivot to p [x, y, z]
//   awayFromCamera(me, camera) -> heading
//   gazeAt(me, p, camera) -> { heading, pitch }   where he looks to see p
//   gazeToward(me, to, camera)             turns `me.gaze` one frame toward `to`
//   keepsInReach(heading, toOwner) -> heading      for his body
//   gazesOn(me, view, point, what) -> point        turns `me.gaze`, asserts the invariant
//
// Headings are radians, 0 north, +pi/2 east; pitch is radians, up positive.

import { DT } from "../../world/clock.mjs";
import { wrap, headingTo } from "../../world/ground.mjs";
import { aim } from "../../look/aim.mjs";
import { turnToward } from "../../look/turn_toward.mjs";
import { outsideCone, crossesAway } from "../../look/away_cheat.mjs";
import { shouldersOf } from "../../world/spine.mjs";
import { neckPivotAt } from "./skeleton.mjs";

// How far his head turns from his shoulders (radians, either way), how far
// down and up (radians), and how quickly it turns (radians a second). Where it pivots is his skeleton's
// (skeleton.mjs).
export const NECK = { turn: 2.0, pitch: [-0.6, 1.0], rate: 6 };
// How far round his owner may get from his heading (radians) before his
// body turns to keep him in reach: the neck's turn less 0.2 to spare.
export const REACH_SAFE = NECK.turn - 0.2;
// The cheat: he never looks within AWAY (a fifth of a right angle) of
// straight away from the camera (look/away_cheat.mjs).
export const AWAY = 0.2 * (Math.PI / 2);

// The way from his neck to a point: { heading, pitch }.
export const aimAt = (me, p) => aim(neckPivotAt(me), p);
// Straight away from the camera (`camera.position`), from his neck.
export const awayFromCamera = (me, camera) => { const n = neckPivotAt(me), c = camera.position; return headingTo([c[0], c[2]], [n[0], n[2]]); };
// Where he looks to see a point: straight at it, or the cheat's edge.
export const gazeAt = (me, p, camera) => outsideCone(aimAt(me, p), awayFromCamera(me, camera), AWAY);

// He turns his gaze toward `to` ({ heading, pitch }), as quickly as his neck
// turns; except that across the middle of the cheat he snaps, at once.
export function gazeToward(me, to, camera) {
  const g = me.gaze ?? { heading: me.heading, pitch: 0 }, next = turnToward(g, to, NECK.rate * DT);
  me.gaze = crossesAway(g.heading, to.heading, awayFromCamera(me, camera)) ? { heading: to.heading, pitch: next.pitch } : next;
}
// A heading for his body that keeps his owner (at heading `toOwner`)
// within his neck's reach: `heading` itself, or as near it as keeps him.
export function keepsInReach(heading, toOwner) {
  const off = wrap(heading - toOwner);
  return Math.abs(off) > REACH_SAFE ? wrap(toOwner + Math.sign(off) * REACH_SAFE) : heading;
}

// His gaze on a point (`what` names it, for the error): turns his gaze
// toward it, then asserts the invariant, throwing if his gaze is past his
// neck's turn from his shoulders or past its pitch. Returns the point.
export function gazesOn(me, view, point, what) {
  const camera = view.world.camera;
  gazeToward(me, gazeAt(me, point, camera), camera);
  const turn = Math.abs(wrap(me.gaze.heading - shouldersOf(me)));
  if (turn > NECK.turn || me.gaze.pitch < NECK.pitch[0] || me.gaze.pitch > NECK.pitch[1]) {
    throw new Error(`[dog] at ${view.t.toFixed(2)} s he would look away from ${what}: his head turned ${turn.toFixed(2)} rad, pitched ${me.gaze.pitch.toFixed(2)}`);
  }
  return point;
}
