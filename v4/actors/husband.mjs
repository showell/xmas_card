// The husband: his body (gait and pose limits) and what he knows how to do.
// The call sheet (scenes/arrival.mjs) says what to do and when; this says
// how his body does it, frame by frame. He reads the world as it is (where
// the tree is, where his hands are) and chooses, every frame. How he drives
// in is the truck's (props/truck_turn.mjs); the tree's state and the rules
// for carrying it are the tree's (props/tree.mjs, props/tree_carry.mjs).
//
//   name                          "husband"
//   HEIGHT                        his height, metres (husband/size.mjs)
//   gait, poseRates               his body's limits (see v4/README.md, Actors)
//   start([x, z, heading]) -> me  in the driver's seat (`riding`)
//   tasks                         drive, "opens the cab door", "turns to", walk,
//                                 and the tree's (below)
//   UNLOADS_THE_TREE              his routine for the tree's first six (directions)
//   BRISK, quickness(direction)   how much quicker than his usual he does them
//   holdsTree(me, tree)           his cast's hook: his hands on the tree he
//                                 holds, written by the sim each frame
//                                 (husband/hands.mjs)
//   standing(me, view)            catching his breath
//
// His state, `me`: { x, z, heading, speed, yaw, odometer, riding, pose }.
// His tasks write nothing on `me` themselves; the sim moves him, and
// clears `riding` when a decision says `dismount`. His pose numbers, which
// draw/figures.mjs gives his robot rig (draw/robot/rig.mjs):
//
//   hip        his hips' height, art units (100 to the metre, before his scale)
//   lean       his upper body bent forward at the hip, radians
//   droop      his antenna drooping, 0 up .. 1 down
//   hands      1 his hands held where h0 and h1 say; 0 hanging, swinging as he walks
//   h0x h0y h0s  his left hand: forward, up (negative is up), side (positive
//              to his right), art units in his own frame
//   h1x h1y h1s  his right hand, the same
//   h0w h1w    how far each arm wraps out and over what its hand holds, 0 to 1
//
// The tree. He has taken trees off this truck before, and every move is the
// efficient one. He never moves the tree himself: a decision's `grip` and
// `release` are applied by the sim, the tree is placed from his grip
// (props/tree_carry.mjs carryTree), and then his hands on it. Steps 1 to 6
// (UNLOADS_THE_TREE) go BRISK times as quick as the rest of him. His
// footwork is sure: he walks round in curves and lands square, and twists
// and leans rather than shuffle his feet. In order:
//   1. "steps up to the tailgate": down the truck's side (from `from` via
//      `via`, if given), eyes on the tree, and round its corner in one curve
//      to just behind the bed's end by its tip, so it is on his right (he
//      is right-handed), his feet landing square along it as he bends in.
//   2. "takes hold of the tree": bending in, turned toward it, he reaches
//      and grabs its tip with his strong hand where it lies.
//   3. "nudges its tip over": toward his strong side, so it swings round on
//      its butt in the bed; he lets go.
//   4. "yanks it out": he leans in and takes it in both hands further up;
//      in one move he leans back, steps straight back and yanks; he lets go
//      as it is going just fast enough to slide on in its mesh till its
//      centre of gravity is just inside the bed's end.
//   5. "lifts it out": where the yank leaves him, he leans in once more
//      (settling onto his spot, squaring up to it) and hooks his strong arm
//      over it, the hand under its far side, his other hand on its near side;
//      then, in one fluid move, lifts it clear of the bed's floor as he
//      backs out with it, till it is clear of the truck (the event "the
//      tree is off the truck").
//   6. "tucks it under his arm": out to his side, his other hand letting go,
//      then back under his strong arm (his arm outside it, the forearm
//      under it), where it hides only his torso.
//   7. "carries it": to `to`, slower and turning slower (CARRYING); given
//      `facing`, on one curve into his mark, facing that way.
//   8. "sets it down": bending, he lowers it, tipped as it will lie, till
//      it touches the ground, and lets go, his eyes on it but for one
//      glance back down the road.
// A direction's `quick` makes him that many times as quick (quickness).
// Along the way he glances at the dog and down the road
// (husband/glances.mjs), never at the camera.

import { followPath, pathLeft } from "../pace/follow_path.mjs";
import { turnedTo } from "../pace/turning.mjs";
import { easedMove, arrived } from "../pace/eased_move.mjs";
import { walkBetween, spotsBetween, SPOTS } from "../world/places.mjs";
import { findWay, clearWay, clearance } from "../world/ways.mjs";
import { middle, footprint, spots as truckSpots, CLEAR as TRUCK_CLEAR } from "../props/truck.mjs";
import { HALF_WIDTH as TRUCK_HALF_WIDTH, WHEEL_AHEAD } from "../props/truck_art.mjs";
import { truckHulls, treeHull } from "../draw/hulls.mjs";
import { moved, CONTACT } from "../world/boxes.mjs";
import { bodyAt, clearOf, backOff, walkingHalfWidth, walkingLegsAhead } from "./husband/clearance.mjs";
import { planHoist } from "./husband/hoist_plan.mjs";
import { planDrag } from "./husband/drag_plan.mjs";
import { play } from "../world/milestones.mjs";
import { rig } from "../draw/robot/rig.mjs";
import { robotPose } from "../draw/figures.mjs";
import { leanToReach, inFrame as inHisFrame, armOf, shoulderAt, handAt, COMFORT } from "../world/robot_reach.mjs";
import { steer } from "../props/truck_turn.mjs";
import { LENGTH, TREE_HALF, CG_FROM_BASE, WIDEST, radiusOf, restOn, pointAt } from "../props/tree.mjs";
import { gripWhereItIs, cgInside, EDGE_MARGIN, offTruck, tailgateSpot, besideMiddle, CG_AHEAD, slidesOn, slidBy, SLIDE_DECEL } from "../props/tree_carry.mjs";
import { DT } from "../world/clock.mjs";
import { brakingSpeed } from "../pace/braking.mjs";
import { dist, dirOf, headingTo, wrap } from "../world/ground.mjs";
import { SIZE as TRUCK } from "../props/truck.mjs";
import { SIZE } from "../world/robot_body.mjs";
import { SCALE } from "./husband/size.mjs";
import { holdsTree as handsHold, handsOn, hanging, STRONG, UNDER_ARM, TIP_GRIP, PULLING, LIFTING, SETTING, UNDER_ARM_HANDS, SQUASH } from "./husband/hands.mjs";
import { looks, eyesOn } from "./husband/glances.mjs";

export const name = "husband";
// His body, for his reach (world/robot_reach.mjs): his scale, right-handed.
const BODY = { k: SCALE, strong: STRONG };

