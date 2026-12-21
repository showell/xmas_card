// The husband: his body (gait and pose limits) and what he knows how to do.
// The call sheet (scenes/arrival.mjs) says what to do and when; this says
// how his body does it, frame by frame. He reads the world as it is and
// chooses, every frame. How he drives in is the truck's
// (props/truck_turn.mjs); his routine for the tree is planned
// (husband/tree_routine.mjs) and he plays it, phase by phase.
//
//   name                          "husband"
//   HEIGHT                        his height, metres (husband/size.mjs)
//   gait, poseRates               his body's limits (see v4/README.md, Actors)
//   quickness(direction)          how many times his usual quickness he does it at
//   start([x, z, heading]) -> me  in the driver's seat (`riding`), his body
//                                 the lifting one (husband/lifting_body.mjs PHYSIQUE)
//   tasks                         below
//   standing(me, view)            sitting in the cab, or standing as he is
//
// His state, `me`: { x, z, heading, speed, yaw, odometer, riding, physique,
// pose }. His tasks write nothing on `me` but his glances (glances.mjs);
// the sim moves him, and clears `riding` when a decision says `dismount`.
// His pose numbers, which draw/figures.mjs gives his robot rig
// (draw/robot/rig.mjs):
//
//   hip        his hips' height, art units (100 to the metre, before his scale)
//   lean       his upper body bent forward at the hip, radians
//   droop      his antenna drooping, 0 up .. 1 down
//   headTurn, headTilt   his head on his shoulders, radians
//   hands      1 his hands held where h0 and h1 say; 0 hanging, swinging as he walks
//   h0x h0y h0s  his left hand: forward, up (negative is up), side (positive
//              to his right), art units in his own frame
//   h1x h1y h1s  his right hand, the same
//   feet       his feet where his routine plans them, else his walk's
//
// What he knows how to do:
//   drive               in and park; the engine cuts ("the truck stops")
//   "opens the cab door"  at once, and gets down (`dismount`)
//   "gets out"          out of the cab door to where his routine for the
//                       tree starts, and turns to face its way
//   his routine for the tree, phase by phase (tree_routine.mjs PHASES):
//     "walks to the tailgate"  down the truck's side and round its rear
//                       corner, into the reach
//     "pulls it off the bed"   pulls it, backs up with it, lets go, and
//                       watches it tip and come to lean on the back of the truck
//     "takes the butt"  steps in, takes it by the butt, lifts it off the bed
//                       and backs up with it
//     "drags it"        `toward` ([x, z], where its middle would come to
//                       lie), round the truck's rear, the tree trailing,
//                       till `till(tree)` holds; as he starts, the tree is
//                       off the truck, for all to see
//     "drops it"        lets go there, and the butt drops ("the tree goes down")
//     "takes a break"   straightens up, his arms hanging
//   A routine direction's `quick` plays it that many times as quick;
//   its `looking` ("tree": his eyes on it) and `glances` ({ dog, sidewalk, road, tree }: the
//   share of the way through it he looks) are the director's: his body
//   faces the way he goes, his head turns (glances.mjs), never to the camera.

import { followPath } from "../pace/follow_path.mjs";
import { turnedTo } from "../pace/turning.mjs";
import { steer } from "../props/truck_turn.mjs";
import { looks, eyesOn } from "./husband/glances.mjs";
import { routine } from "./husband/tree_routine.mjs";
import { DT } from "../world/clock.mjs";
import { PHYSIQUE, STANDING_HIP } from "./husband/lifting_body.mjs";

export const name = "husband";
export { HEIGHT } from "./husband/size.mjs";
// On foot: m/s/s, and radians a second (and a second squared) for turning.
export const gait = { accel: 1.6, decel: 2.2, yawRate: 2.4, yawAccel: 8 };
// His top walking speed, m/s.
const WALK_SPEED = 1.5;
// How fast each pose number may change, a second (units as above).
export const poseRates = { hip: 25, lean: 0.7, twist: 0.8, headTurn: 3, headTilt: 2, droop: 1.5, hands: 99 };
// Standing straight, his head straight on his shoulders, his hands hanging.
const UPRIGHT = { hip: STANDING_HIP, lean: 0, twist: 0, droop: 0, headTurn: 0, headTilt: 0, hands: 0 };
// The director's artistic liberty: a direction may say he goes at `quick`
// times his usual quickness. At q times, his speeds go up q times and his
// accelerations q squared, so each move keeps its shape and takes 1/q of
// the time. (His routine for the tree goes at its plans' pace.)
export const quickness = (direction) => direction?.quick ?? 1;
const scaled = (limits, q) => Object.fromEntries(Object.entries(limits).map(([k, v]) => [k, v * (/accel|decel/i.test(k) ? q * q : q)]));
// His limits at q times his usual quickness.
const LIMITS = new Map();
function limitsAt(q) {
  if (!LIMITS.has(q)) LIMITS.set(q, { walk: WALK_SPEED * q, gait: scaled(gait, q), poseRates: scaled(poseRates, q) });
  return LIMITS.get(q);
}

