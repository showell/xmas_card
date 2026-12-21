// Scene 1a, the arrival: from the truck on the street to the tree dropped
// halfway across the lawn. The call sheet: what the director told each
// actor before the camera rolled. No times: each direction ends when it is
// true in the world, and the scene takes its natural length. Where things
// stand at "action" and at "cut" is the scene's continuity
// (arrival_continuity.mjs).
//
//   Husband: on "action", drive in and park; get out; pull the tree off
//            the bed, take it by the butt and drag it round the truck's
//            rear, close behind it (the dog lies further back), and on
//            toward the front door; the moment all of it is on the lawn,
//            drop it, and take a break. Face the way you go: we should usually see
//            you at least in profile, and you never look into the lens.
//            Once on the drag, glance at the dog, and later look a bit
//            toward the sidewalk (people turn their heads; we see your face).
//   Wife:    you're inside beside the door, facing out, your right hand on
//            the knob, and you watch the dog all along. You've let him out
//            a thousand times: the moment the engine cuts, flick the door
//            ten degrees and let it swing just far enough. As he darts,
//            step out behind him, square up and lean out for a quick look
//            round, step back in without turning, and pull it shut by its
//            outer knob, gently, against the cold; then back to the kitchen.
//   Dog:     you're in the arch from the living room, your side to the
//            front wall, your snout at the doorway's edge. The instant
//            there's room, dart out through the doorway and on the slant,
//            south-west; keep that line at a trot. Within a
//            couple of feet of the driveway, turn on your feet to face your
//            owner and lie down, and stay down: watch him from there. The
//            moment the tree is off the truck, stand attention: follow him
//            with your eyes, naturally (how your body comes round, and
//            whether you get up, is your own physics: actors/dog/attention.mjs;
//            Steve: "the only rule... the dog was supposed to follow the
//            owner with eyes in a natural way"). When he drops it, your eyes
//            follow the tree to the ground. You're the watcher: never face
//            the camera.
//   Cat:     lie on the sill, watching him; when the dog is three feet out
//            the door, notice the dog: get up, look, and leap down off the
//            sill into the room (out of sight behind the wall).
//
//   Camera 1: open on the whole house. When the truck stops, keep him on
//            the left edge and bring the right edge in, briskly, toward
//            the cat. When the dog is out the door, bring the right edge in
//            past the cat, to just right of the door. Once the door is shut,
//            slowly bring it in past the door too, just enough to leave the
//            door out. Once the tree is off the truck, keep him and the
//            dog in frame. (operator.mjs: how he does it.) Never take
//            her out of frame before she has shut the door (Steve's one
//            timing assertion: tests/camera.test.mjs).
//
// Retakes (the director's: what should already have happened at each
// event): when the engine cuts, her hand is on the knob; when the tree is
// off the truck, the dog lies on his mark, and she has shut the door.
//
// It ends with the truck parked, the tree on the ground, him standing by
// it, taking his break, the dog by the driveway, his eyes on the tree, the
// door shut, the cat on the living room floor and her back in the kitchen.
//
// The scene, as the sim reads it (world/sim.mjs):
//   name                          "the arrival"
//   cast, crew                    each actor's module and its `steps`, the call sheet
//   start() -> world              the world at "action" (arrival_continuity.mjs)
//   primary(world) -> name        who chooses first this frame
//   over(world) -> bool           the director calls cut
//   endState(world)               the continuity at "cut"
//   camera                        the establishing wide, as a lens (crew/tripod.mjs WIDE)
//   rolling(frame, cam) -> bool   whether the movie has started (crew/operator.mjs)
//   retakes                       at each event, what should already have happened
// A direction's `cue(view, me)` and `until(view, me)` read what the actor
// perceives; `heard` is any sound heard so far, `saw` any event seen so far.