// How he unloads the tree from the truck's bed, his routine as a call
// sheet's directions, from wherever he stands behind the truck.
export const UNLOADS_THE_TREE = [
  { do: "steps up to the tailgate" },
  { do: "unloads it as planned" },
  { do: "lifts it out" },
  { do: "tucks it under his arm" },
];
export { HEIGHT } from "./husband/size.mjs";
// His hands on the tree he holds (husband/hands.mjs), but for a hand bracing him: it stays where it is.
// A grip `posed` is his task's to pose: it places his hands itself (the drag).
export const holdsTree = (me, tree) => {
  if (tree.grip.posed) return {};
  const h = handsHold(me, tree);
  if ((me.pose.brace ?? 0) > 0) for (const k of Object.keys(h)) if (k.startsWith(STRONG > 0 ? "h0" : "h1")) delete h[k];
  return h;
};
// On foot: m/s/s, and radians a second (and a second squared) for turning.
export const gait = { accel: 1.6, decel: 2.2, yawRate: 2.4, yawAccel: 8 };
// He is quick, and strong: brisk on foot, and not much slower with the tree.
// His gait while he has hold of the tree.
const CARRYING = { accel: 1.3, decel: 1.8, yawRate: 1.4, yawAccel: 5 };
// His top speeds, m/s: walking, carrying the tree, backing with it.
const WALK_SPEED = 1.5, CARRY_SPEED = 1.0, BACKING_SPEED = 0.5;
// How fast each pose number may change, a second (units as above).
export const poseRates = { hip: 25, lean: 0.7, twist: 0.8, headTurn: 3, headTilt: 2, h0x: 999, h0y: 999, h0s: 999, h0w: 99, h1x: 999, h1y: 999, h1s: 999, h1w: 99, h0free: 99, h1free: 99, h0ex: 99, h0ey: 99, h0es: 99, h1ex: 99, h1ey: 99, h1es: 99, droop: 1.5, hands: 99, brace: 3 };
// Played from a plan, his pose is the plan's at once: the plan keeps to his limits.
const POSED = Object.fromEntries(Object.keys(poseRates).map((k) => [k, 1e6]));
// His hands are moved by his tasks, together, along one line at a time
// (movesHands): their pose numbers follow at once.

// His head straight on his shoulders (a glance turns it: husband/glances.mjs).
const HEAD_FORWARD = { headTurn: 0, headTilt: 0 };
// Standing straight.
const UPRIGHT = { hip: 52, lean: 0, twist: 0, droop: 0, ...HEAD_FORWARD };
// Knees bent and leaning in over the tailgate, to reach into the bed.
// His shoulders turned toward the tree on his strong side.
const REACHING = { hip: 38, lean: 0.5, twist: STRONG * 0.45, droop: 0, ...HEAD_FORWARD };
// Leaning back from it, nearly upright, his knees still a little bent, his
// shoulders still turned to it: how he ends a yank.
const YANKING = { hip: 48, lean: 0.15, twist: STRONG * 0.3, droop: 0, ...HEAD_FORWARD };
// Yanking it, his hands come in no closer than this in front of him, metres.
const PULLED_IN = 0.15;
// Coming round into the tailgate spot, he starts bending in this far out, metres.
const BEND_IN = 0.5;
// How hard his hands speed up as he yanks it, at least, m/s/s (more if the
// slide needs it: it is the tree's physics, not his quickness). A bagged
// tree of about 20 kg, so a few hundred newtons on it: a strong man's sharp yank.
const YANK = 8;
// Standing with it lifted out ahead of him, his shoulders still turned to it.
const LIFTED = { hip: 52, lean: 0, twist: STRONG * 0.2, droop: 0, ...HEAD_FORWARD };
// Holding it up with his other hand while his strong arm goes over it, his
// shoulders turned well round to it.
const REGRIPPING = { ...LIFTED, twist: STRONG * 0.5 };
// He grabs the tree this far in from its tip, metres; then, for the yank,
// this far in, reaching well in over the tailgate for a long pull.
const TIP_HOLD = 0.3, DEEP_HOLD = 0.55;
// How fast his hands move round the bundle to a new hold (contact units a
// second), and how fast that may change.
const REGRIP = { top: 2.0, accel: 6.0 };
// How fast his free hands move, his units a second (about 1.2 m/s), and
// how fast that may change (about 4 m/s/s).
const FREE_HANDS = { top: 90, accel: 300 };
// At the tailgate he stands to the side of the tree's axis by his half width, the
// bundle's radius beside him (CG_AHEAD behind its centre of gravity, as
// he lifts it) and 6 cm (his shoulders turn toward it), so it is on his
// strong side and clear of him, metres.
const ASIDE = (SIZE.width / 2) * (SCALE / 100) + radiusOf(CG_FROM_BASE + CG_AHEAD) + 0.08;
// He lifts it till its axis is this high: its widest tier 5 cm clear of
// the bed's floor (no higher than it need be: he tucks it lower), metres.
const LIFT_Y = TRUCK.bedFloor + WIDEST + 0.05;
// At the tailgate, by its tip, he stands this far to the side of the tree's axis, metres.
const BY_THE_TIP = 0.3;
// Where he stands to take hold of the tree, he stands within this of the
// spot, metres: his reach to it depends on it.
const EXACT = 0.02;
// He nudges its tip over this far, metres, and draws it out at this slant
// from the truck's line, radians.
const NUDGE = 0.12, SLANT = 0.6;
// How fast he moves the tree in his hands, m/s, and how fast that may change, m/s/s.
const HANDLING = { top: 0.6, accel: 1.5 };
// The director's artistic liberty: a direction may say he goes at `quick`
// times his usual quickness, so the story moves and the approximate
// physics isn't watched too closely; he is strong and nimble. Taking the
// tree off the truck (UNLOADS_THE_TREE) he is BRISK times as quick again.
// At q times, his speeds go up q times and his accelerations q squared, so
// each move keeps its shape and takes 1/q of the time.
export const BRISK = 1.3;
// How many times his usual quickness he does a direction ({ do, quick }) at.
export const quickness = (direction) => (direction?.quick ?? 1) * (UNLOADS_THE_TREE.some((d) => d.do === direction?.do) ? BRISK : 1);
const scaled = (limits, q) => Object.fromEntries(Object.entries(limits).map(([k, v]) => [k, v * (/accel|decel/i.test(k) ? q * q : q)]));
// His limits at q times his usual quickness.
const LIMITS = new Map();
function limitsAt(q) {
  if (!LIMITS.has(q)) LIMITS.set(q, {
    walk: WALK_SPEED * q, carry: CARRY_SPEED * q, backing: BACKING_SPEED * q, setting: SETTING_RATE * q,
    gait: scaled(gait, q), carrying: scaled(CARRYING, q), hands: scaled(FREE_HANDS, q), handling: scaled(HANDLING, q), regrip: scaled(REGRIP, q),
    poseRates: scaled(poseRates, q),
  });
  return LIMITS.get(q);
}
// He sets it down a little ahead of where he carries it, in front of his
// knees, metres; lowering it, he lowers it at SETTING_RATE, m/s.
const SET_AHEAD = 0.25, SETTING_RATE = 0.45;
// Carrying it to a mark he must face a given way on, he comes in along that
// way for this last stretch, metres.
const INTO_THE_MARK = 1.0;
// Bent forward, his knees bent, the tree lowered all the way (he bends
// as he lowers it).
const LOWERED = { hip: 22, lean: 0.75, twist: 0, droop: 0, ...HEAD_FORWARD };
// Hunched over, hands on his knees, antenna half drooped: tired.
const HUNCHED = { hip: 42, lean: 0.45, twist: 0, droop: 0.5, ...HEAD_FORWARD };
const HUNCHED_HANDS = { h0x: 14, h0y: -36, h0s: -10, h0w: 0, h1x: 18, h1y: -34, h1s: 10, h1w: 0 };
// His hands empty: hanging, from where his shoulders are.
const empty = (pose) => ({ hands: 0, ...hanging(pose) });
// Has his body come to `body`'s hips, lean and twist?
const bent = (pose, body) => ["hip", "lean", "twist"].every((k) => Math.abs((pose[k] ?? 0) - body[k]) < 1e-9);
const HAND_KEYS = ["h0x", "h0y", "h0s", "h0w", "h1x", "h1y", "h1s", "h1w"];
// (h0free, h1free: set at once, with the hand already where it hangs.)
// His hands moved together from where they are to `target` (pose numbers),
// along one line, easing in and out; `mem` holds the move.
function movesHands(mem, pose, target, rate = FREE_HANDS) {
  const v = easedMove(mem, HAND_KEYS.map((k) => pose[k]), HAND_KEYS.map((k) => target[k]), rate.top, rate.accel);
  // Reaching for a hold, each elbow already goes the way it will hold
  // (husband/hands.mjs: round the bundle, out the way the hand holds it).
  const elbows = Object.fromEntries([0, 1].flatMap((i) => (target[`h${i}ex`] == null ? [[`h${i}ex`, null]] : ["ex", "ey", "es"].map((e) => [`h${i}${e}`, target[`h${i}${e}`]]))));
  return { hands: 1, h0free: 0, h1free: 0, ...elbows, ...Object.fromEntries(HAND_KEYS.map((k, i) => [k, v[i]])) };
}
// The same, reaching: out in front of him first (halfway across, as far
// forward as the further end), then in to `target`, so a hand crossing his middle passes in
// front of him, not through him.
function reachesHands(mem, pose, target, rate = FREE_HANDS) {
  // Halfway, but as far forward as the further end, less a little (never
  // further out than either end).
  mem.via = mem.via ?? Object.fromEntries(HAND_KEYS.map((k) => [k, k.endsWith("x") ? Math.max(pose[k], target[k]) - 0.15 * Math.abs(pose[k] - target[k]) : (pose[k] + target[k]) / 2]));
  mem.first = mem.first ?? {}; mem.then = mem.then ?? {};
  if (!arrived(mem.first)) return movesHands(mem.first, pose, mem.via, rate);
  return movesHands(mem.then, pose, target, rate);
}
const reached = (mem) => !!mem.then && arrived(mem.then);
// Halfway from where his hands are to `target`, lifted over a bundle of
// radius `r` (metres) under them, OVER more: a reach's way point (reachesHands
// `via`) for hands moving from one hold on it to another.
const OVER = 0.1;
function overTheBundle(pose, target, r) {
  const lift = ((r + OVER) * 100) / SCALE;
  return Object.fromEntries(HAND_KEYS.map((k) => [k, k.endsWith("y") ? Math.min(pose[k], target[k]) - lift : (pose[k] + target[k]) / 2]));
}

