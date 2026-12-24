// Scene mischief's marks: the cat's way down off the armchair and on to the tree, and the
// handheld camera in the middle of the living room. All from the plan (world/plan.mjs) and the
// living room's furniture (house/furnishings.mjs). Metres; headings 0 north.
//
//   ON_SEAT      where he hops down onto the armchair's seat from its arm: the arm's side of it
//   SEAT_FRONT   the seat's front, where he stalks to
//   FLOOR        the floor in front of the armchair, where he hops down to
//   AT_TREE      by the tree, on the armchair's side of it, just clear of its lowest tiers
//   ARCH         the living room's way out, the arch to the hall, about a face's height up: where he
//                would be caught (Steve 12-24), [x, y, z]
//   TOP_BALL     the top ball on the tree, his prey, [x, y, z]
//   ROUND_CAT    the cat as the operator keeps him: his middle, with room round him
//   CAMERA       the set-up: in his hands, the exact middle of the living room both ways (Steve
//                12-24), aimed at the cat on the armchair's arm

import { PLAN } from "../world/plan.mjs";
import { SPOTS } from "../world/places.mjs";
import { pointOn, SIZE as CHAIR } from "../furniture/armchair.mjs";
import { radiusOf, LENGTH } from "../props/tree.mjs";
import { TREE, CAT_ON, DECORATING } from "./decorating_marks.mjs";
import { squareTo } from "../crew/operator/subjects.mjs";
import { setUp, HANDHELD } from "../crew/tripod.mjs";
import { dist } from "../world/ground.mjs";

const L = PLAN.living, chair = PLAN.furniture.find((p) => p.kind === "armchair");
// The arm he is on, as the chair faces: its left (decorating_marks.mjs CAT_ON).
const ARM_SIDE = -(CHAIR.width - CHAIR.arm) / 2, SEAT_FRONT_AT = CHAIR.depth / 2;

// Onto the seat, a little forward and near its middle (his body, landing, clear of the arm); along
// it, to its front.
const ACROSS = ARM_SIDE + CHAIR.arm / 2 + 0.3;
export const ON_SEAT = pointOn(chair, ACROSS, 0.12);
export const SEAT_FRONT = pointOn(chair, ACROSS, SEAT_FRONT_AT - 0.15);
// Down in front of it, clear of its front by a cat's length and more.
export const FLOOR = pointOn(chair, ACROSS, SEAT_FRONT_AT + 0.55);

// By the tree: from its trunk toward where he comes down, its widest tiers' reach and a little.
const stand = SPOTS["the stand"], widest = Math.max(...Array.from({ length: 49 }, (_, i) => radiusOf((i / 48) * LENGTH, TREE)));
const far = dist(stand, FLOOR), by = widest + 0.2;
export const AT_TREE = [stand[0] + ((FLOOR[0] - stand[0]) * by) / far, stand[1] + ((FLOOR[1] - stand[1]) * by) / far];

const arch = PLAN.openings.arch;
export const ARCH = [arch.x, 1.0, (arch.a + arch.b) / 2];
export const TOP_BALL = DECORATING.hangs.reduce((a, b) => (b[1] > a[1] ? b : a));

// The cat in the middle of the frame, with room round him: the chair, at first, most of it.
export const ROUND_CAT = { name: "round the cat", pts: (world) => { const c = world.actors.cat, y = c.y ?? 0; return squareTo(world, c, 0.45, y - 0.25, y + 0.55); } };

// In his hands, at a standing man's eye, the middle of the room.
const MIDDLE = [(L.x0 + L.x1) / 2, 1.55, (L.z0 + L.z1) / 2];
export const CAMERA = () => setUp(MIDDLE, [CAT_ON.x, CAT_ON.y + 0.15, CAT_ON.z], 18, HANDHELD, 9 / 8);