// `at`: [x, z, heading]. He starts in the cab; the sim keeps him in his
// seat while he rides (props/truck.mjs carryRider).
export function start(at) {
  return { x: at[0], z: at[1], heading: at[2], speed: 0, yaw: 0, odometer: 0, riding: true, physique: PHYSIQUE, pose: { ...UPRIGHT } };
}

export const tasks = {
  // He drives in and parks; the engine cuts, and it's heard in the house.
  drive(me, view, s, mem) {
    const out = steer(view.world.truck, mem);
    return { drive: { speed: out.speed, curvature: out.curvature }, done: out.parked, keep: true,
      sounds: out.parked ? [{ name: "the truck stops", at: [me.x, me.z], loud: true }] : [] };
  },
  // Engine off, he opens his door at once and gets out (`dismount`):
  // the clunk is heard indoors.
  "opens the cab door"(me) {
    return { drive: { speed: 0, curvature: 0 }, dismount: true, sounds: [{ name: "the truck door", at: [me.x, me.z], loud: true }], done: true, keep: true };
  },
  // Out of the cab, he steps out to where his routine for the tree starts
  // and turns to face its way.
  "gets out"(me, view, s, mem, L) {
    const start = routineFor(view).at(0).body;
    mem.points = mem.points ?? [[start.x, start.z]];
    const out = mem.there ? { done: true } : followPath(me, mem.points, mem, L.walk, L.gait);
    if (!out.done) return { walk: out, pose: UPRIGHT };
    mem.there = true;
    return { walk: { speed: 0, heading: start.heading }, pose: UPRIGHT, done: turnedTo(me, start.heading, 0.01, 0.05) };
  },
  "walks to the tailgate": plays("walks to the tailgate", "steps into the reach"),
  "pulls it off the bed": plays("pulls", "watches it settle"),
  "takes the butt": plays("takes the butt", "lifts it off the bed"),
  "drags it": plays("drags it", "drags it", { first: "the tree is off the truck" }),
  "drops it": plays("drops it", "drops it", { first: "the tree goes down" }),
  "takes a break": plays("takes a break", "takes a break"),
};

// His routine for the tree (husband/tree_routine.mjs), made from where the
// truck stands and where his call sheet has him drag it (its "drags it"
// direction's `toward` and `till`): the same for every phase.
const ROUTINES = new Map();
function routineFor(view) {
  const t = view.world.truck, d = view.scene.cast[name].steps.find((s) => s.do === "drags it"), key = JSON.stringify([t.x, t.z, t.heading, d.toward, String(d.till)]);
  if (!ROUTINES.has(key)) ROUTINES.set(key, routine(t, d.toward, d.till));
  return ROUTINES.get(key);
}
// A task playing his routine's phases `first` through `last`, from the
// frame he starts it, at the direction's quickness (but while the tree tips
// on its own, let go: that goes at its physics' pace): his body, pose and the tree as the routine has them,
// his head his own (the direction's `glances`, and `looking`: what his
// eyes are on between them); `first`, an event the moment it starts.
function plays(first, last, { first: event } = {}) {
  return (me, view, s, mem) => {
    const r = routineFor(view), from = r.phases[first][0], end = r.phases[last][1];
    const t = (mem.t = mem.t ?? from);
    if (t >= end - 1e-9) return { done: true };
    const q = t >= r.falls[0] && t < r.falls[1] ? 1 : quickness(s);
    mem.t = t + DT * q;
    const f = r.at(t), share = (t - from) / (end - from);
    let why = null;
    for (const [w, at] of Object.entries(s.glances ?? {})) if (share >= at && !mem[w]) { mem[w] = true; why = w; }
    const head = s.looking && !why && !(me.glance && view.t < me.glance.until && me.glance.at !== s.looking) ? eyesOn(me, view, s.looking) : looks(me, view, why, false);
    return { placed: { body: { ...f.body, speed: f.body.speed * q }, pose: f.pose }, tree: f.tree, sounds: f.sounds, pose: { headTurn: head.headTurn ?? 0, headTilt: head.headTilt ?? f.pose.headTilt },
      events: event && !mem.started ? ((mem.started = true), [{ name: event }]) : [] };
  };
}
// His eyes on the tree, but for a glance (`why` starts one).
function watching(me, view, why) {
  const glance = looks(me, view, why);
  return Object.keys(glance).length ? glance : eyesOn(me, view, "tree");
}
// Every task goes at its direction's quickness: it is given his limits
// there (`L`), and they hold for his bending and turning (poseRates) and
// for his gait where the task names none.
for (const [step, task] of Object.entries(tasks)) {
  tasks[step] = (me, view, s, mem) => {
    const L = limitsAt(quickness(s));
    return { gait: L.gait, ...task(me, view, s, mem, L), poseRates: L.poseRates };
  };
}

// With nothing to do: in the cab, he sits; on foot, he stands as he is,
// his eyes on the tree (but for a glance).
export function standing(me, view) {
  if (me.riding) return { drive: { speed: 0, curvature: 0 } };
  return { walk: { speed: 0, heading: me.heading }, pose: watching(me, view) };
}