// His standing order: never step on the dog lying down (a dog on his feet
// keeps out of his way himself). He may pass close: his way goes round the
// dog with a little room for his feet, and more for the tree he carries;
// and it goes between the dog and the truck, never round the dog's far
// side (a fence from the dog straight away from the truck). Each frame,
// if the way to his next point (`mem.points[mem.leg]`) is blocked, he
// replaces the rest of `mem.points` with a way round (world/ways.mjs).
// Distances in metres: the dog's radius, the room he leaves walking and
// carrying, the fence's length.
const DOG = { r: 0.4, clear: 0.4, carrying: 0.8, fence: 4 };
function minding(me, view, mem) {
  const d = view.world.actors.dog;
  if (!d?.down) return;
  const clear = view.world.tree.held === name ? DOG.carrying : DOG.clear;
  const t = middle(view.world.truck), away = [d.x - t[0], d.z - t[2]], len = Math.hypot(away[0], away[1]) || 1;
  const fence = { a: [d.x, d.z], b: [d.x + (away[0] / len) * DOG.fence, d.z + (away[1] / len) * DOG.fence] };
  const obs = [{ circle: { c: [d.x, d.z], r: DOG.r }, clear }, { segment: fence, clear }], here = [me.x, me.z];
  const pts = mem.points, leg = Math.min(mem.leg ?? 0, pts.length - 1);
  if (clearWay(here, pts[leg], obs)) return;
  mem.points = [...findWay(here, pts[leg], obs), ...pts.slice(leg + 1)]; mem.leg = 0;
}

// `at`: [x, z, heading]. He starts in the cab, his hands hanging; the sim
// keeps him in his seat while he rides (props/truck.mjs carryRider).
export function start(at) {
  return { x: at[0], z: at[1], heading: at[2], speed: 0, yaw: 0, odometer: 0, riding: true, pose: { ...UPRIGHT, hands: 0, ...hanging(UPRIGHT) } };
}

