// Scene decorating's marks: the tree stood up in its stand, which balls he
// takes and where each goes on the tree, where he may stand, where the pets
// are, and where the camera stands. All from the plan (world/plan.mjs) and
// the living room's furniture (house/furnishings.mjs). Metres; headings 0 north.
//
//   TREE        the tree in its stand (props/tree.mjs inStand), as it stands all scene
//   DECORATING  his marks for "decorates" (actors/husband/decorate/routine.mjs): the tree, the box,
//               the balls he takes (TAKES), where each goes (its middle on the tree's open rim), where
//               he may stand (his legs clear of the box and the tree), the director's `most`
//   DOG_AT, DOG_FACING   the dog, scooted off his bed toward the bookcase, facing the action
//   CAT_ON, CAT_FACING   the cat, perched on the armchair's arm nearer the tree, lying along it
//   THE_TREE    the tree as the operator keeps it: its outline, trunk to tip and rim to rim
//   CAMERA      the one set-up: a tripod toward the room's west side (Steve 12-23: "more toward
//               the west side of the room to be able to frame the action a bit better")

import { PLAN } from "../world/plan.mjs";
import { SPOTS } from "../world/places.mjs";
import { inStand, rimAt, radiusOf, LENGTH } from "../props/tree.mjs";
import { CUP } from "../furniture/stand.mjs";
import { blocks as boxBlocks } from "../furniture/ornament_box.mjs";
import { SIZE as CHAIR } from "../furniture/armchair.mjs";
import { treeHull } from "../world/hulls.mjs";
import { clearOf } from "../actors/husband/reach.mjs";
import { setUp, INDOORS } from "../crew/tripod.mjs";

const L = PLAN.living, stand = SPOTS["the stand"];
const piece = (kind) => PLAN.furniture.find((p) => p.kind === kind);
export const TREE = inStand(stand, CUP);
// The action: halfway between the box and the tree.
const box = SPOTS["the ornament box"], ACTION = [(box[0] + stand[0]) / 2, (box[1] + stand[1]) / 2];

// Where each ball goes, at a bearing from its trunk (degrees) and a height (metres), a little in
// from its rim, among its tips: the first three on the tree's west side, the side the camera sees
// him from in profile (Steve 12-23); the rest round its south-west face, toward the box, every one
// within the director's 4 s of the last (worked out on the napkin: each the quickest to get to of
// the places a hand's breadth clear of those already hung, spread over the face).
const DEG = Math.PI / 180, INSET = 0.02, KNEES = 0.3;
// (Two moved off the napkin's first pick after a take: at 192 degrees 1.6 m up he carried it past
// the dog quicker than the dog's neck turns; at 252 degrees 1 m up his forearm went into the tiers.)
const PLACES = [[268, 1.45], [278, 1.15], [262, 1.6], [192, 1.0], [192, 0.7], [216, 0.85], [192, 1.3], [204, 1.55], [264, 1.0], [228, 1.15], [240, 0.7], [228, 1.45]];
// Every ball in the box (Steve 12-23: "he puts 12 ornaments on the tree"), in the box's order.
const TAKES = PLACES.map((_, i) => i);
export const DECORATING = {
  tree: TREE, box: piece("ornament box"), takes: TAKES,
  hangs: PLACES.map(([b, y]) => rimAt(TREE, b * DEG, y, INSET)),
  // His legs clear of what he reaches for, with room for his knees, which stand forward of his hips
  // (soft even standing, and further as he bends or strides): about 0.3 m. The tree's lowest, widest
  // tiers are at his knees.
  clear: { box: clearOf(boxBlocks(piece("ornament box")).map((b) => b.solid), KNEES), tree: clearOf(treeHull(TREE), KNEES) },
  // The director's (Steve 12-23): "at most 4s per ornament".
  most: 4,
};

// The dog: a little off his bed toward the bookcase, lying, facing the action between the box and the tree.
export const DOG_AT = [SPOTS["the dog's bed"][0] + 0.2, SPOTS["the dog's bed"][1] + 0.85];
export const DOG_FACING = Math.atan2(ACTION[0] - DOG_AT[0], ACTION[1] - DOG_AT[1]);

// The cat: on the armchair's arm nearer the tree (its left, as it faces), lying along it, the way
// the chair faces, so the room is before him; up on the arm's top.
const chair = piece("armchair");
export const CAT_ON = { x: chair.at[0] - Math.cos(chair.heading) * (CHAIR.width - CHAIR.arm) / 2, z: chair.at[1] + Math.sin(chair.heading) * (CHAIR.width - CHAIR.arm) / 2, y: CHAIR.armTop };
export const CAT_FACING = chair.heading;

// The tree as he keeps it: its trunk's foot and its tip, and its rim at its widest, all round.
const base = [TREE.x, CUP, TREE.z], widest = Math.max(...Array.from({ length: 49 }, (_, i) => radiusOf((i / 48) * LENGTH, TREE)));
export const THE_TREE = { name: "the tree", pts: [base, [TREE.x, CUP + LENGTH, TREE.z], ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => [TREE.x + Math.sin((k * Math.PI) / 4) * widest, CUP + 0.25, TREE.z + Math.cos((k * Math.PI) / 4) * widest])] };

// The tripod: toward the room's south-west corner, a little above his head, at rest, aimed at the
// action between the box and the tree.
const TRIPOD = [L.x0 + 0.5, 2.0, L.z0 + 1.5];
export const CAMERA = () => setUp(TRIPOD, [ACTION[0], 1.0, ACTION[1]], 62, INDOORS);
