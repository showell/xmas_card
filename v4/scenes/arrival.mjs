// Scene 1a, the arrival: from the truck on the street to the tree set down
// halfway across the lawn. The call sheet: what the director told each
// actor before the camera rolled. No times: each direction ends when it is
// true in the world, and the scene takes its natural length. Where things
// stand at "action" and at "cut" is the scene's continuity
// (arrival_continuity.mjs).
//
//   Husband: on "action", drive in and park; get out; take the tree from
//            the bed and carry it halfway across the lawn; set it down.
//            (Your standing order: never step on the dog.)
//   Wife:    you're inside, holding the front door's knob, and you watch
//            the dog all along. The moment the engine cuts, open it for him,
//            briskly, just far enough for him and for you to lean out.
//            As soon as he clears the threshold, lean out to see he doesn't
//            run off; a second later, step back and shut the door, gently,
//            against the cold, and go back to the kitchen.
//   Dog:     you're sitting in the living room, facing the door. The moment
//            it's open enough, you dart out, past her legs and out on
//            the slant, south-west; keep that line at a trot. Within a
//            couple of feet of the driveway, turn on your feet to face your
//            owner and lie down, and stay down: watch him from there. The
//            moment the tree is off the truck, stand attention: as he walks,
//            follow him with your head, and when you must, rise onto your
//            front paws and step round; as he gets further off, get up on
//            all fours, ready to go after him. When he sets it down, your eyes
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
//            door out. (operator.mjs: how he does it.)
//
// It ends with the truck parked, the tree on the ground, him hunched over
// it, the dog by the driveway, up on all fours, his eyes on the tree, the door shut, the cat on the living room floor
// and her back in the kitchen.

import * as husband from "../actors/husband.mjs";
import * as wife from "../actors/wife.mjs";
import * as dog from "../actors/dog.mjs";
import * as cat from "../actors/cat.mjs";
import * as operator from "../crew/operator.mjs";
import * as continuity from "./arrival_continuity.mjs";
import { SPOTS, ROOMS } from "../world/places.mjs";
import { headingTo } from "../world/ground.mjs";
import { FRONT_DOOR, doorEdge } from "../house/door_opening.mjs";
import { segmentsApart } from "../world/segments.mjs";
import { roomToGo } from "../actors/dog/darts_out.mjs";
export { WIDE as camera } from "../crew/tripod.mjs";
export { rolling } from "../crew/operator.mjs";

export const name = "the arrival";
const heard = (sound) => (v) => v.heardSoFar.includes(sound);
const saw = (event) => (v) => v.saw.includes(event);
// How far a point is from the driveway (0 on it).
const TWO_FEET = 0.61;
function fromDriveway([x, z]) {
  const d = ROOMS.driveway;
  return Math.hypot(Math.max(d.x0 - x, 0, x - d.x1), Math.max(d.z0 - z, 0, z - d.z1));
}

// Where the dog heads out for: two feet from the driveway, two metres in from the street.
const OUT_TOWARD = [ROOMS.driveway.x1 + TWO_FEET, ROOMS.driveway.z0 + 3.0];
// How far she sends the front door open: just far enough, and a hair more,
// that the dog has room, that its panel is clear of her way out onto the
// step by her half width and a little, and that, back at her spot, she
// stands on its outer side, to pull it shut by its outer knob.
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
// coasts on to DOOR_OPEN; her pull, no harder than MOST.
const FLICK = { release: (10 * Math.PI) / 180, most: 40 };

export const cast = {
  husband: { ...husband, steps: [
    { do: "drive" },
    { do: "opens the cab door" },
    { do: "walk", from: "seat", to: "tailgate" },
    { do: "turn", heading: 0 },
    { do: "takes hold of the tree" },
    { do: "draws it out", metres: 0.9 },
    { do: "hauls it in and lifts it" },
    { do: "carries it", to: SPOTS.halfway },
    { do: "sets it down" },
    { do: "hunches over it", seconds: 1.5 },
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
    { do: "faces", heading: 0 },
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
    { do: "frames", right: "short of the door", ease: 3.0 },
  ] },
};

export const start = continuity.start;
export const endState = (world) => ({ scene: name, ...continuity.end(world) });

// The husband leads outside; once her cue comes, she leads in the house.
export function primary(world) {
  return world.actors.wife.step > 0 && world.actors.wife.step < cast.wife.steps.length ? "wife" : "husband";
}

// Done when every direction is done and everyone has come to rest: then
// the director lets it run a second more and calls cut.
export function over(world) {
  const a = world.actors, done = (n) => a[n].step >= cast[n].steps.length;
  const still = Object.values(a).every((x) => Math.abs(x.speed) < 0.02);
  const settled = done("husband") && done("wife") && done("dog") && done("cat") && world.door.angle === 0 && world.tree.resting && still;
  if (settled && world.cutAt === undefined) world.cutAt = world.t + 1.0;
  if (!settled) world.cutAt = undefined;
  return world.cutAt !== undefined && world.t >= world.cutAt;
}
