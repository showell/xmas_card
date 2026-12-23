// His routine for bringing the tree in (scene entering-house), planned whole
// from where he stands in the front doorway, the bagged tree trailing
// behind him, to his look over the job by the stand, and played straight
// from its plan, phase by phase (plays.mjs), as his routine for the tree
// on the lawn is (tree_routine.mjs). Each phase is its own module:
//
//   "drags it in"            in through the doorway, through the arch and across the room to
//                            the stand in its corner, steering it round the jambs as he goes,
//                            its bagged tip sliding (drag_way.mjs, trailing_tree.mjs steered)
//   "sets it by the stand"   lets go, the butt drops (sets_down.mjs)
//   "goes to the bow"        round the tree, beside its middle, and faces it (walks.mjs)
//   "pulls the bow"          the tree springs open; he steps back (pulls_bow.mjs)
//   "looks over the job"     stands, his eyes on the stand and the box (his
//                            head is his own: the call sheet's glances)
//
// The marks (where he goes, what is enough) are the scene's: its call sheet hands
// them to him (plays.mjs). Metres, in the world.
//
//   PHASES                       the phases, in order
//   bringIn(marks) -> { seconds, phases: { [name]: [from, to] seconds }, at(t), frames }
//     at(t) -> { body, pose, tree (where the plan has the tree, or null: it lies as it is),
//                springs, sounds, events, phase }

import { DT } from "../../../world/clock.mjs";
import { rightOf } from "../../../world/ground.mjs";
import { add, mul } from "../../../world/vectors.mjs";
import { held } from "../trailing_tree.mjs";
import { carryHand, DRAG_LEAN, hang, elbowBack } from "../drag_stance.mjs";
import { bodyAt, HIP, FOOT } from "../lifting_body.mjs";
import { dragWay } from "../drag_way.mjs";
import { setsDown } from "./sets_down.mjs";
import { walksRound, standing } from "./walks.mjs";
import { inTheWay } from "./in_the_way.mjs";
import { pullsBow } from "./pulls_bow.mjs";
import { poseFrom } from "./pose_from.mjs";
import { dragFrameAt } from "../drag_frame_at.mjs";

export const PHASES = ["drags it in", "sets it by the stand", "goes to the bow", "pulls the bow", "looks over the job"];
const P = Object.fromEntries(PHASES.map((n, i) => [n, i]));
// He stands looking over the job this long, seconds (his glances fill it).
const LOOKS = 3.0;

// Where he stands at "action": hips at `at`, facing `heading`, his feet beside them, the
// tree held trailing from his dragging hand, its tip on the ground.
function start(marks) {
  const { at, heading } = marks.start, feet = [add(at, mul(rightOf(heading), -FOOT)), add(at, mul(rightOf(heading), FOOT))];
  const hand = carryHand(at, heading, DRAG_LEAN, HIP), b = bodyAt(at, heading, DRAG_LEAN, HIP);
  const tree = held(hand, heading, { inBed: false, resting: false, bow: true });
  return { step: 0, hips: at, hip: HIP, heading, lean: DRAG_LEAN, feet, lift: [0, 0], walked: 0, shoulders: b.shoulders, hands: [hang(b), hand], bends: [elbowBack(b), elbowBack(b)], hangs: [true, false], holds: true, tree };
}

export function bringIn(marks) {
  const frames = [start(marks)], last = () => frames[frames.length - 1], add_ = (fs) => { for (const f of fs) frames.push(f); };
  add_(dragWay(last(), marks.wayIn, marks.byTheStand, P["drags it in"], undefined, marks.EDGES));
  add_(setsDown(last(), P["sets it by the stand"]));
  const lying = last().tree;
  const bow = marks.bowStance(lying);
  add_(walksRound(standing(last()), [bow.at], P["goes to the bow"], bow.heading, inTheWay(lying)));
  add_(pullsBow(last(), bow.back, P["pulls the bow"]));
  for (let s = DT; s <= LOOKS + 1e-9; s += DT) frames.push({ ...standing(last()), step: P["looks over the job"], sounds: [], events: [], springs: false });
  const seconds = (frames.length - 1) * DT, firsts = [];
  frames.forEach((f, i) => { if (firsts[f.step] === undefined) firsts[f.step] = i * DT; });
  const phases = Object.fromEntries(PHASES.map((name, i) => [name, [firsts[i], firsts[i + 1] ?? seconds + DT]]));
  // (Played quicker, between two frames: the two blended, drag_frame_at.mjs; what a frame does to
  // the world, the bow, its sounds and events, only on the frame itself.)
  const at = (t) => {
    const k = Math.max(0, Math.min(frames.length - 1, t / DT)), i = Math.floor(k + 1e-6), f = dragFrameAt(frames, k), p = frames[Math.max(0, i - 1)];
    // His speed: his hips' way since the frame before, along his heading (backing, negative).
    const speed = ((f.hips[0] - p.hips[0]) * Math.sin(f.heading) + (f.hips[1] - p.hips[1]) * Math.cos(f.heading)) / DT;
    const own = k - i < 1e-6 ? frames[i] : {};
    return { ...poseFrom({ ...f, speed }, t), tree: f.holds || f.moves ? f.tree : null, springs: !!own.springs, sounds: own.sounds ?? [], events: own.events ?? [], phase: f.step };
  };
  return { seconds, phases, at, frames };
}
