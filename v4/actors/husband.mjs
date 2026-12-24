// The husband: his body (gait and pose limits) and what he knows how to do.
// The call sheet (scenes/truck_arrival.mjs) says what to do and when; this says
// how his body does it, frame by frame. He reads the world as it is and
// chooses, every frame. How he drives in is the truck's
// (props/truck_turn.mjs); his routine for the tree is planned
// (husband/tree_routine.mjs) and he plays it, phase by phase.
//
//   name                          "husband"
//   HEIGHT                        his height, metres (husband/size.mjs)
//   gait, poseRates               his body's limits (see v4/README.md, Actors; husband/limits.mjs,
//                                 with the director's `quick`)
//   start([x, z, heading]) -> me  in the driver's seat (`riding`), his body
//                                 the lifting one (husband/lifting_body.mjs PHYSIQUE)
//   tasks                         below
//   standing(me, view)            sitting in the cab, or standing as he is
//
// His state, `me`: { x, z, heading, speed, yaw, odometer, riding, physique,
// pose }. His tasks write nothing on `me` but his glances (glances.mjs);
// the sim moves him, and clears `riding` when a decision says `dismount`.
// His pose numbers, which draw/figures.mjs gives his robot rig
// (world/robot_rig.mjs):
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
//   bringing the tree in (scene entering-house; husband/bring_in/routine.mjs), phase by phase:
//     "drags it in", "sets it by the stand", "goes to the bow", "pulls the bow",
//     "looks over the job"
//   decorating (scene decorating; husband/decorate/routine.mjs): "decorates", its `marks` the box,
//     the balls, where each goes and where he may stand
//   "turns toward"      `to` (a spot's name): straightens up and turns on his feet to face it
//                       ("he turns to go" as he starts)
//   "opens the oven"    scene the-oven (husband/opens_oven.mjs): `marks` (its opening's); the door
//                       yanked open, peering in over it till the steam is in his face (`steam`, the
//                       world's) a startled beat, then the recoil, a lunge twisting away toward the
//                       camera; his hands on his knees, his eyes on the ground, catching his breath,
//                       then slowly up straight, his eyes ahead; only then, once he sees `offered`
//                       (her holding out the mitts), he takes them and puts them on (husband/
//                       mitts_on.mjs); his eyes on `eyes` (an actor's name: her); then, if `wide`,
//                       back to the oven, and he opens it wide (opens_oven.mjs opensWide); then, if
//                       `turkey` ([x, z] on the counter), he takes it out and sets it there
//                       (husband/pulls_turkey.mjs)
//   "hurries to"        along `way` ([x, z] points) to its last, upright, his hands swinging, at
//                       his direction's quickness, slowing for each corner (pace/corners.mjs);
//                       there, he stops, facing as he came
//   A routine direction's `quick` plays it that many times as quick;
//   its `looking` ("tree": his eyes on it) and `glances` ({ dog, sidewalk, road, tree }: the
//   share of the way through it he looks) are the director's: his body
//   faces the way he goes, his head turns (glances.mjs), never to the camera.

import { followPath } from "../pace/follow_path.mjs";
import { cornering } from "../pace/corners.mjs";
import { turnedTo } from "../pace/turning.mjs";
import { steer } from "../props/truck_turn.mjs";
import { looks, eyesOn } from "./husband/glances.mjs";
import { routineFor, plays } from "./husband/plays.mjs";
import { limitsAt, quickness } from "./husband/limits.mjs";
import { PHYSIQUE, STANDING_HIP } from "./husband/lifting_body.mjs";
import { bringInTasks } from "./husband/bring_in/plays.mjs";
import { decorates } from "./husband/decorate/plays.mjs";
import { opening, recoil, opensWide, steamAt, STARTLE, JERK } from "./husband/opens_oven.mjs";
import { takesMitts } from "./husband/mitts_on.mjs";
import { pullsTurkey } from "./husband/pulls_turkey.mjs";
import { DT } from "../world/clock.mjs";
import { SPOTS } from "../world/places.mjs";
import { headingTo } from "../world/ground.mjs";
import { armsOf } from "../world/robot_rig.mjs";
import { robotPose } from "../world/robot_pose.mjs";
import { hungFrom } from "../props/ornament.mjs";
import { SCALE } from "./husband/size.mjs";

export const name = "husband";
export { HEIGHT } from "./husband/size.mjs";
export { gait, poseRates } from "./husband/limits.mjs";
// Standing straight, his head straight on his shoulders, his hands hanging.
const UPRIGHT = { hip: STANDING_HIP, lean: 0, twist: 0, droop: 0, headTurn: 0, headTilt: 0, hands: 0 };
// `at`: [x, z, heading]. He starts in the cab; the sim keeps him in his
// seat while he rides (props/truck.mjs carryRider).
export function start(at) {
  return { x: at[0], z: at[1], heading: at[2], speed: 0, yaw: 0, odometer: 0, riding: true, physique: PHYSIQUE, pose: { ...UPRIGHT } };
}