import * as husband from "../actors/husband.mjs";
import * as wife from "../actors/wife.mjs";
import * as dog from "../actors/dog.mjs";
import * as cat from "../actors/cat.mjs";
import * as operator from "../crew/operator.mjs";
import * as continuity from "./arrival_continuity.mjs";
import { SPOTS, ROOMS } from "../world/places.mjs";
import { FRONT_DOOR, doorEdge } from "../house/door_opening.mjs";
import { segmentsApart } from "../world/segments.mjs";
import { roomToGo } from "../actors/dog/darts_out.mjs";
import { LENGTH, pointAt, radiusOf } from "../props/tree.mjs";
import { reachesKnob } from "../actors/wife.mjs";
export { WIDE as camera } from "../crew/tripod.mjs";
export { rolling } from "../crew/operator.mjs";

export const name = "the arrival";
const heard = (sound) => (v) => v.heardSoFar.includes(sound);
const saw = (event) => (v) => v.saw.includes(event);
// Two feet, in metres.
const TWO_FEET = 0.61;
// How far a point [x, z] is from the driveway, metres (0 on it).
function fromDriveway([x, z]) {
  const d = ROOMS.driveway;
  return Math.hypot(Math.max(d.x0 - x, 0, x - d.x1), Math.max(d.z0 - z, 0, z - d.z1));
}

// All of the tree is on the lawn, past its edge with the driveway (its
// bundle's girth too).
function allOnTheLawn(tree) {
  for (let st = 0; st <= LENGTH; st += 0.05) if (pointAt(tree, st)[0] - radiusOf(st) < ROOMS.lawn.x0) return false;
  return true;
}
// From the cab till the tree is off the truck in his hands he goes this
// many times his usual quickness (actors/husband/limits.mjs quickness). Steve
// 12-20: "We want that to be zippier... the tree slows him down once he is
// supporting the full weight of the tree."
const ZIPPY = 1.4;
// Where the dog heads out for: two feet from the driveway, two metres in from the street.
const OUT_TOWARD = [ROOMS.driveway.x1 + TWO_FEET, ROOMS.driveway.z0 + 3.0];
// How far she sends the front door open: just far enough, and a hair more,
// that the dog has room, that its panel is clear of her way out onto the
// step by her half width and a little, and that, back at her spot, she
// stands on its outer side, to pull it shut by its outer knob. The first
// such angle, in radians, and 0.05 more; CLEAR_OF_HER in metres.
const CLEAR_OF_HER = 0.35;
function openEnough() {
  const at = SPOTS["at the door"], out = SPOTS["out on the step"], [hx, hz] = FRONT_DOOR.hinge;
  for (let a = 0; a <= FRONT_DOOR.stopRadians; a += 0.01) {
    const panel = [FRONT_DOOR.hinge, doorEdge(a)], outerSide = (at[0] - hx) * Math.sin(a) - (at[1] - hz) * Math.cos(a) > 0;
    if (roomToGo({ angle: a }, OUT_TOWARD) && segmentsApart(panel, [at, out]) >= CLEAR_OF_HER && outerSide) return a + 0.05;
  }
  throw new Error("[arrival] the door can't open far enough for the dog and her");
}
const DOOR_OPEN = openEnough();
// She flicks it: pulls it about ten degrees open and lets it go, and it
// coasts on to DOOR_OPEN; her pull, no harder than `most` (radians a
// second squared).
const FLICK = { release: (10 * Math.PI) / 180, most: 40 };

