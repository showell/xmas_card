// Scene entering-house's marks: where the husband goes as he brings the tree in, what
// is enough at each stop, where the cat goes, and where the camera stands.
// All from the plan (world/plan.mjs): the front door, the arch beside it,
// and the living room's furniture (house/furnishings.mjs). Metres;
// headings 0 north.
//
//   MARKS     the husband's: start { at, heading }; wayIn (his hips' way in and across the room
//             to the stand); EDGES (the wall edges he steers the tree past: the front door's
//             jambs, the arch's north one); byTheStand(tree) (enough: he lets go there);
//             bowStance(tree) -> { at, heading, back }
//   CAMERA    the one set-up (Steve 12-22): a tripod in the living room's south-east corner,
//             half a metre out from the south wall, at rest, aimed at him in the front doorway
//             through the arch (crew/tripod.mjs setUp)
//   CAT_WAY, CAT_FACING   the cat's way in to the armchair, and which way he faces on it
//   WIFE_START, WIFE_STANCE   where she waits in the hall beside the cat (hidden by its wall), and
//                         where she stands to shut the door, facing south at its free edge, her
//                         hand on its inner knob, clear of its swing; WIFE_BACK, back up the hall
//   throughTheArch(view)   the cat's cue: the tree's tip half a metre past the arch, all of it
//                          in the living room ("once the tree is mostly in the living room")

import { PLAN } from "../world/plan.mjs";
import { SPOTS } from "../world/places.mjs";
import { headingTo, dist } from "../world/ground.mjs";
import { pointAt, tipAt, TREE_HALF } from "../props/tree.mjs";
import { setUp } from "../crew/tripod.mjs";
import { standsFor } from "../actors/wife/shuts_inside.mjs";
import { THICK, panelKnob } from "../house/slabs.mjs";

const D = PLAN.door, F = PLAN.F, L = PLAN.living, stand = SPOTS["the stand"];
// The tripod: in the corner, half a metre out from the south wall, a little above his head.
const TRIPOD = [L.x1 - 0.4, 2.0, F + 0.5];

// A wall's edge, and the bundle grazing it: half the wall's thickness and a hair.
const edge = (at) => ({ at, clear: THICK / 2 + 0.03 });

export const MARKS = {
  // He came across the lawn from the south-west (where he set it down halfway), so at
  // "action" it trails out of the door on that slant, mostly outside, his hand inside.
  start: { at: [D.mid - 0.15, F + 0.9], heading: 0.4 },
  // In, through the arch at its north side, and across the room on the slant to the stand,
  // so it lies on the diagonal, clear of the walls and the armchair. He steers it round
  // the door's jambs and the arch's (EDGES), its bagged tip sliding sideways.
  wayIn: [[D.mid - 0.15, F + 0.9], [D.mid + 0.3, F + 1.2], [L.x0, F + 1.22], [L.x0 + 0.8, F + 1.5], [L.x0 + 1.3, F + 3.0], [stand[0] - 1.7, stand[1] - 2.3], [stand[0] - 0.75, stand[1] - 0.75]],
  EDGES: [edge([D.a, F]), edge([D.b, F]), edge([L.x0, PLAN.openings.arch.b])],
  // Not quite up to the stand (Steve: "he doesn't carry the tree quite so close to the stand").
  byTheStand: (tree) => { const b = pointAt(tree, 0); return dist([b[0], b[2]], stand) < 1.6; },
  // Beside its middle, on the side away from the camera, so he faces us as he pulls.
  bowStance(tree) {
    const m = pointAt(tree, TREE_HALF), a = [Math.sin(tree.heading), Math.cos(tree.heading)];
    let n = [a[1], -a[0]];
    if ((TRIPOD[0] - m[0]) * n[0] + (TRIPOD[2] - m[2]) * n[1] > 0) n = [-n[0], -n[1]];
    const at = [m[0] + n[0] * 1.0, m[2] + n[1] * 1.0];
    return { at, heading: headingTo(at, [m[0], m[2]]), back: n };
  },
};

// The tree's tip half a metre past the arch: all of it in the living room, the arch clear.
export const throughTheArch = (v) => tipAt(v.world.tree)[0] > L.x0 + 0.5;

// The cat's way from the hall just past the arch's north edge (the hall's wall hides him from
// the camera from 18.1 m north on), round the arch's jamb, up the room's west side, past the
// side table, to the armchair's front, where he jumps up; facing the tree's place once he is up.
const seat = SPOTS["on the armchair"];
const before = SPOTS["before the armchair"];
export const CAT_WAY = [[D.b - 0.1, F + 2.3], [L.x0, F + 1.3], [L.x0 + 0.45, F + 2.0], [L.x0 + 0.45, before[1] - 2.0], [L.x0 + 0.95, before[1] - 1.15], before];
export const CAT_FACING = headingTo(seat, [stand[0] - 1.0, stand[1] - 1.7]);

// The wife: beside the cat's spot, a body's breadth further from the arch (the hall's wall hides
// her from 18.2 m north on, there); to the open door's free edge, facing south (clear of its
// swing: 1.3 m from the hinge), her hand on its knob, the one facing her; back up the hall after.
export const WIFE_START = [D.b - 0.55, F + 2.5];
export const WIFE_STANCE = standsFor(panelKnob(PLAN, PLAN.door.stopRadians, 1), Math.PI);
export const WIFE_BACK = [D.b - 0.45, F + 3.5];

// Indoors, close to the action, the operator works the head quicker than across the street
// (crew/tripod.mjs LIMITS: degrees a second, and a second each second).
const INDOORS = { yawRate: 18, yawAccel: 24, tiltRate: 10, tiltAccel: 14, fovRate: 14, fovAccel: 14 };
export const CAMERA = () => setUp(TRIPOD, [D.mid, 1.0, F + 0.8], 54, INDOORS);