export const tasks = {
  // He drives in and parks; the engine cuts, and it's heard in the house.
  drive(me, view, s, mem) {
    const out = steer(view.world.truck, mem);
    return { drive: { speed: out.speed, curvature: out.curvature }, done: out.parked, keep: true,
      sounds: out.parked ? [{ name: "the truck stops", at: [me.x, me.z], loud: true }] : [] };
  },
  // Engine off, he sits 0.8 s, then opens his door and gets out
  // (`dismount`): the clunk is heard indoors.
  "opens the cab door"(me, view, s, mem) {
    mem.since = mem.since ?? view.t;
    const done = view.t - mem.since > 0.8;
    return { drive: { speed: 0, curvature: 0 }, dismount: done, sounds: done ? [{ name: "the truck door", at: [me.x, me.z], loud: true }] : [], done, keep: true };
  },
  // He turns on the spot to face `heading` (radians).
  "turns to"(me, view, s) {
    return { walk: { speed: 0, heading: s.heading }, pose: { ...UPRIGHT, ...empty(me.pose) }, done: turnedTo(me, s.heading, 0.05, 0.1) };
  },
  // He walks `from` one spot `to` another along the lot's walks
  // (world/places.mjs walkBetween), or along `points` if given, minding the
  // dog; `looking` at something on the way ("tree"), if given.
  walk(me, view, s, mem, L) {
    mem.points = mem.points ?? (s.points ?? walkBetween(s.from, s.to));
    minding(me, view, mem);
    const out = followPath(me, mem.points, mem, L.walk, L.gait), eyes = s.looking ? eyesOn(me, view, s.looking) : { headTurn: 0, headTilt: 0 };
    return { walk: out, pose: { ...UPRIGHT, ...empty(me.pose), ...eyes }, done: out.done };
  },
  // His eyes on the tree, up to just behind the bed's end, the tree's axis
  // BY_THE_TIP on his strong side, facing along the truck. Given `from`
  // and `via` (spot names), he walks from `from` along the lot's walks to
  // `via` and on, without stopping, round in one curve (ROUND_IN) to the
  // spot, so his feet land there square to the truck: no turning on the
  // spot. He starts bending in to it as he comes the last of the way (BEND_IN).
  "steps up to the tailgate"(me, view, s, mem, L) {
    const t = view.world.truck, here = [me.x, me.z];
    if (!mem.points) {
      // He walks up to it as a man judges it: his striding legs just clear
      // of the bumper (husband/clearance.mjs walkingLegsAhead), nearly in
      // line with the tree (besideTheTip); he leans as his reach needs
      // (world/robot_reach.mjs).
      mem.spot = (s.plan === "drag" ? planDrag : planHoist)(t, view.world.tree, me).stand;
      // The spots round the truck as it stands (it parks a little askew),
      // and beside it as far out as his arms swing, and clear.
      const half = walkingHalfWidth(me), around = truckSpots([t.x, t.z], t.heading, TRUCK_HALF_WIDTH + half + TRUCK_CLEAR);
      const walk = s.from ? spotsBetween(s.from, s.via).map((n) => around[n] ?? SPOTS[n]) : [here], v = walk[walk.length - 1];
      const inbound = walk.length > 1 ? headingTo(walk[walk.length - 2], v) : me.heading;
      // Round the corner as far from it as beside it, till he comes in to the spot.
      mem.curve = roundInto(v, inbound, mem.spot, t.heading, ROUND_IN, (curve, into) => curve.every((q, i) => arcLeft(curve, i) <= into || clearance(q, { box: footprint(t), clear: half + TRUCK_CLEAR }) >= -1e-6));
      mem.points = [...walk, ...mem.curve.slice(1)];
      mem.corner = walk.length - 1;
    }
    // Along the lot's walks to the corner (minding the dog), not stopping
    // there: he slows only to what he can turn round the curve at
    // (ROUND_RADIUS), then follows it round (onCurve).
    const curveSpeed = Math.min(L.walk, L.gait.yawRate * ROUND_RADIUS), corner = mem.curve[0];
    let out;
    if (mem.there) out = { speed: 0, heading: t.heading, done: true };
    else if (!mem.rounding && (mem.leg ?? 0) <= mem.corner && dist(here, corner) > 0.2) {
      minding(me, view, mem);
      out = followPath(me, mem.points, mem, L.walk, L.gait);
      out.speed = Math.min(out.speed, Math.sqrt(curveSpeed ** 2 + 2 * L.gait.decel * Math.max(0, dist(here, corner) - Math.abs(me.speed) * DT)));
    } else {
      mem.rounding = true;
      out = onCurve(me, mem, curveSpeed, L.gait);
    }
    if (out.done) mem.there = true;
    const near = (mem.rounding && curveLeft(mem) < BEND_IN) || mem.there;
    // Bending in as his feet land, as far as his reach for the tip will
    // need (his hands still swinging: the reach itself is the plan's first
    // milestone, from where his hand is).
    let body = { ...UPRIGHT, ...empty(me.pose) };
    if (near) {
      mem.bend = mem.bend ?? bendFor(mem.spot, t.heading, view.world.tree, LENGTH - TIP_HOLD);
      body = { ...mem.bend, droop: 0, ...HEAD_FORWARD, ...empty(me.pose) };
    }
    if (!mem.there) return { walk: out, pose: { ...body, ...eyesOn(me, view, "tree") } };
    return { walk: { speed: 0, heading: t.heading }, pose: { ...body, ...eyesOn(me, view, "tree") }, done: turnedTo(me, t.heading, 0.01, 0.05) };
  },
  // The plan (husband/hoist_plan.mjs), played through its milestones
  // (world/milestones.mjs), his feet where they are: his strong hand onto the
  // tip's top, and hold; the tip NUDGE to his strong side, and let go; then
  // each pull: braced (his other hand on the bed floor's back edge), his
  // hand over the bundle, onto its top at the planned station, and hold; his
  // hand back by the planned stroke as he straightens, and let go. Each
  // milestone's target is made as it begins, from where the tree is then.
  "unloads it as planned"(me, view, s, mem, L) {
    const w = view.world, t = w.truck, edge = backEdge(t), tipStation = LENGTH - TIP_HOLD;
    mem.plan = mem.plan ?? planHoist(t, w.tree, me);
    const top = (tree, st) => { const p = pointAt(tree, st); return [p[0], p[1] + radiusOf(st), p[2]]; };
    const hand = (me2, i) => rig(me2, robotPose(name, me2, SCALE), SCALE).arms[i].hand;
    const strong = STRONG > 0 ? 1 : 0, other = 1 - strong;
    const bodyOf = (p) => ({ hip: p.hip ?? 52, lean: p.lean ?? 0, twist: p.twist ?? 0, brace: p.brace ?? 0 });
    // Where his other hand braces him, bent `body`: the edge's point nearest his other shoulder, on its palm.
    const braceAt = (body) => {
      const sh = shoulderAt(BODY, body, -STRONG), c = Math.cos(me.heading), sn = Math.sin(me.heading);
      const S = [me.x + sh[0] * sn + sh[2] * c, sh[1], me.z + sh[0] * c - sh[2] * sn], [a, b] = edge, d = b.map((v, i) => v - a[i]);
      const k = Math.max(0, Math.min(1, d.reduce((acc, v, i) => acc + v * (S[i] - a[i]), 0) / d.reduce((acc, v) => acc + v * v, 0)));
      return a.map((v, i) => v + d[i] * k + (i === 1 ? (PALM * SCALE) / 100 : 0));
    };
    if (!mem.milestones) {
      const ms = [
        { name: "his hand to the tip", make: (ww, m) => ({ body: bodyOf(bendFor([m.x, m.z], m.heading, ww.tree, tipStation)), right: { at: top(ww.tree, tipStation) }, left: { hangs: true } }),
          then: (ww, m) => ({ grip: { by: name, at: gripWhereItIs(ww.tree, m, tipStation, TIP_GRIP), onBed: true } }) },
        { name: "nudges its tip over", make: (ww, m) => { const g = ww.tree.grip; return { body: bodyOf(m.pose), right: { hold: [g.hold[0], g.hold[1], g.hold[2] + STRONG * mem.plan.nudge] }, left: { hangs: true } }; },
          then: () => ({ release: true }) },
      ];
      for (const p of mem.plan.pulls) {
        const reaching = { ...PULL.reaching };
        ms.push(
          { name: "his hand over the bundle", make: (ww, m) => { const to = top(ww.tree, p.station), from = hand(m, strong); return { body: reaching, right: { at: [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + radiusOf(p.station) + OVER, (from[2] + to[2]) / 2] }, left: { at: braceAt(reaching) } }; } },
          { name: "onto its top", make: (ww) => ({ body: reaching, right: { at: top(ww.tree, p.station) }, left: { at: braceAt(reaching) } }),
            then: (ww, m) => ({ grip: { by: name, at: gripWhereItIs(ww.tree, m, p.station, TIP_GRIP), onBed: true } }) },
          { name: "pulls it", make: (ww) => {
            // The planned stroke, along him (he faces along the truck), but never past its centre of gravity's margin.
            const g = ww.tree.grip, along = Math.cos(me.heading - ww.tree.heading), toTruck = Math.cos(ww.tree.heading - t.heading);
            const most = (cgInside(ww.tree, t) - EDGE_MARGIN) / (along * toTruck), stroke = Math.max(0, Math.min(p.stroke, most));
            return { body: { ...PULL.pulled }, right: { hold: [g.hold[0] - stroke, g.hold[1], g.hold[2]] }, left: { at: braceAt(reaching) } };
          }, then: () => ({ release: true }) },
        );
      }
      mem.milestones = ms;
    }
    // Where his pivots are now: his body, his hands in the world, his grip.
    const from = (m, ww) => ({ body: bodyOf(m.pose), right: { at: hand(m, strong), hold: ww.tree.held === name ? ww.tree.grip.hold : undefined }, left: { at: hand(m, other) } });
    // How long a milestone takes: its slowest pivot at his limits, at the
    // ease's peak (EASE goes 1.5 times its average speed at its middle).
    const secs = (a, b) => {
      const M = SCALE / 100, d = (p, q) => (p && q ? Math.hypot(...p.map((v, i) => v - q[i])) : 0);
      return 1.5 * Math.max(0.1, Math.abs(a.body.lean - b.body.lean) / L.poseRates.lean, Math.abs(a.body.hip - b.body.hip) / L.poseRates.hip,
        d(a.right.at, b.right.at) / (L.hands.top * M), d(a.right.hold, b.right.hold) / L.handling.top, b.left.at ? d(a.left.at, b.left.at) / (L.hands.top * M) : 0);
    };
    mem.play = mem.play ?? {};
    const f = play(mem.play, mem.milestones, w, me, view.t, from, secs);
    const still = { walk: { speed: 0, heading: me.heading }, gait: L.carrying };
    if (f.done) return { ...still, pose: stillBent(me), done: true };
    const { body, right, left } = f.at, pose = { ...body, droop: 0, ...HEAD_FORWARD, hands: 1 }, out = { ...still, pose };
    const numbers = (i, p, elbow) => { const [ff, u, ss] = handAt(BODY, body, inHisFrame([me.x, me.z], me.heading, p)); return { [`h${i}x`]: ff, [`h${i}y`]: -u, [`h${i}s`]: ss, [`h${i}free`]: 0, [`h${i}w`]: 0, [`h${i}ex`]: elbow[0], [`h${i}ey`]: elbow[1], [`h${i}es`]: elbow[2] }; };
    // His strong hand: in the world, elbow up (reaching onto the bundle's top), or holding the tree.
    if (right.hold && w.tree.held === name) out.grip = { by: name, at: { ...w.tree.grip, hold: right.hold }, onBed: true };
    else Object.assign(pose, numbers(strong, right.at, [0, 1, STRONG * 0.5]));
    // His other hand: bracing (its elbow back, as in a push-up) or hanging.
    if (left.at && !left.hangs) Object.assign(pose, numbers(other, left.at, [-1, 0, 0]));
    else { const h = hanging(pose); for (const k of ["x", "y", "s", "w"]) pose[`h${other}${k}`] = h[`h${other}${k}`]; pose[`h${other}free`] = 0; pose[`h${other}ex`] = null; }
    return f.last && f.milestone.then ? { ...out, ...f.milestone.then(w, me) } : out;
  },
  // The drag (husband/drag_plan.mjs), planned once where he stands, played
  // pose to pose, every pivot straight from where it was to where the plan
  // puts it (world/milestones.mjs): his body, and each hand and its elbow.
  // As a pose ends his strong hand takes hold of the tree where it is
  // (`grip`) or lets go (`release`); holding it, the tree goes where his
  // hand goes. His eyes on the tree.
  "drags it to the edge"(me, view, s, mem, L) {
    const w = view.world, strong = STRONG > 0 ? 1 : 0, other = 1 - strong, M = SCALE / 100;
    mem.plan = mem.plan ?? planDrag(w.truck, w.tree, me);
    const his = (p) => inHisFrame([me.x, me.z], me.heading, p);
    // An arm as the rig has it, posed `pose`, in his frame.
    const armIn = (pose, i) => { const o = { ...me, speed: 0, pose }, A = rig(o, robotPose(name, o, SCALE), SCALE).arms[i]; return { hand: his(A.hand), elbow: his(A.elbow) }; };
    const hangs = (b, i) => armIn({ ...me.pose, ...b, ...empty({ ...me.pose, ...b }) }, i);
    mem.milestones = mem.milestones ?? mem.plan.poses.map((p) => ({
      name: p.name, pose: p,
      make: () => ({ body: p.body, right: p.right ?? hangs(p.body, strong), left: p.left ?? hangs(p.body, other) }),
      then: (ww) => (p.grip !== undefined ? { grip: { by: name, at: { ...gripWhereItIs(ww.tree, me, p.grip, TIP_GRIP), posed: true }, onBed: true } } : p.release ? { release: true } : {}),
    }));
    const from = (m) => ({ body: { hip: m.pose.hip ?? 52, lean: m.pose.lean ?? 0, twist: m.pose.twist ?? 0, brace: m.pose.brace ?? 0 }, right: armIn(m.pose, strong), left: armIn(m.pose, other) });
    // A pose takes as long as its slowest pivot needs at his limits, at the ease's peak (1.5 times its average);
    // his hand moving the tree at his handling speed.
    mem.play = mem.play ?? {};
    const secs = (a, b) => {
      const d = (p, q) => Math.hypot(...p.map((v, i) => v - q[i])), moving = w.tree.held === name;
      return 1.5 * Math.max(0.1, Math.abs(a.body.lean - b.body.lean) / L.poseRates.lean, Math.abs(a.body.hip - b.body.hip) / L.poseRates.hip,
        d(a.right.hand, b.right.hand) / (moving ? L.handling.top : L.hands.top * M), d(a.left.hand, b.left.hand) / (L.hands.top * M));
    };
    const f = play(mem.play, mem.milestones, w, me, view.t, from, secs);
    const still = { walk: { speed: 0, heading: me.heading }, gait: L.gait };
    if (f.done) return { ...still, pose: { ...UPRIGHT, ...empty(me.pose), ...eyesOn(me, view, "tree") }, done: true };
    const { body, right, left } = f.at, pose = { ...body, droop: 0, hands: 1, ...eyesOn(me, view, "tree") };
    for (const [i, arm] of [[strong, right], [other, left]]) {
      const [hf, hu, hs] = handAt(BODY, body, arm.hand), [ef, eu, es] = handAt(BODY, body, arm.elbow);
      Object.assign(pose, { [`h${i}x`]: hf, [`h${i}y`]: -hu, [`h${i}s`]: hs, [`h${i}w`]: 0, [`h${i}free`]: 0, [`h${i}ex`]: null, [`h${i}elbow`]: [ef, -eu, es] });
    }
    // Holding it, the tree goes with his hand: the grip's hold moved as his hand has moved since he took it.
    const out = { ...still, pose, poseRates: { ...POSED, headTurn: L.poseRates.headTurn, headTilt: L.poseRates.headTilt } };
    if (w.tree.held === name) out.grip = { by: name, at: { ...w.tree.grip, hold: mem.took.hold.map((v, i) => v + right.hand[i] - mem.took.hand[i]) }, onBed: true };
    if (!f.last) return out;
    const then = f.milestone.then(w);
    if (then.grip) mem.took = { hold: then.grip.at.hold, hand: right.hand };
    return { ...out, ...then };
  },
  // Where the yank leaves him, his feet stay: as it slides to a stop he
  // leans in once more and, as he leans, hooks his strong arm over it, the
  // hand under its far side, his other hand on its near side, either side
  // of its centre of gravity where it will come to rest, and grips it there
  // once it has; then in one fluid move he lifts it clear of the bed's
  // floor, level, as he backs straight out with it till it is clear of the
  // truck: then it is off the truck, for all to see.
  "lifts it out"(me, view, s, mem, L) {
    const tr = view.world.tree;
    if (!tr.held) {
      // The last of his step back settles him on the spot as he leans in.
      const rest = slidBy(tr, slidesOn(tr)), spot = (mem.spot = mem.spot ?? liftSpot(rest, view.world.truck, me));
      // His shoulders turned toward it, on his strong side, so his other arm needn't cross his chest.
      mem.bend = mem.bend ?? { ...bendFor(spot, rest.heading, rest, CG_FROM_BASE, LIFTING), twist: STRONG * LIFT_TWIST };
      const body = { ...mem.bend, droop: 0, ...HEAD_FORWARD };
      // And he squares up to it as he leans (it lies a few degrees off his
      // line), a pivot on his feet, so it will sit along his arm.
      const stay = { walk: { speed: stepsTo(me, spot, L).speed, heading: rest.heading }, gait: L.carrying };
      mem.to = mem.to ?? handsOn(bentTo({ ...me, x: spot[0], z: spot[1], heading: rest.heading }, mem.bend), rest, CG_FROM_BASE, LIFTING);
      // His hands go over where it will stop, and wait there while it still
      // slides; only then down onto it (a moving bundle never slides into them).
      mem.reach = mem.reach ?? { via: overTheBundle(me.pose, mem.to, radiusOf(CG_FROM_BASE)) };
      const waiting = tr.slide > 0 && !!mem.reach.first && arrived(mem.reach.first);
      const hands = waiting ? {} : reachesHands(mem.reach, me.pose, mem.to, L.hands);
      const settled = tr.slide > 0 ? false : dist([me.x, me.z], spot) < EXACT && Math.abs(me.speed) < 0.03 && turnedTo(me, rest.heading, 0.01, 0.05);
      if (!reached(mem.reach) || !bent(me.pose, body) || !settled) return { ...stay, pose: { ...body, ...hands } };
      return { ...stay, pose: body, grip: { by: name, at: gripWhereItIs(tr, me, CG_FROM_BASE, LIFTING) } };
    }
    mem.up = mem.up ?? {};
    const g = tr.grip, [f, u, side, pitch] = easedMove(mem.up, [...g.hold, g.pitch], [g.hold[0], LIFT_Y, g.hold[2], 0], L.handling.top, L.handling.accel);
    const off = offTruck(tr, view.world.truck);
    return { walk: { speed: off ? 0 : -L.backing, heading: me.heading }, gait: L.carrying, pose: { ...LIFTED, ...looks(me, view) }, grip: { by: name, at: { ...g, hold: [f, u, side], pitch } },
      done: off && arrived(mem.up), keep: true, events: off && !mem.off ? ((mem.off = true), [{ name: "the tree is off the truck" }]) : [] };
  },
  // He brings it back along his strong side till its centre of gravity is
  // beside his ribs, tucked under his strong arm: the arm over it, clamping
  // it, the hand under it; his other hand lets go. Before he turns with it,
  // he glances at the dog: where is it?
  "tucks it under his arm"(me, view, s, mem, L) {
    const g = view.world.tree.grip, why = mem.out ? null : "dog";
    mem.out = mem.out ?? {}; mem.back = mem.back ?? {}; mem.hands = mem.hands ?? {};
    // Out to his side first, his other hand letting go; only then does it
    // come back along his side, so it never touches his front and never
    // traps a hand against him.
    // His arm is hooked over it already (he lifted it so): his other hand lets go.
    const contacts = easedMove(mem.hands, g.contacts, UNDER_ARM_HANDS, L.regrip.top, L.regrip.accel), regripped = arrived(mem.hands);
    // (It moves only once his other hand has let go.)
    const out = !regripped || arrived(mem.out) ? g.hold : easedMove(mem.out, g.hold, [Math.min(g.hold[0], 0.25), g.hold[1], UNDER_ARM[2] + STRONG * SQUASH], L.handling.top, L.handling.accel);
    const hold = arrived(mem.out) && regripped ? easedMove(mem.back, g.hold, UNDER_ARM, L.handling.top, L.handling.accel) : out;
    // His shoulders stay turned to it till his other hand has let go.
    return { walk: { speed: 0, heading: me.heading }, gait: L.carrying, pose: { ...(regripped ? UPRIGHT : REGRIPPING), ...looks(me, view, why) }, grip: { by: name, at: { ...g, hold, contacts } }, done: arrived(mem.back) && arrived(mem.hands) };
  },
  // Carrying it to `to` ([x, z]), slower and turning slower; it swings round
  // with him, minding the dog. Setting off, he glances down the road. Given
  // `facing` (a heading), he comes in to `to` along it, from INTO_THE_MARK
  // behind it, steering onto that line (onCurve), so he stands there facing
  // that way without turning on the spot.
  "carries it"(me, view, s, mem, L) {
    const why = mem.points ? null : "road";
    if (!mem.points) {
      mem.points = [s.to];
      // His body and the tree under his arm, carried along the curve, clear of the truck all the way.
      const w = view.world, pieces = [...bodyAt(me, {}, [me.x, me.z], me.heading), ...treeHull(w.tree)], solids = truckHulls(w.truck);
      if (s.facing !== undefined) mem.curve = roundInto([me.x, me.z], me.heading, s.to, s.facing, [INTO_THE_MARK, INTO_THE_MARK], (curve) => carriedClear(me, pieces, curve, s.facing, solids));
    }
    minding(me, view, mem);
    const out = mem.curve ? onCurve(me, mem, L.carry, L.carrying, 0.35) : followPath(me, mem.points, mem, L.carry, L.carrying);
    return { walk: out, gait: L.carrying, pose: { ...UPRIGHT, ...looks(me, view, why) }, done: out.done };
  },
  // Tired, he bends and lowers it, a little ahead of him (SET_AHEAD), his
  // hands going to its sides, tipping it as it will lie, till it touches
  // the ground; there he lets go. As he starts, it can be seen going down
  // (the event "the tree goes down"). His eyes are on it as it goes down,
  // but for one glance back down the road, halfway down.
  "sets it down"(me, view, s, mem, L) {
    const tr = view.world.tree, g = tr.grip, events = mem.started ? [] : [{ name: "the tree goes down" }];
    mem.started = true; mem.hold = mem.hold ?? {}; mem.hands = mem.hands ?? {};
    if (!mem.to) {
      const rest = restOn(tr, () => 0), k = TREE_HALF - g.station;
      // Easing his clamp as he lowers it, it comes out from his ribs (SQUASH).
      mem.to = [g.hold[0] + SET_AHEAD, rest.y + k * Math.sin(rest.pitch) + 0.005, g.hold[2] + STRONG * SQUASH, rest.pitch];
    }
    const [f, u, side, pitch] = easedMove(mem.hold, [...g.hold, g.pitch], mem.to, L.setting, L.handling.accel);
    const contacts = easedMove(mem.hands, g.contacts, SETTING, L.regrip.top * 0.6, L.regrip.accel), low = arrived(mem.hold) && arrived(mem.hands);
    const k = (mem.hold.line.from[1] - u) / (mem.hold.line.from[1] - mem.to[1]), bent = { hip: UPRIGHT.hip + (LOWERED.hip - UPRIGHT.hip) * k, lean: LOWERED.lean * k, twist: 0, droop: 0, ...HEAD_FORWARD };
    const why = !mem.road && k >= 0.5 ? ((mem.road = true), "road") : null;
    return { events, walk: { speed: 0, heading: me.heading }, gait: L.carrying, pose: { ...bent, ...watching(me, view, why) }, grip: { by: name, at: { ...g, hold: [f, u, side], pitch, contacts } }, release: low, done: low, keep: true };
  },
  // Hunched over it, his hands to his knees, catching his breath, for
  // `seconds`, his eyes on it (but for a glance). First his hands come
  // straight up off it as he steps straight back from it, as little as lets
  // him hunch without touching it; then his hands go to his knees.
  "hunches over it"(me, view, s, mem, L) {
    const hunched = { ...HUNCHED, ...HUNCHED_HANDS, hands: 1 };
    if (!mem.spot) {
      // As little back as his body, hunched, clears it (his body's shape in
      // that pose: husband/clearance.mjs).
      const [hx, hz] = dirOf(me.heading), at = (d) => [me.x - hx * d, me.z - hz * d], tree = treeHull(view.world.tree);
      mem.spot = at(backOff((d) => clearOf(bodyAt(me, hunched, at(d), me.heading), tree), 1.0));
    }
    // His hands come straight up off it, clear of it (its widest and a
    // little), as he steps back; then to his knees; then he straightens into a hunch.
    mem.up = mem.up ?? {}; mem.hands = mem.hands ?? {};
    mem.lifted = mem.lifted ?? Object.fromEntries(HAND_KEYS.map((k) => [k, k.endsWith("y") ? me.pose[k] - ((WIDEST + OVER) * 100) / SCALE : me.pose[k]]));
    const hands = arrived(mem.up) ? reachesHands(mem.hands, me.pose, HUNCHED_HANDS, L.hands) : movesHands(mem.up, me.pose, mem.lifted, L.hands);
    if (!mem.backed) {
      const walk = stepsTo(me, mem.spot, L);
      // He straightens into his hunch as his hands come up off it (crouched, they'd fold).
      if (walk.speed !== 0 || Math.abs(me.speed) > 0.03 || !reached(mem.hands)) return { walk, pose: { hip: HUNCHED.hip, lean: HUNCHED.lean, droop: HUNCHED.droop, ...hands, ...watching(me, view) } };
      mem.backed = true;
    }
    mem.since = mem.since ?? view.t;
    const body = HUNCHED;
    return { walk: { speed: 0, heading: me.heading }, pose: { ...body, ...hands, ...watching(me, view) }, done: view.t - mem.since > s.seconds, keep: true };
  },
};
// Where he lifts it from: beside its middle, as it lies (`tree`), clear of
// the truck, right up against it where it will sit under his arm,
// unsqueezed, so it is on his strong side.
// He steps only straight back or forward to it, so it is the nearest
// point to that on the line he faces along (`me`).
// And back along it till his striding legs are clear of the truck (walkingLegsAhead).
function liftSpot(tree, truck, me) {
  const p = besideMiddle(tree, truck, -(UNDER_ARM[2] + STRONG * SQUASH)), [hx, hz] = dirOf(me.heading);
  let a = (p[0] - me.x) * hx + (p[1] - me.z) * hz;
  const legs = { box: footprint(truck), clear: walkingLegsAhead(me) + CONTACT };
  while (clearance([me.x + hx * a, me.z + hz * a], legs) < 0) a -= 0.01;
  return [me.x + hx * a, me.z + hz * a];
}
// How he bends to put his strong hand on the bundle `station` metres from
// its base, standing at `at` facing `heading` (world/robot_reach.mjs): on
// its top, or where `contacts` (husband/hands.mjs) put his strong hand,
// `up` over it and `out` on its far side from him.
function bendFor(at, heading, tree, station, contacts = TIP_GRIP) {
  const c = pointAt(tree, station), r = radiusOf(station), [, up, out] = contacts;
  // Across the bundle, level, away from him.
  let ax = [Math.cos(tree.heading), -Math.sin(tree.heading)];
  if (ax[0] * (c[0] - at[0]) + ax[1] * (c[2] - at[1]) < 0) ax = [-ax[0], -ax[1]];
  const n = Math.hypot(up, out) || 1, p = [c[0] + ax[0] * r * (out / n), c[1] + r * (up / n), c[2] + ax[1] * r * (out / n)];
  const bend = leanToReach(BODY, inHisFrame(at, heading, p));
  if (!bend) throw new Error(`[husband] he can't reach the tree ${station.toFixed(2)} m from its base from where he stands`);
  return bend;
}
// Where he stands at the tailgate, metres right of the truck's middle line:
// as near the tree's line as lets what he pulls past him pass his strong
// hip: aside by his half width and the bundle's widest within PASSES of its
// tip (the most of it his two pulls bring out past him), and contact;
// measured from the tree's own line there.
const PASSES = 1.2;
function besideTheTip(tree, t) {
  const tip = pointAt(tree, LENGTH), right = (tip[0] - t.x) * Math.cos(t.heading) - (tip[2] - t.z) * Math.sin(t.heading);
  let r = 0;
  for (let st = LENGTH - PASSES; st <= LENGTH; st += 0.05) r = Math.max(r, radiusOf(st));
  return right - STRONG * ((SIZE.width / 2) * (SCALE / 100) + r + CONTACT);
}
// Pulling it toward him: reaching, braced, leaned well over (his legs
// straight: bent, braced, his thighs go into the bumper); pulled, braced still, nearly straight; and how far in front
// of him his hand comes back to, at most, metres (his arm not folded).
const PULL = { reaching: { hip: 52, lean: 1.0, twist: 0, brace: 1 }, pulled: { hip: 52, lean: 0.35, twist: 0, brace: 1 }, near: 0.35 };
// The station of the tree whose top his strong hand reaches comfortably,
// bent `body` where he stands: of those within a comfortable arm of his
// strong shoulder, the deepest into the bed. Throws if none is.
function withinReach(me, body, tree) {
  const sh = shoulderAt(BODY, body), comfy = COMFORT * armOf(BODY);
  let best = null;
  for (let st = LENGTH; st >= 0; st -= 0.02) {
    const a = pointAt(tree, st), p = inHisFrame([me.x, me.z], me.heading, [a[0], a[1] + radiusOf(st), a[2]]);
    if (Math.hypot(...p.map((v, i) => v - sh[i])) <= comfy) best = st;
  }
  if (best === null) throw new Error("[husband] no part of the tree is within his reach from where he stands");
  return best;
}
// The bed floor's back edge, [a, b] world points (truck_art.mjs frame: the
// bed's open end), a hand's width (HAND_WIDTH) in from its side walls.
const HAND_WIDTH = 0.1;
function backEdge(t) {
  const s = Math.sin(t.heading), c = Math.cos(t.heading), mx = t.x - s * WHEEL_AHEAD, mz = t.z - c * WHEEL_AHEAD, B = TRUCK.bedHalfWidth - HAND_WIDTH;
  const at = (r) => [mx + r * c - 2.2 * s, TRUCK.bedFloor, mz - r * s - 2.2 * c];
  return [at(-B), at(B)];
}
// His other hand bracing him on `edge`, bent `pose`: the edge's nearest point
// to his other shoulder, the hand resting on its palm (PALM above it): pose numbers.
const PALM = 5;
function braceOn(me, pose, edge) {
  const other = STRONG > 0 ? 0 : 1, sh = shoulderAt(BODY, pose, -STRONG), [a, b] = edge.map((q) => inHisFrame([me.x, me.z], me.heading, q));
  const d = b.map((v, i) => v - a[i]), k = Math.max(0, Math.min(1, d.reduce((s, v, i) => s + v * (sh[i] - a[i]), 0) / d.reduce((s, v) => s + v * v, 0)));
  const p = a.map((v, i) => v + d[i] * k + (i === 1 ? (PALM * SCALE) / 100 : 0)), [f, u, s] = handAt(BODY, pose, p);
  // A bracing arm's elbow points back, as in a push-up (robot/rig.mjs: [forward, up, side]).
  return { [`h${other}x`]: f, [`h${other}y`]: -u, [`h${other}s`]: s, [`h${other}free`]: 0, [`h${other}w`]: 0, [`h${other}ex`]: -1, [`h${other}ey`]: 0, [`h${other}es`]: 0 };
}
// Lifting it, his shoulders turned toward it on his strong side, radians.
const LIFT_TWIST = 0.3;
// Still bent as he is: his hips, lean and turn.
const stillBent = (me) => ({ hip: me.pose.hip, lean: me.pose.lean, twist: me.pose.twist ?? 0, droop: 0, ...HEAD_FORWARD });
// Stepping forward or back to `spot`, along the way he faces, without
// turning (he holds the tree): a walk decision, braking to stop on it.
function stepsTo(me, spot, L) {
  const [hx, hz] = dirOf(me.heading), a = (spot[0] - me.x) * hx + (spot[1] - me.z) * hz;
  const speed = Math.min(L.backing, brakingSpeed(L.gait.decel, Math.max(0, Math.abs(a) - EXACT / 2 - Math.abs(me.speed) * DT)));
  return { speed: Math.sign(a) * speed, heading: me.heading };
}
// Him as he will be bent to `body` (hips, lean, twist), where he stands:
// what his hands reach for as he bends, they reach from there.
const bentTo = (me, body) => ({ ...me, pose: { ...me.pose, hip: body.hip, lean: body.lean, twist: body.twist } });
// The way round into a spot: from `from`, walking along `inbound` (a
// heading), on in one smooth curve to `to`, arriving along `outbound`
// (cubic, ROUND_IN metres on along the one and back along the other), as
// points every tenth of it, `to` last.
const ROUND_IN = [0.5, 1.4];
// The curve's tightest, about, metres.
const ROUND_RADIUS = 0.3;
// It must pass `fits(curve, into)` (his body clear along it; `into` its
// run-in's length): if not, he leaves along `inbound` for less and turns
// sooner, or comes in along `outbound` for less; if no curve fits, that's
// a mistake in the way he was sent, and it throws.
function roundInto(from, inbound, to, outbound, [a, b], fits) {
  const [ix, iz] = dirOf(inbound), [ox, oz] = dirOf(outbound);
  // The longest run-in first, and for each the longest lead-out.
  for (let into = b; into > 0.2; into *= 0.8) for (let lead = a; lead > 0.05; lead *= 0.8) {
    const p = [from, [from[0] + ix * lead, from[1] + iz * lead], [to[0] - ox * into, to[1] - oz * into], to];
    const at = (k) => [0, 1].map((j) => (1 - k) ** 3 * p[0][j] + 3 * (1 - k) ** 2 * k * p[1][j] + 3 * (1 - k) * k * k * p[2][j] + k ** 3 * p[3][j]);
    const curve = Array.from({ length: 41 }, (_, i) => at(i / 40));
    if (fits(curve, into)) return curve;
  }
  throw new Error(`[husband] no curve from ${from.map((v) => v.toFixed(2))} to ${to.map((v) => v.toFixed(2))} keeps him clear`);
}
// How far along a curve is left from its point i to its end, metres.
const arcLeft = (curve, i) => { let s = 0; for (let k = i; k < curve.length - 1; k++) s += dist(curve[k], curve[k + 1]); return s; };
// Following a curve he strays a little off it, so it keeps this much clear, metres.
const CARRY_MARGIN = 0.1;
// Do `pieces` (his, and what he holds, as he stands now) stay clear of
// `solids` all along `curve`, carried rigidly with him, turned to face along it?
function carriedClear(me, pieces, curve, outbound, solids) {
  return curve.every((q, i) => {
    if (i === 0) return true;
    const h = i < curve.length - 1 ? headingTo(q, curve[i + 1]) : outbound, d = h - me.heading, c = Math.cos(d), s = Math.sin(d);
    const move = ([x, y, z]) => { const dx = x - me.x, dz = z - me.z; return [q[0] + dx * c + dz * s, y, q[1] - dx * s + dz * c]; };
    return clearOf(pieces.map((p) => moved(p, move)), solids, CARRY_MARGIN);
  });
}
// How far along the curve is left from the point of it he is at, metres.
function curveLeft(mem) {
  let left = 0;
  for (let i = mem.ci ?? 0; i < mem.curve.length - 1; i++) left += dist(mem.curve[i], mem.curve[i + 1]);
  return left;
}
// Following the curve (`mem.curve`) round: he steers for the point of it
// LOOK_AHEAD further on than the point he is at (or as far as he goes in
// `lookTime`, seconds, if further: at a carrying pace, so he doesn't weave),
// at `pace` at most, and brakes to stop on its end, within EXACT; a walk decision.
const LOOK_AHEAD = 0.15, LAST_STEP = 0.15, STEER_IN = 0.3;
function onCurve(me, mem, pace, gait, lookTime = 0) {
  const c = mem.curve, here = [me.x, me.z], end = c[c.length - 1];
  mem.ci = mem.ci ?? 0;
  for (let i = mem.ci; i < Math.min(c.length, mem.ci + 6); i++) if (dist(here, c[i]) < dist(here, c[mem.ci])) mem.ci = i;
  const d = dist(here, end);
  // In the last of it (LAST_STEP) he never turns round to it: he steers
  // onto it if it is nearly ahead (within STEER_IN), and otherwise steps on
  // straight; he stops on it, or square across it along his way.
  if (d < LAST_STEP) {
    const [hx, hz] = dirOf(me.heading), a = (end[0] - here[0]) * hx + (end[1] - here[1]) * hz, onto = headingTo(here, end);
    if (a < EXACT || d < EXACT) return { speed: 0, heading: me.heading, done: Math.abs(me.speed) < 0.03 };
    const heading = Math.abs(wrap(onto - me.heading)) < STEER_IN ? onto : me.heading;
    return { speed: Math.min(pace, brakingSpeed(gait.decel, Math.max(0, a - EXACT / 2 - Math.abs(me.speed) * DT))), heading, done: false };
  }
  let aim = mem.ci, ahead = 0;
  const look = Math.max(LOOK_AHEAD, lookTime * Math.abs(me.speed));
  while (aim < c.length - 1 && ahead < look) { ahead += dist(c[aim], c[aim + 1]); aim++; }
  const heading = headingTo(here, c[aim]), err = Math.abs(wrap(heading - me.heading));
  const braking = brakingSpeed(gait.decel, Math.max(0, Math.max(d, curveLeft(mem)) - EXACT / 2 - Math.abs(me.speed) * DT));
  return { speed: Math.min(pace, braking) * Math.cos(Math.min(err, Math.PI / 2)) ** 2, heading, done: false };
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


// With nothing to do: in the cab, he sits; on foot, hunched, catching his
// breath (his hips and lean rise and fall).
export function standing(me, view) {
  if (me.riding) return { drive: { speed: 0, curvature: 0 } };
  const breath = Math.sin(view.t * 2.2);
  return { walk: { speed: 0, heading: me.heading }, pose: { ...HUNCHED, hip: HUNCHED.hip + 1.2 * breath, lean: HUNCHED.lean + 0.03 * breath, ...(view.world.tree.held ? looks(me, view) : watching(me, view)) } };
}