export const cast = {
  husband: { ...husband, steps: [
    { do: "drive" },
    { do: "opens the cab door" },
    { do: "gets out", quick: ZIPPY },
    { do: "walks to the tailgate", quick: ZIPPY },
    { do: "pulls it off the bed", quick: ZIPPY },
    { do: "takes the butt", quick: ZIPPY },
    // Toward the halfway spot, and down the moment it's all on the lawn.
    { do: "drags it", toward: SPOTS.halfway, till: allOnTheLawn, glances: { dog: 0.25, sidewalk: 0.6 } },
    // His eyes on it as it drops, and as he takes his break.
    { do: "drops it", looking: "tree" },
    { do: "takes a break", looking: "tree" },
  ] },
  wife: { ...wife, steps: [
    { do: "flicks the door open", angle: DOOR_OPEN, ...FLICK, cue: heard("the truck stops") },
    // The dog darts out ahead of her; she steps out behind him, left foot
    // then right, squares up to face straight out, leans out for a quick
    // look round, and steps back in, facing out all the while; then,
    // since it's cold, shuts it.
    { do: "steps", to: "out on the step", cue: saw("the dog darts") },
    { do: "squares up", heading: Math.PI },
    { do: "leans out", heading: Math.PI, seconds: 0.8 },
    { do: "squares up" },
    { do: "steps", to: "at the door", reach: 1 },
    { do: "shuts the door" },
    { do: "walk", to: "by the oven" },
    { do: "turns to", heading: 0 },
  ] },
  dog: { ...dog, steps: [
    // Out on the slant, south-west, for a spot two feet from the driveway
    // and two metres in from the street (room for his owner to work), and
    // on that line until he is near the driveway.
    { do: "goes out", toward: OUT_TOWARD, cue: (v) => roomToGo(v.world.door, OUT_TOWARD), until: (v, me) => fromDriveway([me.x, me.z]) <= TWO_FEET },
    { do: "lies down" },
    { do: "stands attention", cue: saw("the tree is off the truck") },
    { do: "watches the tree down", cue: saw("the tree goes down") },
  ] },
  cat: { ...cat, steps: [
    { do: "notices", subject: "dog", cue: saw("the dog is out the door") },
    { do: "jumps down", to: "below the sill" },
  ] },
};

export const crew = {
  operator: { ...operator, steps: [
    { do: "frames", right: "the cat", ease: 1.0, cue: heard("the truck stops"), until: saw("the dog is out the door") },
    { do: "frames", right: "the door", until: (v) => v.world.door.angle === 0 },
    { do: "frames", right: "short of the door", ease: 3.0, until: saw("the tree is off the truck") },
    // Once the tree is off the truck, the dog's a star too: keep him in.
    { do: "frames", right: "short of the door", ease: 3.0, keep: ["dog"] },
  ] },
};

// At each event, what should already have happened naturally; else the
// director calls "Cut! Re-take!" (world/sim.mjs).
export const retakes = {
  "the truck stops": [{ expect: "her hand is on the knob", holds: (w) => w.actors.wife.holdingKnob && w.actors.wife.pose.reach > 0.9 && reachesKnob(w.actors.wife, w.door.angle) }],
  "the tree is off the truck": [
    { expect: "the dog lies on his mark, within two feet of the driveway", holds: (w) => w.actors.dog.down && fromDriveway([w.actors.dog.x, w.actors.dog.z]) <= TWO_FEET },
    // (Camera 1 takes his directions in this order.)
    { expect: "she has shut the door", holds: (w) => w.door.angle === 0 && w.actors.wife.step > cast.wife.steps.findIndex((s) => s.do === "shuts the door") },
  ],
};

export const start = continuity.start;
export const endState = (world) => ({ scene: name, ...continuity.end(world) });

// The husband leads, but while she works the door (from the end of her
// flick to the end of her last direction), she leads.
export function primary(world) {
  return world.actors.wife.step > 0 && world.actors.wife.step < cast.wife.steps.length ? "wife" : "husband";
}

// Done when every direction is done, everyone has come to rest and the
// camera has framed its last mark: then the director lets it run a second
// more and calls cut.
export function over(world) {
  const a = world.actors, done = (n) => a[n].step >= cast[n].steps.length;
  const still = Object.values(a).every((x) => Math.abs(x.speed) < 0.02);
  const framed = world.crew.operator.step === crew.operator.steps.length - 1 && world.crew.operator.onMark;
  const settled = done("husband") && done("wife") && done("dog") && done("cat") && world.door.angle === 0 && world.tree.resting && still && framed;
  if (settled && world.cutAt === undefined) world.cutAt = world.t + 1.0;
  if (!settled) world.cutAt = undefined;
  return world.cutAt !== undefined && world.t >= world.cutAt;
}
