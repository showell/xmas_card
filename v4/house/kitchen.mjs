// The kitchen, at the back of the wing west of the hall: its doorway into
// the hall (no door), and along its north wall, west to east, the fridge,
// a run of counter (where the pets' bowls are), the oven and a short run of
// counter to the east wall; the bin on the floor by the fridge (Steve 12-23: "The kitchen is on the west side of
// the house. The fridge, oven, and counter are on the north wall"). Its
// fixtures' fronts line up, the oven's door flush with the counters'
// worktops. Metres; x east, z north.
//
//   SIZE                               its depth, and its doorway's middle from its south wall, and width
//   place(wing, B) -> { box, doorway, spots, fixtures }
//     fixtures: [{ name, kind, at [x, z], heading, across? }] (furniture/fridge.mjs, counter.mjs, oven.mjs, bin.mjs)

import * as fridge from "../furniture/fridge.mjs";
import * as counter from "../furniture/counter.mjs";
import * as oven from "../furniture/oven.mjs";
import * as bin from "../furniture/bin.mjs";

// (Its doorway at the north end of its east wall, by the back wall of the house, beside the corner
// counter: Steve 12-23, "we should probably also see the opening from the kitchen into the hall near
// the north/back wall of the house", from the kitchen's camera, which faces about north-north-east.
// 1.2 m wide: he comes through it in a hurry, his elbows swinging a metre apart: scene to-the-kitchen.)
export const SIZE = { depth: 5.0, doorwayMiddle: 3.7, doorwayWidth: 1.2 };
// Half a wall's thickness (slabs.mjs THICK), and a hair: what stands against a wall stands clear of it.
const WALL_HALF = 0.07, HAIR = 0.01;
// The fridge's west side from the west wall's face, and the oven's from the fridge's east side, metres.
const OVEN_FROM_FRIDGE = 1.88;
// The bin's gap south of the fridge, metres.
const BIN_GAP = 0.35;

// The kitchen across the wing (x0..x1), its back wall at B; its east wall
// is the hall's west wall, and the doorway lies in it from z = a to z = b, its middle at `mid`.
export function place(wing, B) {
  const box = { x0: wing.x0, x1: wing.x1, z0: B - SIZE.depth, z1: B };
  const mid = box.z0 + SIZE.doorwayMiddle, doorway = { name: "kitchen doorway", x: box.x1, a: mid - SIZE.doorwayWidth / 2, b: mid + SIZE.doorwayWidth / 2, mid };
  const spots = {
    "kitchen doorway, kitchen side": [box.x1 - 0.5, doorway.mid],
    "by the oven": [box.x0 + 2.4, box.z1 - 1.7],
  };
  // Along the north wall, facing south (heading pi), each piece's middle `deep` / 2 off the wall's face.
  const wall = B - WALL_HALF - HAIR, south = Math.PI, off = (d) => wall - d / 2;
  const fx0 = box.x0 + WALL_HALF + HAIR, fx1 = fx0 + fridge.SIZE.across;
  const ox0 = fx1 + OVEN_FROM_FRIDGE, ox1 = ox0 + oven.SIZE.across, east = box.x1 - WALL_HALF - HAIR;
  const fixtures = [
    { kind: "fridge", at: [(fx0 + fx1) / 2, off(fridge.SIZE.deep)], heading: south },
    { name: "counter", kind: "counter", at: [(fx1 + HAIR + ox0 - HAIR) / 2, off(counter.SIZE.deep)], heading: south, across: ox0 - fx1 - 2 * HAIR },
    { kind: "oven", at: [(ox0 + ox1) / 2, off(oven.SIZE.deep)], heading: south },
    { name: "corner counter", kind: "counter", at: [(ox1 + HAIR + east) / 2, off(counter.SIZE.deep)], heading: south, across: east - ox1 - HAIR },
    // The bin, on the floor against the west wall, south of the fridge, with room beside it for her to
    // lean over it (she is tall: actors/wife/size.mjs).
    { kind: "bin", at: [fx0 + bin.SIZE.across / 2, wall - fridge.SIZE.deep - BIN_GAP - bin.SIZE.deep / 2], heading: Math.PI / 2 },
  ].map((p) => ({ name: p.kind, ...p }));
  return { box, doorway, spots, fixtures };
}
