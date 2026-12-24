// After the slide-off (slide_off_plan.mjs), the drag (Steve's): the tree
// lies with its butt in the bed and its tip on the ground behind the truck.
// He steps in and takes it by the butt, his right hand on the netting's top
// (pose 5); lifts the butt clear of the bed and backs up two steps, front
// foot first, his hand coming back to his right hip (pose 6); then turns and
// goes forward (Steve: "humans don't side-step well"), round the truck's
// rear and out onto the lawn, the tree trailing behind him with its tip on
// the ground; about halfway to the door he lets go (Steve: "it's heavy"),
// and the butt drops to the lawn.
//
// The tree is placed from his hand, frame by frame (trailing_tree.mjs); let
// go, it turns on its tip under gravity till it lies on the lawn
// (props/tree_drops.mjs). Nothing about the tree is lerped. Its phases, each
// its own module: he takes hold (drag_take_hold.mjs), backs up with it
// (drag_back_up.mjs), drags it along (drag_along.mjs) and lets go
// (drag_let_go.mjs); his body dragging is drag_stance.mjs's, and the checks
// that he and it keep clear of the truck, drag_clear.mjs's.
//
// Worked in the truck's frame (truck at the origin facing north), metres,
// as pull_plan.mjs. `toward` is the spot he drags it toward, [x, z], where its middle would come to lie;
// `enough(tree)`, if given, says where he drops it instead: at the first whole step where it holds.
//
//   planDrag(pull, off, toward, enough?) -> { frames, seconds }
//     frames: [{ t, step (of tree_routine.mjs PHASES, from 6), hips [x, z], hip (its height), heading,
//                lean, feet [[x, z], [x, z]], lift [l, r], walked, shoulders, hands [l, r],
//                bends [l, r] (the way each elbow goes), hangs [l, r], holds (his right hand
//                holds the tree), droop (his antenna, at his break), tree, sounds }]

import { LIFTED as TRUCK } from "../../props/truck_size.mjs";
import { DT } from "../../world/clock.mjs";
import { takesHold } from "./drag_take_hold.mjs";
import { backsUp } from "./drag_back_up.mjs";
import { dragsAlong } from "./drag_along.mjs";
import { letsGo } from "./drag_let_go.mjs";

export function planDrag(pull, off, toward, enough) {
  const END = -TRUCK.wheelToTailgate;
  const frames = [];
  let t = 0;
  const emit = (f) => { frames.push({ t, sounds: [], ...f }); t += DT; };
  const back = backsUp(takesHold(pull, off, emit), END, emit);
  const dragged = dragsAlong(back, frames[frames.length - 1].hips, toward, enough, END);
  for (const f of dragged) emit(f);
  const last = dragged[dragged.length - 1];
  letsGo(frames[frames.length - 1], last.tree, last.walked, emit);
  return { frames, seconds: t };
}
