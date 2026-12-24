// Scene truck-arrival, the arrival: from the truck on the street to the tree dropped
// halfway across the lawn. The call sheet: what the director told each
// actor before the camera rolled. No times: each direction ends when it is
// true in the world, and the scene takes its natural length. Where things
// stand at "action" and at "cut" is the scene's continuity
// (truck_arrival_continuity.mjs).
//
//   Husband: on "action", drive in and park; get out; pull the tree off
//            the bed, take it by the butt and drag it round the truck's
//            rear, close behind it (the dog lies further back), and on
//            toward the front door; the moment all of it is on the lawn,
//            drop it, your eyes following it down as you turn square to it,
//            facing the sidewalk; then look at the dog, and sigh: your break.
//            Out of the cab and down to the back of the truck in one quick
//            way, the corner rounded. Face the way you go: we should usually see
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
//   Camera 1: open on the whole house. When the truck turns in, close in on
//            him, her and the cat on his sill, at the head's own pace, so the
//            frame has settled before the dog darts (Steve 12-23: not jarring,
//            not sluggish: the close-in is done before the cat notices). When
//            the dog is out the door, take in the door and the dog, and keep
//            the cat till he is down off the sill. Once the door is shut,
//            slowly leave it out, just. Once the tree is off the truck, keep
//            him, the tree and the dog in frame, and let him drag it into the
//            middle of the frame, the truck sliding out of it. (crew/operator.mjs:
//            how he does it.) Never take her out of frame before she has shut
//            the door (Steve's one timing assertion: tests/camera.test.mjs).
//
// Retakes (the director's: what should already have happened at each
// event): when the engine cuts, her hand is on the knob; when the tree is
// off the truck, the dog lies on his mark, and she has shut the door.
//
// The cut is on his sigh (Steve 12-24: "Once the sigh is complete, you can
// indeed wait a very small beat before the cut"): it ends with the truck
// parked, the tree on the ground, him standing by it, the dog by the
// driveway, his eyes on the tree, the door shut, the cat on the living room
// floor and her inside, off camera, on her way back to the kitchen.
//
// The scene, as the sim reads it (world/sim.mjs):
//   name                          "truck-arrival"
//   cast, crew                    each actor's module and its `steps`, the call sheet
//   continuity                    the world at "action" and at "cut" (truck_arrival_continuity.mjs)
//   primary(world) -> name        who chooses first this frame
//   settled(world) -> bool        his sigh is done: the director calls cut `hold` seconds on
//   camera                        the establishing wide, as a lens (truck_arrival_marks.mjs WIDE)
//   rolling(frame, cam) -> bool   whether the movie has started (truck_arrival_marks.mjs)
//   retakes                       at each event, what should already have happened
//   free, effects, vehicle        its free object (the door), what decisions do to the truck, door
//                                 and tree (world/effects.mjs), and the truck as the cab he gets out of
//   collision, events             the world solid outdoors, and "the <name> is out of the cab"
//                                 (world/solids.mjs)
// A direction's `cue(view, me)` and `until(view, me)` read what the actor
// perceives; `heard` is any sound heard so far, `saw` any event seen so far.

import * as husband from "../actors/husband.mjs";
import * as wife from "../actors/wife.mjs";
import * as dog from "../actors/dog.mjs";
import * as cat from "../actors/cat.mjs";
import * as operator from "../crew/operator.mjs";
import { SPOTS } from "../world/places.mjs";
import { heard, saw } from "../world/cues.mjs";
import { roomToGo } from "../actors/dog/darts_out.mjs";
import { reachesKnob } from "../actors/wife.mjs";
import { TWO_FEET, fromDriveway, OUT_TOWARD, allOnTheLawn, turnsIn, DOOR, STYLE } from "./truck_arrival_marks.mjs";
export { WIDE as camera, rolling } from "./truck_arrival_marks.mjs";
import { DOOR_OPEN, FLICK } from "./truck_arrival_door.mjs";
import { stepDoor } from "../house/door_opening.mjs";
import { drive, door, tree } from "../world/effects.mjs";
import { firstCollision, outOfTheCab } from "../world/solids.mjs";
import * as truck from "../props/truck.mjs";

export const name = "truck-arrival";
export const free = [stepDoor];
export const effects = { drive, door, tree };
export const vehicle = (world) => ({ box: truck.footprint(world.truck), clear: truck.CLEAR });
export const collision = firstCollision;
export const events = (world) => outOfTheCab(world).map((n) => ({ name: `the ${n} is out of the cab` }));
// From the cab till the tree is off the truck in his hands he goes this
// many times his usual quickness (actors/husband/limits.mjs quickness). Steve
// 12-20: "We want that to be zippier... the tree slows him down once he is
// supporting the full weight of the tree."
const ZIPPY = 1.4;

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
    // His eyes follow it to the ground as he turns square to it; then, his break, he looks at the dog,
    // and sighs (Steve: "his eyes should follow the tree to the ground... And then he can look
    // directly at the dog and sigh a bit. And then that's where the director cuts.").
    { do: "drops it", looking: "tree" },
    { do: "takes a break", looking: "dog" },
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
    { do: "watches", what: "tree", cue: saw("the tree goes down") },
  ] },
  cat: { ...cat, steps: [
    { do: "notices", subject: "dog", cue: saw("the dog is out the door") },
    { do: "jumps down", to: "below the sill" },
  ] },
};

export const crew = {
  operator: { ...operator, style: STYLE, steps: [
    // As the truck turns in, close in from the wide on him, her and the cat (on the sill), at the head's own pace.
    { do: "frames", keep: ["husband", "wife", "cat"], ease: 0, cue: turnsIn, until: saw("the dog is out the door") },
    // The dog's out: the door in too, and the dog; the cat till he is down off the sill.
    { do: "frames", keep: ["husband", "wife", "cat", DOOR], also: ["dog"], ease: 1.5, until: saw("the cat lands") },
    { do: "frames", keep: ["husband", "wife", DOOR], also: ["dog"], ease: 1.5, until: (v) => v.world.door.angle === 0 },
    // The door shut: slowly leave it out, and only just.
    { do: "frames", keep: ["husband", "tree"], also: ["dog"], upTo: [DOOR], ease: 3.0, until: saw("the tree is off the truck") },
    // Once the tree is off the truck, the dog's a star too: keep him in. He drags it toward the door,
    // into the middle of the frame, the truck sliding out of it; the door's last sliver is gone by the
    // cut on his sigh (a quicker ease than the door's own: tests/camera.test.mjs).
    { do: "frames", keep: ["husband", "tree", "dog"], upTo: [DOOR], follows: 0.5, ease: 2.0 },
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

export * as continuity from "./truck_arrival_continuity.mjs";

// The husband leads, but while she works the door (from the end of her
// flick to the end of her last direction), she leads.
export function primary(world) {
  return world.actors.wife.step > 0 && world.actors.wife.step < cast.wife.steps.length ? "wife" : "husband";
}

// Settled the moment his sigh is done (his last direction), whatever else is still moving;
// the director's beat after it, seconds (Steve 12-24: "a very small beat").
export function settled(world) {
  return world.actors.husband.step >= cast.husband.steps.length;
}
export const hold = 0.4;
