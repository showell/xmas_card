// Scenes 2a and 2b's marks: where the husband goes as he brings the tree
// in, what is enough at each stop, where the cat goes, and where the two
// cameras stand. All from the plan (world/plan.mjs): the front door, the
// arch beside it, and the living room's furniture (house/furnishings.mjs).
// Metres; headings 0 north.
//
//   MARKS     the husband's: start { at, heading }; wayIn (his hips' way in and across the room
//             to the stand); EDGES (the wall edges he steers the tree past: the front door's
//             jambs, the arch's north one); byTheStand(tree) (enough: he lets go there);
//             viaToDoor, turningToDoor and facingDoor; viaFromDoor; bowStance(tree) -> { at, heading, back }
//   CAMERAS   each set-up, a tripod at rest (crew/tripod.mjs setUp): threshold() (2a, in the
//             hall looking down it at the front door) and room() (2b, in the living room's
//             north-west corner, looking across it to the stand and the window)
//   ROOM_CAMERA   2b's tripod's place, [x, y, z]
//   CAT_WAY, CAT_FACING   the cat's way in to the armchair, and which way he faces on it
//   allIn(view)       the cue for the cut, and for the cat: all of the tree in the house

import { PLAN } from "../world/plan.mjs";
import { SPOTS } from "../world/places.mjs";
import { headingTo, dist } from "../world/ground.mjs";
import { pointAt, tipAt, TREE_HALF } from "../props/tree.mjs";
import { doorEdge } from "../house/door_opening.mjs";
import { setUp } from "../crew/tripod.mjs";
import { THICK } from "../house/slabs.mjs";

const D = PLAN.door, F = PLAN.F, L = PLAN.living, stand = SPOTS["the stand"];
export const ROOM_CAMERA = [L.x0 + 0.25, 2.6, L.z1 - 0.4];

// The door's stance: on the hall's side of its free edge, where his right hand takes the
// edge and swings it round toward shut.
const doorStance = [D.b - 0.55, F + 1.25];
// A wall's edge, and the bundle grazing it: half the wall's thickness and a hair.
const edge = (at) => ({ at, clear: THICK / 2 + 0.03 });

export const MARKS = {
  // He came across the lawn from the south-west (where he set it down halfway), so at
  // "action" it trails out of the door on that slant, mostly outside, his hand inside.
  start: { at: [D.mid - 0.15, F + 0.9], heading: 0.4 },
  // In, through the arch at its north side, and across the room on the slant to the stand,
  // so it lies on the diagonal, clear of the walls, with room beside it. He steers it round
  // the door's jambs and the arch's (EDGES), its bagged tip sliding sideways.
  wayIn: [[D.mid - 0.15, F + 0.9], [D.mid + 0.3, F + 1.2], [L.x0, F + 1.22], [L.x0 + 0.8, F + 1.5], [L.x0 + 1.6, F + 3.0], [stand[0] - 1.3, stand[1] - 2.3], [stand[0] - 0.75, stand[1] - 0.75]],
  EDGES: [edge([D.a, F]), edge([D.b, F]), edge([L.x0, PLAN.openings.arch.b])],
  byTheStand: (tree) => { const b = pointAt(tree, 0); return dist([b[0], b[2]], stand) < 1.25; },
  // To the door and back through the arch (round the tree and the furniture, his way is
  // found: husband/bring_in/in_the_way.mjs).
  viaToDoor: [[L.x0 + 0.45, F + 1.05], doorStance],
  // From the stand he turns to his right to go (the short way round would face the lens).
  turningToDoor: 1,
  facingDoor: headingTo(doorStance, doorEdge(1.2)),
  viaFromDoor: [[D.b + 0.3, F + 1.2], [L.x0 + 0.45, F + 1.05]],
  // Beside its middle, on the side away from 2b's camera, so he faces us as he pulls.
  bowStance(tree) {
    const m = pointAt(tree, TREE_HALF), a = [Math.sin(tree.heading), Math.cos(tree.heading)];
    let n = [a[1], -a[0]];
    if ((ROOM_CAMERA[0] - m[0]) * n[0] + (ROOM_CAMERA[2] - m[2]) * n[1] > 0) n = [-n[0], -n[1]];
    const at = [m[0] + n[0] * 1.0, m[2] + n[1] * 1.0];
    return { at, heading: headingTo(at, [m[0], m[2]]), back: n };
  },
};

// All of the tree in the house: its tip in past the doorway (the cut to 2b).
export const allIn = (v) => tipAt(v.world.tree)[1] > F + 0.3;

// The cat's way from the hall's far end, down it, in through the arch, and up the room's
// west side to the armchair's front, where he jumps up; facing the tree's place once he is up.
const seat = SPOTS["on the armchair"];
const before = SPOTS["before the armchair"];
export const CAT_WAY = [[D.b - 0.1, F + 7.5], [D.b - 0.15, F + 1.9], [L.x0 + 0.3, F + 0.95], [before[0] + 0.25, F + 2.3], before];
export const CAT_FACING = headingTo(seat, [L.x0 + 1.7, F + 6.9]);

// Indoors, close to the action, the operator works the head quicker than across the street
// (crew/tripod.mjs LIMITS: degrees a second, and a second each second).
const INDOORS = { yawRate: 18, yawAccel: 24, tiltRate: 10, tiltAccel: 14, fovRate: 14, fovAccel: 14 };
export const CAMERAS = {
  threshold: () => setUp([D.a - 0.25, 2.1, F + 6.6], [D.mid + 0.35, 1.0, F + 0.6], 54, INDOORS),
  room: () => setUp(ROOM_CAMERA, [L.x0 + 2.2, 0.7, F + 6.2], 70, INDOORS),
};
