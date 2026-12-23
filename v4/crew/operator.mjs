// The camera operator, one for every scene. He works like an actor: he
// perceives the set every frame (he hears the truck stop; he sees the dog
// come out the door), follows his call sheet's cues, and says where his
// frame should be; the tripod's head moves smoothly toward it (tripod.mjs).
// Each scene sets his tripod up (its continuity's `camera`: where it
// stands, and its angle and lens at "action"); his call sheet gives him his
// behaviour, direction by direction, each with its cue and its `until`.
// Left and right are the viewer's; edges and bearings are headings from the
// camera (radians, 0 north, +pi/2 east), so left is the smaller.
//
//   name                    "operator"
//   start(camera) -> me     his state at "action": he stands at his tripod (what he hears
//                           is heard there: world/perceive.mjs)
//   tasks                   what he knows how to do, each its own module (operator/):
//     frames { right, ease?, keep?, until? }   the left edge on the husband, the right on a
//                           mark the scene gives him (operator/frames.mjs)
//     keeps { keep, also?, fov, tilt?, until? }   pans, tilts and zooms to hold what he is
//                           told to keep, and the pets once they are in his frame (operator/keeps.mjs)
//   standing() -> { frame: null }   no direction: the tripod's head keeps its rates

import { frames } from "./operator/frames.mjs";
import { keeps } from "./operator/keeps.mjs";

export const name = "operator";
export const start = (camera) => ({ x: camera.position[0], z: camera.position[2], step: 0, mem: {}, cuedAt: null });
export const tasks = { frames, keeps };
export const standing = () => ({ frame: null });