// Hurrying along a way, he leans into each corner this many seconds before it (pace/follow_path.mjs):
// little, so he comes square through a doorway.
const LEAD = 0.15;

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
  // Scene entering-house: bringing the tree in, played from its own routine (husband/bring_in/).
  ...bringInTasks,
  // Scene decorating: ornament after ornament from the box to the tree (husband/decorate/).
  decorates,
  // Scene the-oven: in, the door open wide, a peer in, and the steam in his face. The opening is planned
  // once for its marks; he holds its last frame, peering, till the steam is at his face, then recoils
  // from however he stands then.
  "opens the oven"(me, view, s, mem) {
    const w = view.world;
    if (!mem.plan) { mem.plan = openingOf(s.marks); mem.t = 0; } else mem.t += DT;
    const peering = mem.plan.frames[mem.plan.frames.length - 1];
    if (!mem.recoiling && mem.hit === undefined && mem.t > mem.plan.seconds && steamAt(peering.head, w.steam ?? [])) mem.hit = mem.t;
    if (!mem.recoiling && mem.hit !== undefined && mem.t >= mem.hit + STARTLE) {
      mem.recoiling = true; mem.t = 0; mem.plan = recoil(peering, s.marks);
    }
    // His breath caught and the mitts held out to him, he takes them and puts them on.
    if (mem.recoiling && !mem.taking && mem.t > mem.plan.seconds && view.saw.includes(s.offered)) {
      const a = w.actors[s.eyes], last = mem.plan.frames[mem.plan.frames.length - 1];
      mem.taking = true; mem.t = 0; mem.plan = takesMitts(last, w.mitts, [a.x, a.z], [a.x, 1.6, a.z]);
    }
    // His mitts on, if told (`wide`), back to the oven to open it wide (opens_oven.mjs opensWide).
    if (mem.taking && !mem.widening && mem.t > mem.plan.seconds + 1e-9) {
      if (!s.wide) return { done: true };
      const last = mem.plan.frames[mem.plan.frames.length - 1];
      mem.widening = true; mem.t = 0; mem.onHands = mem.plan.onHands; mem.plan = opensWide(last, s.marks, w.mitts, mem.onHands);
    }
    // The oven wide open, if told (`turkey`: where on the counter it goes), he takes the turkey out.
    if (mem.widening && !mem.pulling && mem.t > mem.plan.seconds + 1e-9) {
      if (!s.turkey) return { done: true };
      const last = mem.plan.frames[mem.plan.frames.length - 1];
      mem.pulling = true; mem.t = 0; mem.plan = pullsTurkey(last, s.marks, w.mitts, mem.onHands, s.turkey);
    }
    if (mem.pulling && mem.t > mem.plan.seconds + 1e-9) return { done: true };
    // (Past its end, he holds its last frame, waiting.)
    const P = mem.plan, u = Math.min(mem.t, P.seconds);
    const p = P.at(u), f = p.frame, head = eyesOn(me, view, f.eyes);
    // (Startled, his head jerks away from the steam quicker than it ever turns at leisure.)
    const startled = mem.recoiling && !mem.taking && mem.t < JERK ? { poseRates: STARTLED } : {};
    return { placed: { body: p.body, pose: p.pose }, pose: { headTurn: head.headTurn ?? 0, headTilt: head.headTilt ?? p.pose.headTilt }, ...startled, ...(f.door === null ? {} : { oven: { door: f.door } }), ...(f.mitts ? { mitts: f.mitts } : {}), ...(f.turkey ? { turkey: f.turkey } : {}), events: mem.t <= mem.plan.seconds + 1e-9 ? f.events : [] };
  },
  // Called away, he goes: along the way the director marked, upright, his arms swinging.
  "hurries to"(me, view, s, mem, L) {
    const out = followPath(me, s.way, mem, L.walk, L.gait, LEAD), top = cornering(me, s.way, mem.leg, L.walk, L.gait.decel);
    return { walk: { ...out, speed: Math.min(out.speed, top) }, pose: { ...UPRIGHT, feet: null }, done: out.done, keep: true };
  },
  // Called away: he straightens, and turns on his feet to face `to` (a spot's name), at his own pace;
  // a ball in his hand, called away mid-ornament, stays in it.
  "turns toward"(me, view, s, mem) {
    const started = mem.started ? [] : ((mem.started = true), [{ name: "he turns to go" }]);
    const [x, z] = SPOTS[s.to], heading = headingTo([me.x, me.z], [x, z]), balls = view.world.ornaments ?? [];
    const held = balls.some((o) => o.held) ? { ornaments: balls.map((o) => (o.held ? { ...o, at: hungFrom(armsOf(me, robotPose("husband", me, SCALE), SCALE)[1].hand) } : o)) } : {};
    return { walk: { speed: 0, heading }, pose: { ...UPRIGHT, feet: null, headTurn: 0, headTilt: 0 }, ...held, events: started, done: turnedTo(me, heading, 0.03, 0.05) && Math.abs(me.pose.lean) < 0.01 };
  },
};

// Startled (the steam in his face), how fast his head may turn and tip, radians a second.
const STARTLED = { headTurn: 15, headTilt: 10 };

// His opening of the oven, planned once for its marks.
const OPENINGS = new Map();
export function openingOf(marks) {
  if (!OPENINGS.has(marks)) OPENINGS.set(marks, opening(marks));
  return OPENINGS.get(marks);
}

// His eyes on the tree, but for a glance (`why` starts one).
function watching(me, view, why) {
  const glance = looks(me, view, why);
  // (No tree where he is, the kitchen: his head stays as it is.)
  return Object.keys(glance).length ? glance : view.world.tree ? eyesOn(me, view, "tree") : {};
}
// Every task goes at its direction's quickness: it is given his limits
// there (`L`), and they hold for his bending and turning (poseRates) and
// for his gait where the task names none.
for (const [step, task] of Object.entries(tasks)) {
  tasks[step] = (me, view, s, mem) => {
    const L = limitsAt(quickness(s));
    const out = task(me, view, s, mem, L);
    return { gait: L.gait, ...out, poseRates: { ...L.poseRates, ...out.poseRates } };
  };
}

// With nothing to do: in the cab, he sits; on foot, he stands as he is,
// his eyes on the tree, if there is one (but for a glance).
export function standing(me, view) {
  if (me.riding) return { drive: { speed: 0, curvature: 0 } };
  return { walk: { speed: 0, heading: me.heading }, pose: watching(me, view) };
}
