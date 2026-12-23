// The drag's third phase (drag_plan.mjs): he turns and goes forward
// (Steve: "humans don't side-step well"), east behind the truck, close
// behind it (his feet CLEAR of it, and BY more), till he is ROUND past its
// right side, then for the spot `toward`, where the tree's middle,
// trailing, would come to lie (his hand a tree's half and his reach behind
// it short of his hips); the tree trailing behind him with its tip on the
// ground. In the scene the dog lies further back (scenes/truck_arrival.mjs), and
// this keeps the way clear of him. He sets off for that line on the slant,
// reaching it SLANT east of where he turned. Given `enough(tree)`, he stops
// at the first whole step where it holds. In the truck's frame, metres.
//
//   dragsAlong(back, lastHips, toward, enough, END) -> frames (step 8), as drag_plan.mjs lists them
//     back: backsUp's; lastHips: his hips at its last frame

import { TREE_HALF } from "../../props/tree.mjs";
import { CLEAR } from "../../props/truck.mjs";
import { HALF_WIDTH } from "../../props/truck_art.mjs";
import { add, sub, mul, len } from "../../world/vectors.mjs";
import { FOOT } from "./lifting_body.mjs";
import { GRIP } from "./trailing_tree.mjs";
import { BEHIND } from "./drag_stance.mjs";
import { clearOfTruck } from "./drag_clear.mjs";
import { dragWay } from "./drag_way.mjs";

// Metres: see above.
const ROUND = 1.6, BY = 0.15, SLANT = 1.0;

export function dragsAlong({ tree, feet6, hips6 }, lastHips, toward, enough, END) {
  const line = END - CLEAR - FOOT - BY, onto = [hips6[0] + SLANT, line], east = [HALF_WIDTH + ROUND, line], dir = sub(toward, east), d = len(dir), unitDir = mul(dir, 1 / d);
  const way = [hips6, onto, east, add(toward, mul(unitDir, TREE_HALF - GRIP + BEHIND))];
  return dragWay({ hips: hips6, heading: 0, feet: feet6, tree, was: lastHips, walked: 0 }, way, enough, 8, (tr, hips, feet) => clearOfTruck(tr, hips, feet, END));
}
