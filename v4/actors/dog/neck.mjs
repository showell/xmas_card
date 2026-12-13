// The dog's neck and gaze. His gaze (`me.gaze`: { heading, pitch }, in the
// world) is his own; the drawing shows it, and never decides it.
//
// THE INVARIANT: once he is out the door, he looks at his owner, always (to
// within the one cheat, AWAY). His body turns to keep his owner within his
// neck's reach (REACH_SAFE), and if it ever could not, the scene stops
// rather than show him looking away.

import { DT } from "../../world/clock.mjs";
import { wrap } from "../../world/ground.mjs";
import { bearing } from "../../crew/tripod.mjs";
import { aim } from "../../look/aim.mjs";
import { turnToward } from "../../look/turn_toward.mjs";
import { outsideCone, crossesAway } from "../../look/away_cheat.mjs";

// How far his head turns from his body (radians, across), how far up or
// down, how quickly it turns, and where it pivots in his own frame
// ([forward, up] metres), standing and lying.
export const NECK = { turn: 2.0, pitch: [-0.6, 1.0], rate: 6, pivot: { stand: [0.27, 0.52], lying: [0.22, 0.27] } };
// How far round his owner may get before his body turns to keep him in reach.
export const REACH_SAFE = NECK.turn - 0.2;
// Where he looks when he watches his owner: his face (metres up).
const OWNER_FACE = 1.75;
// The cheat: he never looks within AWAY (a fifth of a right angle) of
// straight away from the camera (look/away_cheat.mjs).
export const AWAY = 0.2 * (Math.PI / 2);

// Where his neck pivots, in the world, as he stands or lies (`pose.down`).
export function neckPivot(me) {
  const k = me.pose.down ?? 0, [sf, su] = NECK.pivot.stand, [lf, lu] = NECK.pivot.lying;
  const f = sf + (lf - sf) * k, u = su + (lu - su) * k;
  return [me.x + Math.sin(me.heading) * f, u, me.z + Math.cos(me.heading) * f];
}
// The way from his neck to a point: { heading, pitch }.
export const aimAt = (me, p) => aim(neckPivot(me), p);
// Straight away from the camera, from his neck.
export const awayFromCamera = (me) => { const n = neckPivot(me); return bearing([n[0], n[2]]); };
// Where he looks to see a point: straight at it, or the cheat's edge.
export const gazeAt = (me, p) => outsideCone(aimAt(me, p), awayFromCamera(me), AWAY);
// His owner's face, where he looks.
export const ownerFace = (view) => { const o = view.world.actors.husband; return [o.x, OWNER_FACE, o.z]; };

// He turns his gaze toward `to` ({ heading, pitch }), as quickly as his neck
// turns; except that across the middle of the cheat he snaps, at once.
export function gazeToward(me, to) {
  const g = me.gaze ?? { heading: me.heading, pitch: 0 }, next = turnToward(g, to, NECK.rate * DT);
  me.gaze = crossesAway(g.heading, to.heading, awayFromCamera(me)) ? { heading: to.heading, pitch: next.pitch } : next;
}
// His gaze on his owner's face; and the invariant, asserted. Returns the face.
export function gazesAtOwner(me, view) {
  const face = ownerFace(view);
  gazeToward(me, gazeAt(me, face));
  const turn = Math.abs(wrap(me.gaze.heading - me.heading));
  if (turn > NECK.turn || me.gaze.pitch < NECK.pitch[0] || me.gaze.pitch > NECK.pitch[1]) {
    throw new Error(`[dog] at ${view.t.toFixed(2)} s he would look away from his owner: his head turned ${turn.toFixed(2)} rad, pitched ${me.gaze.pitch.toFixed(2)}`);
  }
  return face;
}
