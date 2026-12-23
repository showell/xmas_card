// Scene entering-house, the tree comes in: from the bagged tree mostly outside the
// front door to the tree sprung open on the living room floor by its stand,
// the next job (stand it up, decorate it) waiting in plain sight. One take,
// one set-up, no cut (Steve 12-22): a tripod in the living room's
// south-east corner, half a metre out from the south wall; it opens on him
// in the front doorway, seen through the arch, and pans with him across
// the room to the stand. The call sheet: what the director told each actor
// before the camera rolled. No times: each direction ends when it is true
// in the world, and the scene takes its natural length. Where things stand
// at "action" and at "cut" is its continuity (entering_house_continuity.mjs);
// its marks are entering_house_marks.mjs.
//
//   Husband: you're just inside the door, the bagged tree trailing behind you
//            by its butt, your eyes on the stand you're making for. Drag it in,
//            through the arch and across the room to the stand in its corner,
//            and set it down there. (Leave the door; it doesn't matter.) Round
//            to its far side, by its middle, and pull your bow: stand clear
//            (you've learned), and step back as it springs. Then look over the
//            job: the stand, then the box. No ham: neutral and capable. Face the
//            way you go; never play to the lens (if your look happens to meet
//            it, fine: Steve 12-22, "a happy coincidence").
//   Dog:     you're lying on your bed by the stand, calm again since the second
//            sproing. Watch your owner (your own nature). When the tree springs
//            open, flinch: a jolt, a scoot back, and settle. You never run.
//   Cat:     you're off camera, in the hall just past the arch. Plotting: once
//            the tree is through the arch, in you come, quick and agile, past
//            his feet and up the west wall, and up onto the armchair before he
//            has it to the stand; settle there, facing the tree. You're in
//            control. When it springs open, only your ears react.
//   Wife:    you're in the hall beside the cat, out of sight. On the cat's cue,
//            come down to the door he left open, take its knob and send it shut
//            with one push (it latches), and go back up the hall.
//
//   Camera:  keep him and the tree in frame, unhurried, panning and zooming
//            as he goes ("always keep our guy in frame as well as the pets
//            (once in scene)"): the dog and the cat from the moment each is in
//            your frame. Keep it wide, her in it too, till her hand is on the
//            knob, and hold her just long enough to see her push the door; then
//            tighten, eager to get back to the real action, and let her go.
//            Once the bow comes undone, the stand and the box too: the next job.
//
// Retakes (the director's): when the bow comes undone, the cat is on the
// armchair and the dog lies on his bed.
//
// It ends with the tree open on the floor by the stand (not quite up to it), the front door shut, the bag in a heap
// past its tip, him standing beside it, the dog on his bed and the cat on
// the armchair.

import * as husband from "../actors/husband.mjs";
import * as dog from "../actors/dog.mjs";
import * as cat from "../actors/cat.mjs";
import * as wife from "../actors/wife.mjs";
import * as operator from "../crew/indoor_operator.mjs";
import * as continuity from "./entering_house_continuity.mjs";
import { MARKS, CAT_WAY, CAT_FACING, throughTheArch, WIFE_STANCE, WIFE_BACK } from "./entering_house_marks.mjs";
import { SPOTS } from "../world/places.mjs";
import { saw } from "../world/cues.mjs";
import { dist } from "../world/ground.mjs";
import { SEAT } from "../furniture/armchair.mjs";
import { stepDoor } from "../house/door_opening.mjs";
import { step as stepSprings, SETTLED } from "../props/tree_springs.mjs";
import { firstCollisionIndoors } from "../world/solids_indoors.mjs";
import { drawIndoors } from "../draw/indoors.mjs";
import { door, tree, springs } from "../world/effects.mjs";

export const name = "entering-house";
export const draw = drawIndoors;
export const free = [stepDoor, stepSprings];
export const effects = { door, tree, springs };
export const collision = firstCollisionIndoors;
// We fade in on him in the doorway: the camera rolls from the first frame.
export const rolling = () => true;

export const cast = {
  husband: { ...husband, steps: [
    // His marks for the whole routine (where he goes, what is enough); his eyes on where he
    // is going, the stand (we see his face; never into the lens).
    { do: "drags it in", marks: MARKS, looking: "the stand", glances: { dog: 0.75 } },
    { do: "sets it by the stand", looking: "tree" },
    // Round to the bow, a glance at his dog by the stand, his eyes on the tree.
    { do: "goes to the bow", looking: "tree", glances: { dog: 0 } },
    { do: "pulls the bow", looking: "tree" },
    { do: "looks over the job", glances: { "the stand": 0.05, "the ornament box": 0.5 } },
  ] },
  dog: { ...dog, steps: [
    { do: "flinches", from: "tree", cue: saw("the bow comes undone"), react: 0.1 },
  ] },
  wife: { ...wife, steps: [
    { do: "goes to", to: WIFE_STANCE, facing: Math.PI, cue: throughTheArch, react: 0.2 },
    { do: "pushes the door shut", most: 15 },
    { do: "goes to", to: WIFE_BACK },
  ] },
  cat: { ...cat, steps: [
    { do: "runs to", way: CAT_WAY, cue: throughTheArch, react: 0.2 },
    { do: "jumps up", to: "on the armchair", onto: SEAT, facing: CAT_FACING },
  ] },
};

const PETS = ["dog", "cat"];
export const crew = {
  operator: { ...operator, steps: [
    // Wide, her in it, till she has her hand on the knob and has pushed the door.
    { do: "keeps", keep: ["husband", "tree", "wife"], also: PETS, fov: 75, until: saw("she pushes the door") },
    { do: "keeps", keep: ["husband", "tree"], also: PETS, fov: 54, until: saw("the bow comes undone") },
    // The next job in plain sight: the stand and the box, as he looks them over.
    { do: "keeps", keep: ["husband", "tree", "the stand", "the ornament box"], also: PETS, fov: 54 },
  ] },
};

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
  const settled = done("husband") && done("dog") && done("cat") && done("wife") && (world.tree.sprungFor ?? 0) > SETTLED && Object.values(a).every((x) => Math.abs(x.speed) < 0.02);
  if (settled && world.cutAt === undefined) world.cutAt = world.t + 1.0;
  return world.cutAt !== undefined && world.t >= world.cutAt;
}
