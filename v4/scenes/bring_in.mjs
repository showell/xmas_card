// Scenes 2a and 2b, the tree comes in: from the bagged tree mostly outside
// the front door to the tree sprung open on the living room floor by its
// stand, the next job (stand it up, decorate it) waiting in plain sight.
// One take, two set-ups: 2a in the hall, looking down it at the front door;
// a cut as he turns back from shutting it; 2b in the living room's
// north-west corner, looking across it to the stand, the box and the
// window. The call sheet: what the director told each actor before the
// camera rolled. No times: each direction ends when it is true in the
// world, and the scene takes its natural length. Where things stand at
// "action" and at "cut" is its continuity (bring_in_continuity.mjs); its
// marks are bring_in_marks.mjs.
//
//   Husband: you're just inside the door, the bagged tree trailing behind you
//            by its butt, your eyes on the stand you're making for. Drag it in and straight into the living room till
//            it's all in, and set it down; then back to the door and swing it
//            shut, quick (it bangs: it's snowing). Back for the tree: take the
//            butt and drag it across the room to the stand in its corner, and
//            set it down there. Round to its far side, by its middle, and pull
//            your bow: stand clear (you've learned), and step back as it
//            springs. Then look over the job: the stand, then the box. No ham:
//            neutral and capable. Face the way you go; you never look into the lens.
//   Dog:     you're lying on your bed, calm again since the second sproing.
//            Watch your owner (your own nature). When the tree springs open,
//            flinch: a jolt, a scoot back, and settle. You never run.
//   Cat:     you're off camera, at the hall's far end. Plotting: once all the
//            tree is in the house, come down the hall and in, along the wall,
//            at an easy trot (never your full speed), and up onto the armchair; settle there, facing
//            the tree. When it springs open, only your ears react.
//   Wife:    in the kitchen, unseen.
//
//   Camera:  2a, hold the front door and the arch beside it. When all of the
//            tree is in the house, cut to 2b: keep him and the tree in frame
//            (and the cat, once he's on the armchair), unhurried; once the bow
//            comes undone, the stand and the box too: the next job.
//
// Retakes (the director's): when the bow comes undone, the front door is
// shut, the cat is on the armchair, and the dog lies on his bed.
//
// It ends with the tree open on the floor by the stand, the bag in a heap
// past its tip, him standing beside it, the dog on his bed and the cat on
// the armchair.

import * as husband from "../actors/husband.mjs";
import * as dog from "../actors/dog.mjs";
import * as cat from "../actors/cat.mjs";
import * as operator from "../crew/indoor_operator.mjs";
import * as continuity from "./bring_in_continuity.mjs";
import { CAMERAS, CAT_WAY, CAT_FACING, allIn } from "./bring_in_marks.mjs";
import { SPOTS } from "../world/places.mjs";
import { saw } from "../world/cues.mjs";
import { dist } from "../world/ground.mjs";
import { SEAT } from "../furniture/armchair.mjs";
import { stepDoor } from "../house/door_opening.mjs";
import { step as stepSprings, SETTLED } from "../props/tree_springs.mjs";
import { firstCollisionIndoors } from "../world/solids_indoors.mjs";
import { drawIndoors } from "../draw/indoors.mjs";

export const name = "the tree comes in";
// Walking, with nothing in his hands, he goes this many times his usual quickness (husband/limits.mjs).
const BRISK = 1.3;
export const draw = drawIndoors;
export const free = [stepDoor, stepSprings];
export const collision = firstCollisionIndoors;
// We fade in on him in the doorway: the camera rolls from the first frame.
export const rolling = () => true;

export const cast = {
  husband: { ...husband, steps: [
    // His eyes on where he is going, the stand (we see his face; never into the lens).
    { do: "drags it in", looking: "the stand", glances: { dog: 0.75 } },
    // As he lets go, his eyes go to the door he left open (it's snowing): his head leads his turn.
    { do: "sets it by the stand", looking: "at the door" },
    { do: "goes to the door", looking: "at the door", quick: BRISK },
    { do: "shuts the door" },
    // Back in, a glance at his dog by the window, then his eyes on the stand, the job ahead.
    { do: "goes to the bow", looking: "the stand", glances: { dog: 0 }, quick: BRISK },
    { do: "pulls the bow", looking: "tree" },
    { do: "looks over the job", glances: { "the stand": 0.05, "the ornament box": 0.5 } },
  ] },
  dog: { ...dog, steps: [
    { do: "flinches", from: "tree", cue: saw("the bow comes undone"), react: 0.1 },
  ] },
  cat: { ...cat, steps: [
    { do: "walks to", way: CAT_WAY, cue: allIn, react: 0.2 },
    { do: "jumps up", to: "on the armchair", onto: SEAT, facing: CAT_FACING },
  ] },
};

export const crew = {
  operator: { ...operator, steps: [
    { do: "keeps", keep: ["in the doorway", "arch, front end"], fov: 54, until: allIn },
    { do: "cuts to", to: CAMERAS.room },
    { do: "keeps", keep: ["husband", "tree"], fov: 66, until: saw("the cat settles on the armchair") },
    { do: "keeps", keep: ["husband", "tree", "cat"], fov: 66, until: saw("the bow comes undone") },
    // The next job in plain sight: the stand and the box, as he looks them over.
    { do: "keeps", keep: ["husband", "tree", "cat", "the stand", "the ornament box"], fov: 66 },
  ] },
};

const stepOf = (n) => cast.husband.steps.findIndex((s) => s.do === n);
export const retakes = {
  "the bow comes undone": [
    { expect: "the front door is shut", holds: (w) => w.door.angle === 0 },
    { expect: "the cat is on the armchair", holds: (w) => !w.actors.cat.flight && w.actors.cat.y > SEAT - 0.01 },
    { expect: "the dog lies on his bed", holds: (w) => w.actors.dog.down && dist([w.actors.dog.x, w.actors.dog.z], SPOTS["the dog's bed"]) < 0.5 },
  ],
};

export const start = continuity.start;
export const endState = (world) => ({ scene: name, ...continuity.end(world) });
export const primary = () => "husband";

// Done when every direction is done, the tree has sprung and settled, and
// everyone has come to rest: then the director lets it run a second more
// and calls cut.
export function over(world) {
  const a = world.actors, done = (n) => a[n].step >= cast[n].steps.length;
  const settled = done("husband") && done("dog") && done("cat") && (world.tree.sprungFor ?? 0) > SETTLED && Object.values(a).every((x) => Math.abs(x.speed) < 0.02);
  if (settled && world.cutAt === undefined) world.cutAt = world.t + 1.0;
  return world.cutAt !== undefined && world.t >= world.cutAt;
}
