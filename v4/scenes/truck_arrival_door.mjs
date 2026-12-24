// How far she sends the front door open in scene truck-arrival: just far enough, and
// a hair more, that the dog has room (for his way out toward his mark:
// truck_arrival_marks.mjs OUT_TOWARD), that its panel is clear of her way out
// onto the step by her half width and a little (CLEAR_OF_HER, metres), and
// that, back at her spot, she stands on its outer side, to pull it shut by
// its outer knob. The first such angle, in radians, and 0.05 more. She
// flicks it: pulls it about ten degrees open and lets it go, and it coasts
// on to DOOR_OPEN; her pull, no harder than `most` (radians a second
// squared).
//
//   DOOR_OPEN   radians
//   FLICK       { release (radians), most }

import { SPOTS } from "../world/places.mjs";
import { FRONT_DOOR, doorEdge } from "../house/door_opening.mjs";
import { segmentsApart } from "../world/segments.mjs";
import { roomToGo } from "../actors/dog/darts_out.mjs";
import { OUT_TOWARD } from "./truck_arrival_marks.mjs";
import { BODY } from "../crew/operator/subjects.mjs";

// (Her half breadth, crew/operator/subjects.mjs BODY, and a little.)
const CLEAR_OF_HER = BODY.wife[0] + 0.05;
function openEnough() {
  const at = SPOTS["at the door"], out = SPOTS["out on the step"], [hx, hz] = FRONT_DOOR.hinge;
  for (let a = 0; a <= FRONT_DOOR.stopRadians; a += 0.01) {
    const panel = [FRONT_DOOR.hinge, doorEdge(a)], outerSide = (at[0] - hx) * Math.sin(a) - (at[1] - hz) * Math.cos(a) > 0;
    if (roomToGo({ angle: a }, OUT_TOWARD) && segmentsApart(panel, [at, out]) >= CLEAR_OF_HER && outerSide) return a + 0.05;
  }
  throw new Error("[arrival] the door can't open far enough for the dog and her");
}
export const DOOR_OPEN = openEnough();
export const FLICK = { release: (10 * Math.PI) / 180, most: 40 };
