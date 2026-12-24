// The camera operator, one for every scene. He works like an actor: he
// perceives the set every frame (he hears the truck stop; he sees the dog
// come out the door), follows his call sheet's cues, and says where his
// frame should be; the tripod's head moves smoothly toward it (tripod.mjs).
// Each camera starts with its set-up (the scene's continuity's `camera`:
// where it stands, its angle and lens at "action"); then he has one general
// behaviour, `frames`: keep these in frame, those too once they are in it,
// leave that out, or frame up to it (operator/frames.mjs); and cues, his directions' `cue` and
// `until`, which change what he keeps and leaves. His style (margins, where
// the feet go) is the scene's: its call sheet's `crew.operator.style`
// (operator/fit.mjs). Left and right are the viewer's.
//
//   name                    "operator"
//   start(camera) -> me     his state at "action": he stands at his tripod (what he hears
//                           is heard there: world/perceive.mjs)
//   tasks                   frames (operator/frames.mjs); "follows on foot" (operator/on_foot.mjs:
//                           off the tripod, after his subject by hand)
//   standing(me) -> { frame }   no direction: he holds the frame he last wanted (none yet:
//                           the set-up, the head at rest)

import { frames } from "./operator/frames.mjs";
import { onFoot } from "./operator/on_foot.mjs";

export const name = "operator";
export const start = (camera) => ({ x: camera.position[0], z: camera.position[2], step: 0, mem: {}, cuedAt: null });
export const tasks = { frames, "follows on foot": onFoot };
export const standing = (me) => ({ frame: me.want ? { ...me.want } : null });
