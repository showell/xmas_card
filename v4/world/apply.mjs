// The sim's step 5 for one actor: his decision `d` applied to his body and
// to the world (the truck he drives, the door he pushes, the tree his plan
// moves, or lets spring open: `springs`), and his sounds and events made,
// for the next frame.
//
//   apply(world, me, d, cast)
//
// A body moves by its walk (body.mjs); a body that moves by its limbs (a
// dog stepping round) moves by them (`movesLimbs`); a body played from its
// plan goes where the plan puts it (`placed`; `played` on him), and a tree
// a plan moves where it has it (`tree`, `placed` on it). A hand on the
// door pushes it. The truck is solid (truck.CLEAR): getting out of its cab,
// the one time a body is inside it, he only moves out, and one that moves
// further in stops the scene.

import { stepFlight } from "./flight.mjs";
import { easeNumbers } from "./ease.mjs";
import { stepWalker } from "./body.mjs";
import { clearance } from "./obstacles.mjs";
import * as truck from "../props/truck.mjs";
import { springs } from "../props/tree_springs.mjs";

export function apply(world, me, d, cast) {
  if (d.drive) truck.step(world.truck, d.drive);
  // A body played from its plan (husband/tree_routine.mjs) goes where the
  // plan puts it, pose and all but his head, which turns as he chooses.
  me.played = !!d.placed;
  if (d.placed) { Object.assign(me, d.placed.body); me.pose = { ...d.placed.pose, headTurn: me.pose.headTurn ?? 0, headTilt: me.pose.headTilt ?? 0 }; }
  else if (me.riding) { /* placed with the truck in step 6 */ }
  // In the air a body flies on, but can still twist (a cat does).
  else if (me.flight) { stepFlight(me); stepWalker(me, { speed: 0, heading: d.walk?.heading ?? me.heading }, d.gait ?? cast.gait); }
  else {
    // The truck is solid (world/solids.mjs checks every body each frame);
    // getting out of its cab, the one time a body is inside it, he only
    // moves out. One that moves further in is a bug in its choice, and the
    // scene stops there.
    const solid = world.truck ? { box: truck.footprint(world.truck), clear: truck.CLEAR } : null, was = solid ? clearance([me.x, me.z], solid) : 0;
    stepWalker(me, d.walk ?? { speed: 0, heading: me.heading }, d.gait ?? cast.gait);
    const now = solid ? clearance([me.x, me.z], solid) : 0;
    if (solid && me.gettingOut && now < 0 && now < was - 1e-9) throw new Error(`[sim] ${cast.name} moves further into the truck getting out of it, at ${world.t} s (${me.x.toFixed(2)}, ${me.z.toFixed(2)})`);
  }
  // A leap starts now: the body leaves the ground in the next frame.
  if (d.leap) { me.flight = { ...d.leap }; me.speed = 0; me.yaw = 0; }
  // A decision may bring its own limits (`gait`, `poseRates`), quicker or slower than his usual.
  if (d.pose) easeNumbers(me.pose, d.pose, d.poseRates ?? cast.poseRates);
  // A body that moves by its limbs (a dog stepping round) moves now too.
  if (cast.movesLimbs) cast.movesLimbs(me, world.t);
  for (const k of ["look", "posture"]) if (d[k] !== undefined) me[k] = d[k];
  if (d.door) world.door.push = d.door;
  // A tree moved by a plan is where the plan has it (`placed`: its own physics wait).
  if (d.tree) world.tree = { ...d.tree, placed: true };
  // The bow pulled, the tree springs open, a free object again (props/tree_springs.mjs).
  if (d.springs) world.tree = { ...springs(world.tree), placed: false, resting: true };
  if (d.dismount) { me.riding = false; me.gettingOut = true; }
  for (const s of d.sounds ?? []) world.sounds.push(s);
  for (const e of d.events ?? []) world.events.push(e);
}
