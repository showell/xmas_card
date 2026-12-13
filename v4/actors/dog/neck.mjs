// The dog's neck and gaze. His gaze (`me.gaze`: { heading, pitch }, in the
// world) is his own; the drawing shows it, and never decides it.
//
// THE INVARIANT: once he is out the door, he looks at his owner, always (to
// within the one cheat, AWAY). His body turns to keep his owner within his
// neck's reach (REACH_SAFE), and if it ever could not, the scene stops
// rather than show him looking away.

import { DT } from "../../world/clock.mjs";
import { wrap, headingTo } from "../../world/ground.mjs";
import { aim } from "../../look/aim.mjs";
import { turnToward } from "../../look/turn_toward.mjs";
import { outsideCone, crossesAway } from "../../look/away_cheat.mjs";
import { focusPoint } from "../../look/focus.mjs";
import { neckPivotAt, shouldersOf } from "./skeleton.mjs";

// How far his head turns from his shoulders (radians, across), how far up
// or down, and how quickly it turns. Where it pivots is his skeleton's
// (skeleton.mjs).
export const NECK = { turn: 2.0, pitch: [-0.6, 1.0], rate: 6 };
// How far round his owner may get before his body turns to keep him in reach.
export const REACH_SAFE = NECK.turn - 0.2;
// Where he looks when he watches his owner: his face (metres up).
const OWNER_FACE = 1.75;
// The cheat: he never looks within AWAY (a fifth of a right angle) of
// straight away from the camera (look/away_cheat.mjs).
export const AWAY = 0.2 * (Math.PI / 2);

// Where his neck pivots, in the world, in the pose he is in.
export const neckPivot = neckPivotAt;
// The way from his neck to a point: { heading, pitch }.
export const aimAt = (me, p) => aim(neckPivot(me), p);
// Straight away from the camera (`camera.position`), from his neck.
export const awayFromCamera = (me, camera) => { const n = neckPivot(me), c = camera.position; return headingTo([c[0], c[2]], [n[0], n[2]]); };
// Where he looks to see a point: straight at it, or the cheat's edge.
export const gazeAt = (me, p, camera) => outsideCone(aimAt(me, p), awayFromCamera(me, camera), AWAY);
// His owner (`me.owner`), and his owner's face, where he looks.
export const ownerOf = (me, world) => world.actors[me.owner];
export const ownerFace = (me, view) => focusPoint(view.world, me.owner, OWNER_FACE);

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

// His gaze on a point (`what` names it, for the error), within his neck's
// reach of his shoulders; and the invariant, asserted. Returns the point.
export function gazesOn(me, view, point, what) {
  const camera = view.world.camera;
  gazeToward(me, gazeAt(me, point, camera), camera);
  const turn = Math.abs(wrap(me.gaze.heading - shouldersOf(me)));
  if (turn > NECK.turn || me.gaze.pitch < NECK.pitch[0] || me.gaze.pitch > NECK.pitch[1]) {
    throw new Error(`[dog] at ${view.t.toFixed(2)} s he would look away from ${what}: his head turned ${turn.toFixed(2)} rad, pitched ${me.gaze.pitch.toFixed(2)}`);
  }
  return point;
}
// His gaze on his owner's face.
export const gazesAtOwner = (me, view) => gazesOn(me, view, ownerFace(me, view), "his owner");
